import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from './dom/node_modules/jsdom/lib/api.js';
import * as directory from '../account-directory.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const moduleSource = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  .replace(/const \{([^}]+)\}=await import\([^;]+\);/g, 'const {$1}=window.__api;');
const owner = html.match(/const ownerId='([^']+)'/)[1];
const settle = async () => {for (let i = 0; i < 10; i++) await new Promise(setImmediate);};

async function setup({failDirectory = false, directoryRead, authApi = {}, pit = false} = {}) {
  const dom = new JSDOM('<main id="main"></main>', {url: 'https://example.invalid/#test', runScripts: 'outside-only'});
  const w = dom.window, auth = {currentUser: null}, writes = [], reads = [];
  const records = new Map([
    [`members/${owner}`, {role: 'owner'}],
    ['fanAccounts/newfan', {email: 'newfan@example.invalid', displayName: 'New Fan'}],
  ]);
  let authChanged;
  let directoryError=failDirectory?Object.assign(Error('Private error details'),{code:'permission-denied'}):null;
  w.render = () => {w.document.getElementById('main').innerHTML = pit ? '<div id="pitRoot"></div>' : '';};
  w.confirm = () => true;
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.console.warn = () => {};
  w.console.error = error => {throw error;};
  const snapshot = key => ({data: () => records.get(key), exists: () => records.has(key), metadata: {fromCache: false}});
  w.__api = {
    ...directory, initializeApp: () => ({}), getAuth: () => auth, getFirestore: () => ({}),
    doc: (db, name, uid) => `${name}/${uid}`, collection: (db, name) => name,
    serverTimestamp: () => 'server timestamp',
    query: name => name, orderBy: () => ({}), limit: () => ({}),
    addDoc: async (name, value) => {writes.push({key: name, value}); return {id: 'message'};},
    getDocFromServer: async key => {
      if (key.startsWith('frogWatchConsent/')) return {data: () => ({enabled: false}), exists: () => true};
      if (key.startsWith('fanAccounts/')) {
        if(directoryRead)await directoryRead(key);
        if(directoryError)throw directoryError;
      }
      return snapshot(key);
    },
    getDocsFromServer: async name => {
      reads.push(name);
      return {docs: [...records].filter(([key]) => key.startsWith(name + '/')).map(([key, value]) => ({id: key.split('/')[1], data: () => value}))};
    },
    setDoc: async (key, value) => {writes.push({key, value}); records.set(key, value);},
    onAuthStateChanged: (unused, callback) => {authChanged = callback;},
    onSnapshot: (key, options, callback) => {
      if (key === 'frogPit') options({empty: true, docs: []});
      else callback(snapshot(key));
      return () => {};
    },
    ...authApi,
  };
  await w.eval(`(async()=>{${moduleSource}\n})()`);
  function login(uid, email) {
    auth.currentUser = uid ? {uid, email, emailVerified: false, displayName: ''} : null;
    authChanged(auth.currentUser);
  }
  return {dom, w, auth, records, writes, reads, login, setDirectoryError:error=>{directoryError=error;}};
}

test('actual sign-in handler registers free identity without granting a membership; sync failure preserves sign-in', async () => {
  for (const failDirectory of [false, true]) {
    const h = await setup({failDirectory});
    h.login('fan', 'fan@example.invalid');
    await settle();
    assert.equal(h.auth.currentUser.uid, 'fan');
    assert.match(h.w.sfAccess('login'), /Signed in/);
    assert.equal(h.records.has('members/fan'), false);
    assert.equal(h.records.has('fanAccounts/fan'), !failDirectory);
    assert(h.writes.every(write => !Object.hasOwn(write.value, 'role')));
    h.dom.window.close();
  }
});

test('administrator finds a free email and explicitly saves VIP through the existing form', async () => {
  const h = await setup();
  h.login(owner, 'admin@example.invalid'); await settle();
  h.w.document.getElementById('main').innerHTML = h.w.sfAccess('admin');
  await h.w.sfList();
  const search = h.w.document.querySelector('#sfMembers input');
  search.value = 'newfan@example.invalid'; search.dispatchEvent(new h.w.Event('input'));
  h.w.document.querySelector('#sfMembers button').click();
  const form = h.w.document.getElementById('sfMemberForm');
  assert.equal(form.elements.uid.value, 'newfan');
  assert.equal(form.elements.role.value, 'free');
  assert.equal(h.records.has('members/newfan'), false);
  form.elements.role.value = 'vip';
  form.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  await settle();
  assert.equal(h.records.get('members/newfan').role, 'vip');
  assert.equal(h.records.get(`members/${owner}`).role, 'owner');
  assert.equal(form.elements.uid.value, 'newfan', 'keep the saved account selected');
  assert.equal(form.elements.role.value, 'vip', 'keep the saved role visible');
  assert.match(h.w.document.getElementById('sfAdminStatus').textContent, /Membership saved: VIP/);
  assert.match(h.w.document.getElementById('sfMembers').textContent, /Access: VIP \| Account ID: newfan/);
  h.dom.window.close();
});

