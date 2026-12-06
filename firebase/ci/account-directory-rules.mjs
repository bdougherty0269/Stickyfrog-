import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const project = 'stickyfrog-official';
const root = `https://firebaserules.googleapis.com/v1/projects/${project}`;
const expectedHash = '937eb15f6bd17570721e8b9e02f159b71df505f78f4af699c3a7b9a369f7c31a';
const hash = text => createHash('sha256').update(text).digest('hex');
const check = (condition, message) => {if (!condition) throw Error(message);};
async function api(url, options = {}) {
  const response = await fetch(url, {...options, headers: {Authorization: `Bearer ${process.env.ACCESS_TOKEN}`, 'Content-Type': 'application/json'}});
  if (!response.ok) {
    const error = Error(`Google API returned HTTP ${response.status}`); error.status = response.status; throw error;
  }
  return response.json();
}

if (process.argv[2] === 'prepare') {
  const release = await api(`${root}/releases/cloud.firestore`);
  const ruleset = await api(`https://firebaserules.googleapis.com/v1/${release.rulesetName}`);
  const files = ruleset.source.files;
  check(files.length === 1, 'Unexpected rules source count');
  const baseline = files[0].content;
  check(hash(baseline) === expectedHash, 'Live baseline changed; inspect before publishing');
  check(!baseline.includes('match /fanAccounts/'), 'Directory rules already present');
  const owner = readFileSync('../../index.html', 'utf8').match(/const ownerId='([^']+)'/)[1];
  check(baseline.match(/function isOwner\(\)\s*\{[^}]+\}/)[0].includes(owner), 'Owner identity mismatch');
  const fragment = '\n' + readFileSync('../account-directory.rules.fragment', 'utf8').trimEnd() + '\n';
  const candidate = baseline.replace(/(\n\s*}\s*\n\s*}\s*)$/, fragment + '$1');
  check(candidate !== baseline && candidate.replace(fragment, '') === baseline, 'Only the directory block may be added');
  mkdirSync('backup', {recursive: true});
  writeFileSync('backup/release.json', JSON.stringify(release));
  writeFileSync('backup/ruleset.json', JSON.stringify(ruleset));
  writeFileSync('baseline.rules', baseline);
  writeFileSync('generated.rules', candidate);
  writeFileSync('candidate.json', JSON.stringify({source: {files: [{name: files[0].name, content: candidate}]}}));
  writeFileSync('directory-context.json', JSON.stringify({owner, baselineSha256: hash(baseline), candidateSha256: hash(candidate)}));
  console.log('Production backed up. Candidate only adds the private account directory.');
} else if (process.argv[2] === 'publish') {
  const previous = JSON.parse(readFileSync('backup/release.json'));
  const candidate = JSON.parse(readFileSync('candidate.json'));
  check((await api(`${root}/releases/cloud.firestore`)).rulesetName === previous.rulesetName, 'Production changed during testing');
  const created = await api(`${root}/rulesets`, {method: 'POST', body: JSON.stringify(candidate)});
  const stored = await api(`https://firebaserules.googleapis.com/v1/${created.name}`);
  check(stored.source.files.length === 1 && stored.source.files[0].content === candidate.source.files[0].content, 'Stored candidate mismatch');
  check((await api(`${root}/releases/cloud.firestore`)).rulesetName === previous.rulesetName, 'Production changed before publishing');
  await api(`${root}/releases/cloud.firestore`, {method: 'PATCH', body: JSON.stringify({release: {name: `projects/${project}/releases/cloud.firestore`, rulesetName: created.name}, updateMask: 'rulesetName'})});
  check((await api(`${root}/releases/cloud.firestore`)).rulesetName === created.name, 'Release verification failed');
  writeFileSync('publication.json', JSON.stringify({previousRuleset: previous.rulesetName, publishedRuleset: created.name, candidateSha256: hash(candidate.source.files[0].content)}));
  console.log('Published and verified the tested directory rules.');
} else if (process.argv[2] === 'backfill') {
  // Request only identity fields: no password material, tokens, or account dumps.
  // Never log or upload identities; writes stay in the private Firestore directory.
  let pageToken = '', imported = 0;
  try {
    do {
      const url = new URL(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:batchGet`);
      url.searchParams.set('maxResults', '1000');
      url.searchParams.set('fields', 'users(localId,email,displayName,emailVerified,disabled),nextPageToken');
      if (pageToken) url.searchParams.set('nextPageToken', pageToken);
      const page = await api(url);
      for (const user of page.users || []) {
        if (!user.localId || !user.email || user.disabled) continue;
        const fields = {
          email: {stringValue: user.email}, emailVerified: {booleanValue: user.emailVerified === true},
          displayName: {stringValue: String(user.displayName || '').slice(0, 80)}, updatedAt: {timestampValue: new Date().toISOString()},
        };
        const docUrl = new URL(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/fanAccounts/${encodeURIComponent(user.localId)}`);
        for (const key of Object.keys(fields)) docUrl.searchParams.append('updateMask.fieldPaths', key);
        await api(docUrl, {method: 'PATCH', body: JSON.stringify({fields})});
        imported++;
      }
      pageToken = page.nextPageToken || '';
    } while (pageToken);
    writeFileSync('backfill.json', JSON.stringify({status: 'complete', imported}));
    console.log(`Imported ${imported} existing account identity record(s). Membership roles were not changed.`);
  } catch (error) {
    writeFileSync('backfill.json', JSON.stringify({status: 'unavailable', imported, httpStatus: error.status || null}));
    console.log(`Existing-account import unavailable (HTTP ${error.status || 'unknown'}); ${imported} imported. Existing users appear after their next sign-in. No IAM permissions were changed.`);
  }
} else throw Error('Expected prepare, publish or backfill');
