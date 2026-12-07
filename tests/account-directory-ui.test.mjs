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

async function setup({failDirectory = false} = {}) {
  const dom = new JSDOM('<main id="main"></main>', {url: 'https://example.invalid/#test', runScripts: 'outside-only'});
  const w = dom.window, auth = {currentUser: null}, writes = [], reads = [];
  const records = new Map([
    [`members/${owner}`, {role: 'owner'}],
    ['fanAccounts/newfan', {email: 'newfan@example.invalid', displayName: 'New Fan'}],
  ]);
  let authChanged;
  w.render = () => {};
  w.confirm = () => true;
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.console.warn = () => {};
  w.console.error = error => {throw error;};
  const snapshot = key => ({data: () => records.get(key), exists: () => records.has(key), metadata: {fromCache: false}});
  w.__api = {
    ...directory, initializeApp: () => ({}), getAuth: () => auth, getFirestore: () => ({}),
    doc: (db, name, uid) => `${name}/${uid}`, collection: (db, name) => name,
    serverTimestamp: () => 'server timestamp',
    getDocFromServer: async key => {
      if (key.startsWith('frogWatchConsent/')) return {data: () => ({enabled: false}), exists: () => true};
      if (failDirectory && key.startsWith('fanAccounts/')) throw Error('unavailable');
      return snapshot(key);
    },
    getDocsFromServer: async name => {
      reads.push(name);
      return {docs: [...records].filter(([key]) => key.startsWith(name + '/')).map(([key, value]) => ({id: key.split('/')[1], data: () => value}))};
    },
    setDoc: async (key, value) => {writes.push({key, value}); records.set(key, value);},
    onAuthStateChanged: (unused, callback) => {authChanged = callback;},
    onSnapshot: (key, options, callback) => {callback(snapshot(key)); return () => {};},
  };
  await w.eval(`(async()=>{${moduleSource}\n})()`);
  function login(uid, email) {
    auth.currentUser = uid ? {uid, email, emailVerified: false, displayName: ''} : null;
    authChanged(auth.currentUser);
  }
  return {dom, w, auth, records, writes, reads, login};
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
  assert.match(h.w.document.getElementById('sfAdminStatus').textContent, /Membership saved/);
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