test('VIP and band membership require a name before the administrator can save', async () => {
  for (const role of ['vip', 'band']) {
    const h = await setup();
    h.login(owner, 'admin@example.invalid'); await settle();
    h.w.document.getElementById('main').innerHTML = h.w.sfAccess('admin');
    const form = h.w.document.getElementById('sfMemberForm');
    form.elements.uid.value = 'newfan';
    form.elements.role.value = role;
    form.elements.displayName.value = '   ';
    form.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
    await settle();
    assert.equal(h.records.has('members/newfan'), false);
    assert.match(h.w.document.getElementById('sfAdminStatus').textContent, /Enter a display name/);
    assert.equal(h.w.document.activeElement, form.elements.displayName);
    form.elements.displayName.value = '  Test Fan  ';
    form.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
    await settle();
    assert.equal(h.records.get('members/newfan').displayName, 'Test Fan');
    assert.equal(h.records.get('members/newfan').role, role);
    h.dom.window.close();
  }
});

test('Frog Pit explains missing saved names and sending works after membership is named', async () => {
  const h = await setup({pit: true});
  h.records.set('members/fan', {role: 'vip', displayName: ''});
  h.login('fan', 'fan@example.invalid'); await settle();
  assert.match(h.w.document.getElementById('pitStatus').textContent, /add your display name/);
  assert.equal(h.w.document.querySelector('#pitForm button[type=submit]').disabled, true);
  const form = h.w.document.getElementById('pitForm');
  form.elements.message.value = 'Hello';
  form.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  await settle();
  assert.equal(h.writes.filter(x => x.key === 'frogPit').length, 0);
  h.records.set('members/fan', {role: 'vip', displayName: 'Test Fan'});
  h.login('fan', 'fan@example.invalid'); await settle();
  const ready = h.w.document.getElementById('pitForm');
  assert.equal(ready.querySelector('button[type=submit]').disabled, false);
  ready.elements.message.value = 'Hello';
  ready.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  await settle();
  const sent = h.writes.filter(x => x.key === 'frogPit');
  assert.equal(sent.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0].value)), {uid: 'fan', role: 'vip', name: 'Test Fan', message: 'Hello', createdAt: 'server timestamp'});
  assert.match(h.w.document.getElementById('pitStatus').textContent, /Sent!/);
  h.login(null); await settle();
  assert.equal(h.w.document.getElementById('pitForm'), null);
  h.dom.window.close();
});

test('fan cannot request the account list or save a privileged role', async () => {
  const h = await setup();
  h.login('fan', 'fan@example.invalid'); await settle();
  h.w.document.getElementById('main').innerHTML = '<div id="sfMembers"></div><form id="sfMemberForm"><input name="uid" value="fan"><input name="role" value="vip"><input name="displayName"><button>Save</button></form>';
  await h.w.sfList();
  h.w.document.getElementById('sfMemberForm').dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  await settle();
  assert.equal(h.reads.length, 0);
  assert.equal(h.records.has('members/fan'), false);
  assert.equal(h.w.document.getElementById('sfMembers').childElementCount, 0);
  h.dom.window.close();
});

test('signed-in fan sees a safe registration error and can retry without changing access', async () => {
  const h=await setup({failDirectory:true});
  h.w.location.hash='#membership';
  h.login('fan','fan@example.invalid');await settle();
  const panel=()=>h.w.document.getElementById('sfAccountStatus');
  assert.match(panel().textContent,/read: permission-denied/);
  assert(!panel().textContent.includes('Private error details'));
  assert.equal(panel().querySelector('input').value,'fan');
  assert.equal(panel().querySelector('input').readOnly,true);
  assert.equal(h.records.has('members/fan'),false);
  h.setDirectoryError(null);
  panel().querySelector('button').click();await settle();
  assert.match(panel().textContent,/listing is up to date/);
  assert.equal(h.records.has('fanAccounts/fan'),true);
  assert.equal(h.records.has('members/fan'),false);
  h.login(null);await settle();
  assert.equal(panel(),null,'private account details disappear after sign-out');
  h.dom.window.close();
});

test('delayed registration cannot display the previous account or write after an account switch', async () => {
  let resume;
  const pending=new Promise(resolve=>{resume=resolve;});
  const h=await setup({directoryRead:key=>key==='fanAccounts/first'?pending:undefined});
  h.w.location.hash='#membership';
  h.login('first','first@example.invalid');await settle();
  assert.equal(h.w.document.querySelector('#sfAccountStatus button').disabled,true);
  h.login('second','second@example.invalid');await settle();
  resume();await settle();
  const panel=h.w.document.getElementById('sfAccountStatus');
  assert.equal(panel.querySelector('input').value,'second');
  assert(!panel.textContent.includes('first@example.invalid'));
  assert.equal(h.records.has('fanAccounts/first'),false);
  assert.equal(h.records.has('fanAccounts/second'),true);
  h.dom.window.close();
});

function showSignIn(h) {
  h.login(null);
  h.w.document.getElementById('main').innerHTML = h.w.sfAccess('login');
  return h.w.document.getElementById('sfLogin');
}

