import {readFileSync} from 'node:fs';
import {randomUUID, randomBytes} from 'node:crypto';
import {syncAccount} from '../../account-directory.mjs';

const project = 'stickyfrog-official';
const token = process.env.ACCESS_TOKEN;
if (!token) throw Error('Missing deployment credential');
const key = readFileSync('../../index.html', 'utf8').match(/apiKey:"([^"]+)"/)[1];
const headers = {'Content-Type': 'application/json', Origin: 'https://bdougherty0269.github.io', Referer: 'https://bdougherty0269.github.io/Stickyfrog-/'};
const root = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
async function request(url, options = {}, bearer = token) {
  const response = await fetch(url, {...options, headers: {...headers, ...(bearer ? {Authorization: `Bearer ${bearer}`} : {})}, signal: AbortSignal.timeout(25000)});
  return {status: response.status, data: await response.json()};
}
const assert = (condition, message) => {if (!condition) throw Error(message);};
// Check cleanup permission before creating any test data. This random ID is not an account.
const probe = root + '/fanAccounts/diagnostic-' + randomUUID();
assert((await request(probe)).status === 404, 'Cleanup probe must be absent');
const probeDelete = await request(probe, {method: 'DELETE'});
assert(probeDelete.status === 200, 'No test data created: service cannot clean directory test data');
let account;
try {
  const created = await request(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, {method: 'POST', body: JSON.stringify({email: 'account-check-' + randomUUID() + '@example.invalid', password: randomBytes(30).toString('base64url'), returnSecureToken: true})}, null);
  assert(created.status === 200, 'Synthetic sign-up failed');
  account = created.data;
  const path = root + '/fanAccounts/' + account.localId;
  const user = {uid: account.localId, email: account.email, emailVerified: false, displayName: ''};
  await syncAccount(user, async () => {
    const r = await request(path, {}, account.idToken);
    assert(r.status === 404, 'Fresh account cannot read its missing directory record');
    return null;
  }, async (uid, data) => {
    const fields = {email: {stringValue: data.email}, emailVerified: {booleanValue: data.emailVerified}, displayName: {stringValue: data.displayName}};
    const r = await request(root + ':commit', {method: 'POST', body: JSON.stringify({writes: [{update: {name: `projects/${project}/databases/(default)/documents/fanAccounts/${uid}`, fields}, updateTransforms: [{fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME'}]}]})}, account.idToken);
    assert(r.status === 200, `Sign-in directory write failed: HTTP ${r.status} ${r.data.error?.status || ''}`);
  }, () => 'server timestamp');
  const saved = await request(path, {}, account.idToken);
  assert(saved.status === 200 && saved.data.fields.email.stringValue === account.email, 'Directory record verification failed');
  console.log('PASS real fan sign-in identity sync and self read against published rules');
  assert((await request(root + '/fanAccounts', {}, account.idToken)).status === 403, 'Fan directory list must be denied');
  const promote = await request(root + '/members/' + account.localId, {method: 'PATCH', body: JSON.stringify({fields: {role: {stringValue: 'vip'}}})}, account.idToken);
  assert(promote.status === 403, 'Fan self-promotion must be denied');
  console.log('PASS fan directory list and self-promotion remain denied');
} finally {
  if (account?.localId) {
    assert((await request(root + '/fanAccounts/' + account.localId, {method: 'DELETE'})).status === 200, 'Synthetic directory cleanup failed');
    const removed = await request(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${key}`, {method: 'POST', body: JSON.stringify({idToken: account.idToken})}, null);
    assert(removed.status === 200, 'Synthetic account cleanup failed');
    console.log('Synthetic identity and Authentication account removed');
  }
}
