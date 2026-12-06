// Optional live check against a dedicated, synthetic show seeded by the maintainer.
// Usage: node tests/live-frog-live-check.cjs <synthetic-event-uuid>
// The account and its check-in are removed in finally. Remove the seeded show separately.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const eventId=process.argv[2];
assert.match(eventId||'',/^[0-9a-f-]{36}$/);
const firebaseKey='AIzaSyDjvMN8gd2G8Sd1Byi2QI8zbDhytOvEh6U';
const origin='https://bdougherty0269.github.io';
const headers={'Content-Type':'application/json',Origin:origin,Referer:origin+'/Stickyfrog-/'};
const endpoint='https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/frog-live';
const publicKey='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
async function call(body,token){
 const response=await fetch(endpoint,{method:'POST',headers:{...headers,apikey:publicKey,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 return {status:response.status,data:await response.json()};
}
(async()=>{
 let token=null;
 try{
  let r=await call({action:'events'});assert.equal(r.status,200);
  const show=r.data.events.find(e=>e.id===eventId);assert(show?.accepting_checkins);
  assert(!JSON.stringify(r.data).match(/display_name|checkin_count|"uid"|"total"/));
  console.log('PASS public shows expose no fan names, identities or counts');
  for(const action of ['my_checkins','check_in','undo_checkin','owner_events','save_event','publish','unpublish','open','close','cancel','delete_event','attendance','remove_checkin']){
   assert.equal((await call({action,id:eventId})).status,401,action);
  }
  console.log('PASS every personal/owner action rejects signed-out requests');
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+firebaseKey,{method:'POST',headers,body:JSON.stringify({email:'frog-live-test-'+randomUUID()+'@example.invalid',password:'Sf!'+randomBytes(24).toString('base64url'),returnSecureToken:true})});
  assert.equal(response.status,200,'Synthetic account creation');
  const account=await response.json();token=account.idToken;
  for(const action of ['owner_events','save_event','publish','unpublish','open','close','cancel','delete_event','attendance','remove_checkin'])assert.equal((await call({action,id:eventId,uid:'someone-else'} ,token)).status,403,action);
  console.log('PASS a real signed-in fan cannot read attendance or manage shows');
  const body={action:'check_in',id:eventId,displayName:'APP TEST - temporary fan',consent:true,uid:'spoofed-owner'};
  assert.equal((await call({...body,consent:false},token)).status,400);
  r=await call(body,token);assert.equal(r.status,200);assert.equal(r.data.checked_in,true);
  const receipt=r.data;
  const retry=await call(body,token);assert.equal(retry.status,200);assert.deepEqual(retry.data,receipt);
  r=await call({action:'my_checkins',uid:'someone-else'},token);assert.equal(r.status,200);
  assert.equal(r.data.checkins.filter(e=>e.event_id===eventId).length,1);
  assert(!JSON.stringify(r.data).includes('APP TEST'));
  console.log('PASS consent, token-derived identity, saved receipt and duplicate-safe retry');
  assert.equal((await call({action:'attendance',id:eventId},token.slice(0,-8)+'tampered')).status,401);
  r=await call({action:'undo_checkin',id:eventId,uid:'someone-else'},token);assert.equal(r.status,200);
  r=await call({action:'my_checkins'},token);assert.equal(r.status,200);assert.equal(r.data.checkins.length,0);
  console.log('PASS tampered token rejected; fan can undo their own check-in');
  for(const resource of ['frog_live_events','frog_live_checkins']){
   const res=await fetch('https://jwatfevnzgxovkxdeyvk.supabase.co/rest/v1/'+resource+'?select=*',{headers:{...headers,apikey:publicKey}});
   assert([401,403].includes(res.status),resource);
  }
  console.log('PASS direct REST reads of both tables denied');
 }finally{
  if(token){
   const removed=await call({action:'undo_checkin',id:eventId},token);
   assert.equal(removed.status,200,'Synthetic check-in cleanup');
   const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:delete?key='+firebaseKey,{method:'POST',headers,body:JSON.stringify({idToken:token})});
   assert.equal(response.status,200,'Synthetic account cleanup');
   console.log('Temporary fan account and its check-in removed');
  }
 }
})().catch(error=>{console.error(error.message);process.exitCode=1;});