test('sign-in distinguishes credential, connection and rate-limit failures without exposing private error details', async () => {
  for (const [code, message] of [
    ['auth/invalid-credential', /Email or password was not accepted/],
    ['auth/wrong-password', /Email or password was not accepted/],
    ['auth/user-not-found', /Email or password was not accepted/],
    ['auth/network-request-failed', /Check your internet connection/],
    ['auth/too-many-requests', /Wait a few minutes/],
    ['auth/app-not-authorized', /app-not-authorized/],
    ['auth/private@example.invalid', /unknown/],
  ]) {
    const h = await setup({authApi: {signInWithEmailAndPassword: async () => {throw Object.assign(Error('Private backend error'), {code});}}});
    const f = showSignIn(h);
    f.elements.email.value = 'fan@example.invalid';
    f.elements.password.value = 'private password';
    f.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
    await settle();
    const status = f.querySelector('[role=status]').textContent;
    assert.match(status, message);
    assert(!status.includes('Private backend error'));
    assert(!status.includes('private password'));
    assert(!status.includes('private@example.invalid'));
    assert.equal(f.querySelector('button').disabled, false);
    assert.equal(h.w.document.getElementById('sfResetPassword').disabled, false);
    assert.equal(h.writes.length, 0);
    h.dom.window.close();
  }
});

test('sign-in trims the email, preserves the exact password and blocks overlapping reset requests', async () => {
  let rejectSignIn;
  const calls = [], resets = [];
  const h = await setup({authApi: {
    signInWithEmailAndPassword: (auth, email, password) => {calls.push({email, password}); return new Promise((resolve, reject) => {rejectSignIn = reject;});},
    sendPasswordResetEmail: async (...args) => {resets.push(args);},
  }});
  const f = showSignIn(h);
  f.elements.email.value = 'fan@example.invalid';
  f.elements.password.value = ' password with spaces ';
  f.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  h.w.document.getElementById('sfResetPassword').click();
  assert.deepEqual(calls, [{email: 'fan@example.invalid', password: ' password with spaces '}]);
  assert.equal(resets.length, 0);
  rejectSignIn(Object.assign(Error(), {code: 'auth/invalid-credential'}));
  await settle();
  assert.equal(h.w.document.getElementById('sfResetPassword').disabled, false);
  h.dom.window.close();
});

test('password reset requires an explicit click and a valid email, never a password or a membership write', async () => {
  let finishReset;
  const calls = [];
  const h = await setup({authApi: {sendPasswordResetEmail: (auth, email) => {calls.push(email); return new Promise(resolve => {finishReset = resolve;});}}});
  const f = showSignIn(h), button = h.w.document.getElementById('sfResetPassword');
  assert.equal(calls.length, 0, 'rendering never sends an email');
  button.click();
  f.elements.email.value = 'not-an-email';
  button.click();
  assert.equal(calls.length, 0);
  f.elements.email.value = 'fan@example.invalid';
  assert.equal(f.elements.password.value, '');
  button.click();
  button.click();
  assert.deepEqual(calls, ['fan@example.invalid']);
  assert.equal(button.disabled, true);
  assert.equal(f.querySelector('button').disabled, true);
  finishReset();
  await settle();
  assert.match(h.w.document.getElementById('sfResetStatus').textContent, /If an account uses that email/);
  assert.equal(button.disabled, false);
  assert.equal(h.auth.currentUser, null);
  assert.equal(h.writes.length, 0);
  h.dom.window.close();
});

test('reset responses do not reveal account existence and connection errors remain actionable', async () => {
  for (const code of [null, 'auth/user-not-found', 'auth/network-request-failed']) {
    const h = await setup({authApi: {sendPasswordResetEmail: async () => {if (code) throw Object.assign(Error('Private backend error'), {code});}}});
    const f = showSignIn(h);
    f.elements.email.value = 'fan@example.invalid';
    h.w.document.getElementById('sfResetPassword').click();
    await settle();
    const text = h.w.document.getElementById('sfResetStatus').textContent;
    assert.match(text, code === 'auth/network-request-failed' ? /Check your internet connection/ : /If an account uses that email/);
    assert(!text.includes('Private backend error'));
    assert(!text.includes('user-not-found'));
    assert.equal(h.w.document.getElementById('sfResetPassword').disabled, false);
    assert.equal(h.writes.length, 0);
    h.dom.window.close();
  }
});

test('successful sign-in clears the password and recovery controls are absent for signed-in accounts', async () => {
  const calls = [];
  const h = await setup({authApi: {signInWithEmailAndPassword: async (auth, email, password) => {calls.push({email, password});}}});
  const f = showSignIn(h);
  f.elements.email.value = 'fan@example.invalid';
  f.elements.password.value = 'private password';
  f.dispatchEvent(new h.w.Event('submit', {bubbles: true, cancelable: true}));
  await settle();
  assert.equal(calls.length, 1);
  assert.equal(f.elements.password.value, '');
  h.login('fan', 'fan@example.invalid');
  await settle();
  assert(!h.w.sfAccess('login').includes('sfResetPassword'));
  assert(!h.records.has('members/fan'));
  h.dom.window.close();
});
