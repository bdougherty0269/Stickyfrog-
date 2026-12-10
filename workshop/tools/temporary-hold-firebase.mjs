import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const project='stickyfrog-official',base='https://firebaserules.googleapis.com/v1';
const releaseUrl=base+'/projects/'+project+'/releases/cloud.firestore';
const hash=x=>createHash('sha256').update(x).digest('hex');
const candidate=readFileSync('firebase/temporary-hold.rules','utf8');
const baseline=readFileSync('firebase/baseline/firestore.rules','utf8');
const token=process.env.ACCESS_TOKEN;
if(!token)throw Error('Existing short-lived OIDC credential required');
async function request(url,method='GET',body){
 const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
 const data=await r.json().catch(()=>({}));return {status:r.status,data};
}
async function release(){const r=await request(releaseUrl);if(r.status!==200)throw Error('Rules release read failed: '+r.status);return r.data;}
const phase=process.argv[2];
if(phase==='prepare'){
 const current=await release(),r=await request(base+'/'+current.rulesetName);
 if(r.status!==200||r.data.source?.files?.length!==1)throw Error('Unexpected live rules structure');
 if(hash(r.data.source.files[0].content)!==hash(baseline))throw Error('Live rules changed; preserve current state and stop');
 writeFileSync('firebase/hold-lease.json',JSON.stringify({previous:current.rulesetName,baselineHash:hash(baseline),candidateHash:hash(candidate),sourceName:r.data.source.files[0].name}));
 console.log('HOLD_BASELINE='+JSON.stringify({previous:current.rulesetName,baselineHash:hash(baseline),candidateHash:hash(candidate)}));
}else if(phase==='publish'){
 const lease=JSON.parse(readFileSync('firebase/hold-lease.json','utf8'));
 if(lease.candidateHash!==hash(candidate))throw Error('Tested candidate changed');
 if((await release()).rulesetName!==lease.previous)throw Error('Concurrent rules change; stopping');
 const created=await request(base+'/projects/'+project+'/rulesets','POST',{source:{files:[{name:lease.sourceName,content:candidate}]}});
 if(created.status!==200||!created.data.name)throw Error('Rules creation failed: '+created.status);
 if((await release()).rulesetName!==lease.previous)throw Error('Concurrent rules change; stopping');
 const published=await request(releaseUrl,'PATCH',{release:{name:'projects/'+project+'/releases/cloud.firestore',rulesetName:created.data.name},updateMask:'rulesetName'});
 if(published.status!==200||(await release()).rulesetName!==created.data.name)throw Error('Rules publication not verified');
 const authUrl='https://identitytoolkit.googleapis.com/admin/v2/projects/'+project+'/config';
 const before=await request(authUrl);let signup={verified:false,status:before.status};
 if(before.status===200){
  signup.previousDisabledUserSignup=before.data.client?.permissions?.disabledUserSignup===true;
  const changed=await request(authUrl+'?updateMask=client.permissions.disabledUserSignup','PATCH',{client:{permissions:{disabledUserSignup:true}}});
  const after=await request(authUrl);
  signup={...signup,status:changed.status,verified:changed.status===200&&after.status===200&&after.data.client?.permissions?.disabledUserSignup===true};
 }
 const denied=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/bathroomWall?pageSize=1');
 if(denied.status!==403)throw Error('Anonymous Firestore access not suspended: '+denied.status);
 console.log('HOLD_FIREBASE_RECEIPT='+JSON.stringify({...lease,active:created.data.name,publicReadStatus:denied.status,signup}));
 if(!signup.verified)console.log('SIGNUP_BLOCKER: Existing credential cannot verify a provider-level signup pause. No IAM expansion or billing change attempted.');
}else throw Error('Unknown phase');
