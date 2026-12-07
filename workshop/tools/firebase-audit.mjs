import {createHash} from 'node:crypto';
import {appendFileSync} from 'node:fs';
const project='stickyfrog-official', token=process.env.ACCESS_TOKEN;
if (!token) throw Error('Short-lived GitHub credential required');
async function request(url, options={}) {
  const response=await fetch(url,{...options,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(25000)});
  let data;try {data=await response.json();}catch {data={};}
  return {status:response.status,data};
}
const base='https://firebaserules.googleapis.com/v1';
const release=await request(`${base}/projects/${project}/releases/cloud.firestore`);
if(release.status!==200 || !release.data.rulesetName?.startsWith(`projects/${project}/rulesets/`)) throw Error(`Rules read unavailable: HTTP ${release.status}`);
const ruleset=await request(`${base}/${release.data.rulesetName}`);
if(ruleset.status!==200 || !ruleset.data.source?.files?.length) throw Error('Rules source unavailable');
const permissions=['firebaserules.rulesets.get','firebaserules.rulesets.create','firebaserules.releases.get','firebaserules.releases.update','datastore.entities.get','datastore.entities.list','datastore.entities.create','datastore.entities.update','datastore.entities.delete','firebaseauth.users.get','firebaseauth.users.create','firebaseauth.users.update','firebaseauth.users.delete','resourcemanager.projects.getIamPolicy','iam.workloadIdentityPoolProviders.get'];
// testIamPermissions is a read-only permission query even though its REST verb is POST.
const iam=await request(`https://cloudresourcemanager.googleapis.com/v1/projects/${project}:testIamPermissions`,{method:'POST',body:JSON.stringify({permissions})});
const provider=await request('https://iam.googleapis.com/v1/projects/982422879323/locations/global/workloadIdentityPools/stickyfrog-github/providers/github-actions');
const billing=await request(`https://cloudbilling.googleapis.com/v1/projects/${project}/billingInfo`);
const files=ruleset.data.source.files.map(f=>({name:f.name,sha256:createHash('sha256').update(f.content).digest('hex'),bytes:Buffer.byteLength(f.content)}));
const report={project,commit:process.env.GITHUB_SHA,ruleset:release.data.rulesetName,rules:files,permissions:{status:iam.status,granted:iam.status===200?iam.data.permissions??[]:null},provider:{status:provider.status,attributeCondition:provider.status===200?provider.data.attributeCondition??null:null},billing:{status:billing.status,enabled:billing.status===200?billing.data.billingEnabled??false:null},scope:'Rules/IAM/billing metadata only. No application records or authentication users read or written.'};
console.log('WORKSHOP_AUDIT_JSON='+JSON.stringify(report));
// Security rules are source, not user records. Retain an exact recoverable snapshot in
// the run log without creating billed artifacts or long-lived deployment credentials.
console.log('WORKSHOP_RULES_BASE64='+Buffer.from(JSON.stringify(ruleset.data.source)).toString('base64'));
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Read-only workshop audit\n\n```json\n'+JSON.stringify(report,null,2)+'\n```\n');
