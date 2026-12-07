import {readFileSync, writeFileSync} from 'node:fs';
import {createHash, randomUUID} from 'node:crypto';

// Read-only inspection. Never create users, alter rules, or change memberships.
const project='stickyfrog-official';
const token=process.env.ACCESS_TOKEN;
if(!token)throw Error('Missing deployment credential');
async function read(url,options={}){
  const response=await fetch(url,{...options,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(25000)});
  return {status:response.status,data:await response.json()};
}
const release=await read(`https://firebaserules.googleapis.com/v1/projects/${project}/releases/cloud.firestore`);
if(release.status!==200)throw Error(`Rules release read failed: HTTP ${release.status}`);
const rules=await read(`https://firebaserules.googleapis.com/v1/${release.data.rulesetName}`);
if(rules.status!==200||rules.data.source?.files?.length!==1)throw Error('Unable to inspect single live rules source');
const source=rules.data.source.files[0].content;
const fragment=readFileSync('../account-directory.rules.fragment','utf8').trim();
const owner=readFileSync('../../index.html','utf8').match(/const ownerId='([^']+)'/)[1];
const summary={
  ruleset:release.data.rulesetName,
  rulesSha256:createHash('sha256').update(source).digest('hex'),
  directoryRulesMatch:source.includes(fragment)&&source.split('match /fanAccounts/').length===2,
  ownerIdentityMatches:source.match(/function isOwner\(\)\s*\{[^}]+\}/)?.[0].includes(owner)===true,
  productionWrites:0,
};
const probe=await read(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/fanAccounts/diagnostic-${randomUUID()}`);
summary.serviceDirectoryRead={httpStatus:probe.status,status:probe.data.error?.status||null,
  reason:probe.data.error?.details?.find(detail=>detail.reason)?.reason||null};
const requested=['firebaseauth.users.get','datastore.entities.get','datastore.entities.create','datastore.entities.update','datastore.entities.delete'];
const permissions=await read(`https://cloudresourcemanager.googleapis.com/v1/projects/${project}:testIamPermissions`,{method:'POST',body:JSON.stringify({permissions:requested})});
summary.servicePermissionCheck={httpStatus:permissions.status,
  granted:requested.filter(permission=>permissions.data.permissions?.includes(permission)),
  missing:permissions.status===200?requested.filter(permission=>!permissions.data.permissions?.includes(permission)):null};
writeFileSync('directory-diagnosis.json',JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary,null,2));
if(!summary.directoryRulesMatch||!summary.ownerIdentityMatches)throw Error('Live private-directory rules require inspection; no changes made');
