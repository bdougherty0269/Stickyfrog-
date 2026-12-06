// Dedicated synthetic fan API check. prepare -> seed three synthetic rows -> verify.
// verify/cleanup delete the temporary accounts and profile. Remove seeded rewards separately.
const assert=require('node:assert/strict'),fs=require('node:fs'),{randomUUID,randomBytes}=require('node:crypto');
const statePath='/tmp/stickyfrog-drop-api-test.json';
const origin='https://bdougherty0269.github.io',base='https://jwatfevnzgxovkxdeyvk.supabase.co';
const firebaseKey='AIzaSyDjvMN8gd2G8Sd1Byi2QI8zbDhytOvEh6U',publicKey='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
const headers={'Content-Type':'application/json',Origin:origin,Referer:origin+'/Stickyfrog-/'};
async function auth(action,body){const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+firebaseKey,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});const d=await r.json();assert.equal(r.status,200,'Synthetic account '+action);return d;}
async function call(body,token){const r=await fetch(base+'/functions/v1/frog-drop',{method:'POST',headers:{...headers,apikey:publicKey,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});return {status:r.status,data:await r.json()};}
async function cleanup(s){
 const errors=[];for(const a of s.accounts){try{assert.equal((await call({action:'leave'},a.idToken)).status,200);await auth('delete',{idToken:a.idToken});}catch(e){errors.push(e.message);}}
 if(errors.length)throw Error('Cleanup incomplete: '+errors.join('; '));if(fs.existsSync(statePath))fs.unlinkSync(statePath);console.log('Temporary fan accounts and reward profiles removed');
}
(async()=>{
 const phase=process.argv[2];
 if(phase==='prepare'){
  assert(!fs.existsSync(statePath),'A previous synthetic test needs cleanup first');
  const s={accounts:[],dropId:randomUUID(),draftId:randomUUID(),otherId:randomUUID()};
  try{for(let i=0;i<2;i++)s.accounts.push(await auth('signUp',{email:'frog-drop-test-'+randomUUID()+'@example.invalid',password:'Sf!'+randomBytes(24).toString('base64url'),returnSecureToken:true}));fs.writeFileSync(statePath,JSON.stringify(s),{mode:0o600});console.log(JSON.stringify({uids:s.accounts.map(a=>a.localId),dropId:s.dropId,draftId:s.draftId,otherId:s.otherId}));}catch(e){await cleanup(s);throw e;}return;
 }
 const s=JSON.parse(fs.readFileSync(statePath,'utf8'));if(phase==='cleanup'){await cleanup(s);return;}assert.equal(phase,'verify');
 try{
  const [a,b]=s.accounts;
  for(const action of ['mine','join','leave','claim','candidates','owner_drops','save','issue','cancel','fulfill'])assert.equal((await call({action,id:s.dropId})).status,401,action);
  for(const action of ['candidates','owner_drops','save','issue','cancel','fulfill'])assert.equal((await call({action,id:s.dropId},a.idToken)).status,403,action);
  console.log('PASS signed-out denial and signed-in non-owner management denial');
  let r=await call({action:'mine',uid:b.localId},a.idToken);assert.equal(r.status,200);assert.equal(r.data.total,1);assert.equal(r.data.drops[0].id,s.dropId);assert.equal(r.data.drops[0].recipient_uid,undefined);assert(!r.data.drops.some(d=>d.id===s.draftId||d.id===s.otherId));
  r=await call({action:'mine'},b.idToken);assert.equal(r.data.total,1);assert.equal(r.data.drops[0].id,s.otherId);
  console.log('PASS private drafts hidden, other fan rewards hidden and body identity ignored');
  assert.equal((await call({action:'claim',id:s.dropId},b.idToken)).status,404);
  r=await call({action:'claim',id:s.dropId,uid:b.localId,status:'fulfilled'},a.idToken);assert.equal(r.status,200);assert.equal(r.data.drop.status,'claimed');const receipt=r.data;
  r=await call({action:'claim',id:s.dropId},a.idToken);assert.equal(r.status,200);assert.deepEqual(r.data,receipt);
  r=await call({action:'mine'},a.idToken);assert.equal(r.data.drops[0].status,'claimed');assert.equal(r.data.drops[0].fulfilled_at,null);
  console.log('PASS recipient-only claim, duplicate-safe receipt and separate manual handover');
  assert.equal((await call({action:'join',displayName:'APP TEST',consent:false},a.idToken)).status,400);
  assert.equal((await call({action:'join',displayName:'APP TEST - temporary fan',consent:true,uid:b.localId},a.idToken)).status,200);
  r=await call({action:'mine'},a.idToken);assert.equal(r.data.profile.display_name,'APP TEST - temporary fan');r=await call({action:'mine'},b.idToken);assert.equal(r.data.profile,null);
  assert.equal((await call({action:'mine'},a.idToken.slice(0,-8)+'tampered')).status,401);
  for(const table of ['frog_drops','frog_drop_fans']){const r=await fetch(base+'/rest/v1/'+table+'?select=*',{headers:{...headers,apikey:publicKey},signal:AbortSignal.timeout(20000)});assert([401,403].includes(r.status),table);}
  console.log('PASS voluntary directory consent, token-derived profile identity, tampered token and denied direct REST reads');
 }finally{await cleanup(s);}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
