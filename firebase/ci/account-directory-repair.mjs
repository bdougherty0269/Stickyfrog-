import {readFileSync, writeFileSync} from 'node:fs';

// Identity-only repair: no membership writes, rule publishing, or IAM changes.
const project = 'stickyfrog-official';
const token = process.env.ACCESS_TOKEN;
if (!token) throw Error('Missing deployment credential');
const key = readFileSync('../../index.html', 'utf8').match(/apiKey:"([^"]+)"/)[1];
const mask = 'users/localId,users/email,users/displayName,users/emailVerified,users/disabled,nextPageToken';
const redact = text => String(text || '').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]').replace(/Bearer\s+\S+/gi, '[redacted token]').slice(0, 400);
async function api(url, options = {}) {
  const response = await fetch(url, {...options, headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'}, signal: AbortSignal.timeout(30000)});
  const data = await response.json();
  if (!response.ok) {
    const error = Error(`HTTP ${response.status} ${redact(data.error?.status)}: ${redact(data.error?.message)}`);
    error.status = response.status;
    throw error;
  }
  return data;
}
let nextPageToken = '', imported = 0, unchanged = 0, seen = 0, skipped = 0;
do {
  const url = new URL(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:batchGet`);
  url.searchParams.set('maxResults', '1000');
  url.searchParams.set('fields', mask);
  if (nextPageToken) url.searchParams.set('nextPageToken', nextPageToken);
  let page;
  try { page = await api(url); }
  catch (error) {
    console.log('Identity-only account download failed: ' + error.message);
    if (error.status !== 400) throw error;
    // Some project configurations require their public API key for quota routing.
    url.searchParams.set('key', key);
    page = await api(url);
  }
  if (!Array.isArray(page.users) && page.users !== undefined) throw Error('Unexpected identity response');
  for (const user of page.users || []) {
    seen++;
    if (!user.localId || !user.email || user.disabled || user.email.length > 254 || /[\/]/.test(user.localId)) {skipped++; continue;}
    const docUrl = new URL(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/fanAccounts/${encodeURIComponent(user.localId)}`);
    const fields = {email: {stringValue: user.email}, emailVerified: {booleanValue: user.emailVerified === true}, displayName: {stringValue: String(user.displayName || '').slice(0, 80)}};
    let previous;
    try { previous = await api(docUrl); }
    catch (error) {if (error.status !== 404) throw error;}
    if (previous && Object.entries(fields).every(([field, value]) => JSON.stringify(previous.fields?.[field]) === JSON.stringify(value))) {unchanged++; continue;}
    const updatedAt = {timestampValue: new Date().toISOString()};
    for (const field of [...Object.keys(fields), 'updatedAt']) docUrl.searchParams.append('updateMask.fieldPaths', field);
    await api(docUrl, {method: 'PATCH', body: JSON.stringify({fields: {...fields, updatedAt}})});
    const verify = await api(docUrl);
    if (!Object.entries(fields).every(([field, value]) => JSON.stringify(verify.fields?.[field]) === JSON.stringify(value))) throw Error('Private identity write verification failed');
    imported++;
  }
  const previousToken = nextPageToken;
  nextPageToken = page.nextPageToken || '';
  if (nextPageToken && nextPageToken === previousToken) throw Error('Account pagination did not advance');
} while (nextPageToken);
const summary = {seen, imported, unchanged, skipped, membershipWrites: 0, rulesWrites: 0};
writeFileSync('directory-repair-summary.json', JSON.stringify(summary));
console.log(JSON.stringify(summary));
