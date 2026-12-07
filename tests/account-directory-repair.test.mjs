import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../firebase/ci/account-directory-repair.mjs', import.meta.url), 'utf8').replace("import {readFileSync, writeFileSync} from 'node:fs';", 'const {readFileSync, writeFileSync} = fixtures;');
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
async function run(respond) {
  const requests = [], logs = [], summaries = [];
  const fetch = async (url, options) => {
    url = new URL(url);
    requests.push({url, options});
    const [status, body] = respond(url, options);
    return {ok: status >= 200 && status < 300, status, json: async () => body};
  };
  const fixtures = {readFileSync: () => 'apiKey:"public-test-key"', writeFileSync: (path, content) => summaries.push(JSON.parse(content))};
  let error;
  try {await new AsyncFunction('fetch', 'process', 'console', 'fixtures', source)(fetch, {env: {ACCESS_TOKEN: 'opaque-test-credential'}}, {log: line => logs.push(line)}, fixtures);}
  catch (caught) {error = caught;}
  return {requests, logs, summaries, error};
}

test('imports paginated identities only, verifies private writes and skips disabled users', async () => {
  const docs = new Map();
  const result = await run((url, options) => {
    if (url.hostname === 'identitytoolkit.googleapis.com') {
      assert.equal(url.searchParams.get('fields'), 'users/localId,users/email,users/displayName,users/emailVerified,users/disabled,nextPageToken');
      assert(!url.search.includes('password'));
      return [200, url.searchParams.has('nextPageToken') ? {users: [{localId: 'second', email: 'second@example.invalid', disabled: true}]} : {users: [{localId: 'first', email: 'first@example.invalid', displayName: 'Fan', role: 'owner'}], nextPageToken: 'next'}];
    }
    assert.match(url.pathname, /\/documents\/fanAccounts\/first$/);
    if (options.method === 'PATCH') {docs.set(url.pathname, JSON.parse(options.body)); return [200, docs.get(url.pathname)];}
    return docs.has(url.pathname) ? [200, docs.get(url.pathname)] : [404, {error: {status: 'NOT_FOUND'}}];
  });
  assert.ifError(result.error);
  assert.deepEqual(result.summaries, [{seen: 2, imported: 1, unchanged: 0, skipped: 1, membershipWrites: 0, rulesWrites: 0}]);
  assert.deepEqual(Object.keys([...docs.values()][0].fields).sort(), ['displayName', 'email', 'emailVerified', 'updatedAt']);
  assert(!result.logs.join('').includes('first@example.invalid'));
});

test('unchanged identity is not rewritten and never changes a membership', async () => {
  const result = await run(url => url.hostname === 'identitytoolkit.googleapis.com'
    ? [200, {users: [{localId: 'same', email: 'fan@example.invalid'}]}]
    : [200, {fields: {email: {stringValue: 'fan@example.invalid'}, emailVerified: {booleanValue: false}, displayName: {stringValue: ''}}}]);
  assert.ifError(result.error);
  assert.equal(result.summaries[0].unchanged, 1);
  assert(result.requests.every(({options}) => !options.method));
});

test('400 gets one key-routed retry; permission errors remain failures and redact identities', async () => {
  let attempts = 0;
  const result = await run(url => {
    attempts++;
    if (attempts === 1) return [400, {error: {status: 'INVALID_ARGUMENT', message: 'API key required'}}];
    assert.equal(url.searchParams.get('key'), 'public-test-key');
    return [403, {error: {status: 'PERMISSION_DENIED', message: 'Denied for private@example.invalid'}}];
  });
  assert.equal(attempts, 2);
  assert.match(result.error.message, /HTTP 403/);
  assert(!result.error.message.includes('private@example.invalid'));
  assert.equal(result.summaries.length, 0);
});
