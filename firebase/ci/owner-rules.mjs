import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const project = 'stickyfrog-official';
const root = `https://firebaserules.googleapis.com/v1/projects/${project}`;
const expectedHash = '6fbb07c306772b178d9f001899fc3231556056fcd401447ba3d308b22978a9b9';
const expectedOldOwner = '2V2Dxb5incUBocSmgZHndQIHXd82';
const expectedOwner = '2V2DxbSincUBocSmgZHndQIHXd82';
const sha256 = text => createHash('sha256').update(text).digest('hex');

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) throw new Error(`Firebase Rules API returned ${response.status}`);
  return response.json();
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

if (process.argv[2] === 'prepare') {
  const release = await api(`${root}/releases/cloud.firestore`);
  const ruleset = await api(`https://firebaserules.googleapis.com/v1/${release.rulesetName}`);
  const files = ruleset.source.files;
  check(files.length === 1, 'Unexpected rule source count');
  const baseline = files[0].content;
  check(sha256(baseline) === expectedHash, 'Live rules changed; review the new baseline before publishing');
  const app = readFileSync('../../index.html', 'utf8');
  const appOwner = app.match(/const ownerId='([^']+)'/)[1];
  check(appOwner === expectedOwner, 'Application owner changed');
  const ownerFunction = baseline.match(/function isOwner\(\)\s*\{[^}]+\}/)[0];
  check(ownerFunction.includes(`"${expectedOldOwner}"`), 'Expected owner mismatch is absent');
  check(baseline.split(expectedOldOwner).length === 2, 'Owner ID occurs more than once');
  const candidate = baseline.replace(expectedOldOwner, expectedOwner);
  check(candidate.length === baseline.length, 'Unexpected rule size change');
  check([...candidate].filter((char, index) => char !== baseline[index]).length === 1, 'Only the owner ID character may change');
  const fragment = readFileSync('../suggestion-cooldown.rules.fragment', 'utf8').trim();
  check(baseline.includes(fragment) && candidate.includes(fragment), 'Suggestion rules differ from the verified fragment');
  mkdirSync('backup', {recursive: true});
  writeFileSync('backup/release.json', JSON.stringify(release, null, 2));
  writeFileSync('backup/ruleset.json', JSON.stringify(ruleset, null, 2));
  writeFileSync('baseline.rules', baseline);
  writeFileSync('generated.rules', candidate);
  writeFileSync('candidate.json', JSON.stringify({source: {files: [{name: files[0].name, content: candidate}]}}));
  writeFileSync('owner-context.json', JSON.stringify({owner: appOwner, wrongOwner: expectedOldOwner, baselineSha256: sha256(baseline), candidateSha256: sha256(candidate)}));
  console.log('Live owner mismatch confirmed; candidate changes exactly one character.');
} else if (process.argv[2] === 'publish') {
  const previous = JSON.parse(readFileSync('backup/release.json'));
  const candidate = JSON.parse(readFileSync('candidate.json'));
  const current = await api(`${root}/releases/cloud.firestore`);
  check(current.rulesetName === previous.rulesetName, 'Production changed during testing');
  const created = await api(`${root}/rulesets`, {method: 'POST', body: JSON.stringify(candidate)});
  const stored = await api(`https://firebaserules.googleapis.com/v1/${created.name}`);
  const storedFiles = stored.source.files;
  const candidateFiles = candidate.source.files;
  check(storedFiles.length === candidateFiles.length && storedFiles.every((file, index) =>
    file.name === candidateFiles[index].name && file.content === candidateFiles[index].content
  ), 'Created rules differ from the tested candidate');
  const latest = await api(`${root}/releases/cloud.firestore`);
  check(latest.rulesetName === previous.rulesetName, 'Production changed before publication');
  await api(`${root}/releases/cloud.firestore`, {method: 'PATCH', body: JSON.stringify({release: {name: `projects/${project}/releases/cloud.firestore`, rulesetName: created.name}, updateMask: 'rulesetName'})});
  const verified = await api(`${root}/releases/cloud.firestore`);
  check(verified.rulesetName === created.name, 'Published release does not match');
  writeFileSync('publication.json', JSON.stringify({previousRuleset: previous.rulesetName, publishedRuleset: created.name, candidateSha256: sha256(candidate.source.files[0].content)}, null, 2));
  console.log('Published and verified the exact tested owner ID correction.');
} else {
  throw new Error('Expected prepare or publish');
}
