import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeAccounts, syncAccount, drawAccounts} from '../account-directory.mjs';

test('free accounts without a membership appear; existing grants and protected owner are preserved', () => {
  const rows = mergeAccounts([
    {id: 'owner', data: {role: 'owner', displayName: 'Personal name'}},
    {id: 'vip', data: {role: 'vip', displayName: 'VIP name'}},
    {id: 'revoked', data: {role: 'revoked'}},
  ], [
    {id: 'free', data: {email: 'free@example.invalid'}},
    {id: 'vip', data: {email: 'vip@example.invalid', role: 'owner'}},
    {id: 'revoked', data: {email: 'revoked@example.invalid'}},
  ], 'owner');
  assert.equal(rows.length, 4);
  assert.equal(rows[0].name, 'Stickyfrog');
  assert.equal(rows.find(r => r.uid === 'free').role, 'free');
  assert.equal(rows.find(r => r.uid === 'vip').role, 'vip');
  assert.equal(rows.find(r => r.uid === 'vip').name, 'VIP name');
  assert.equal(rows.find(r => r.uid === 'revoked').role, 'revoked');
});

test('account sync never writes access fields and skips unchanged identities', async () => {
  const user = {uid: 'fan', email: 'fan@example.invalid', emailVerified: false, displayName: 'Fan'};
  const calls = [];
  await syncAccount(user, async () => null, async (uid, data) => calls.push({uid, data}), () => 'server time');
  assert.deepEqual(calls, [{uid: 'fan', data: {email: user.email, emailVerified: false, displayName: 'Fan', updatedAt: 'server time'}}]);
  await syncAccount(user, async () => calls[0].data, async () => {throw Error('Unnecessary write');}, () => 'server time');
  await syncAccount(null, async () => {throw Error('Signed-out read');}, async () => {}, () => null);
});

test('administrator can find and select a free account; names are text and protected account is not editable', async () => {
  const {default: jsdom} = await import('./dom/node_modules/jsdom/lib/api.js');
  const dom = new jsdom.JSDOM('<main id="accounts"></main>');
  const target = dom.window.document.getElementById('accounts');
  let allowed = true, selected = null;
  const rows = mergeAccounts([{id: 'owner', data: {role: 'owner'}}], [{id: 'newfan', data: {email: 'newfan@example.invalid', displayName: '<img src=x onerror=bad()>'}}], 'owner');
  drawAccounts(target, rows, {ownerId: 'owner', authorized: () => allowed, edit: row => {selected = row;}});
  assert.equal(target.querySelectorAll('button').length, 1);
  assert.equal(target.querySelectorAll('img').length, 0);
  const input = target.querySelector('input');
  input.value = 'newfan@example.invalid'; input.dispatchEvent(new dom.window.Event('input'));
  assert.match(target.textContent, /1 of 2 account/);
  target.querySelector('button').click(); assert.equal(selected.uid, 'newfan'); assert.equal(selected.role, 'free');
  selected = null; allowed = false; target.querySelector('button').click(); assert.equal(selected, null);
  dom.window.close();
});
