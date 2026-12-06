import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,validateRequest} from '../supabase/functions/press-kit-requests/core.mjs';
const request={contactName:'Test Contact',organization:'Test Venue',reason:'Review Stickyfrog for our venue.',consent:true};
function harness(){
 const calls=[];
 const handler=createHandler({verifyIdentity:async token=>token==='Bearer test-owner'?{uid:'owner',email:'owner@example.invalid',owner:true}:token==='Bearer test-fan'?{uid:'fan-uid',email:'fan@example.invalid',owner:false}:null,db:async(path,method,data)=>{calls.push({path,method,data});if(path.startsWith('rpc/'))return {received:true,id:data.p_id};return path.includes('limit=100')?[]:[{id:'test'}];}});
 const send=(body,token,extra={})=>handler(new Request('https://press.example/',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://bdougherty0269.github.io',...(token?{Authorization:token}:{}),...extra},body:JSON.stringify(body)}));
 return {calls,send};
}
test('all actions require authentication before database access',async()=>{
 const h=harness();for(const token of [undefined,'Bearer forged'])for(const action of ['submit','list','status','delete'])assert.equal((await h.send({action,id:crypto.randomUUID(),request},token)).status,401);
 assert.equal(h.calls.length,0);
});
test('fans can request with server-derived identity but cannot read or moderate',async()=>{
 const h=harness(),id=crypto.randomUUID();const response=await h.send({action:'submit',id,request,uid:'owner',email:'forged@example.invalid',status:'sent'},'Bearer test-fan');
 assert.equal(response.status,200);assert.equal((await response.json()).id,id);
 assert.equal(h.calls[0].data.p_uid,'fan-uid');assert.equal(h.calls[0].data.p_data.email,'fan@example.invalid');assert.equal(h.calls[0].data.p_data.status,undefined);
 for(const action of ['list','status','delete'])assert.equal((await h.send({action,id,status:'sent'},'Bearer test-fan')).status,403);
 assert.equal(h.calls.length,1);
});
test('strict fields, lengths, references and contact consent',async()=>{
 assert.deepEqual(validateRequest(request),request);
 const h=harness();for(const changes of [{contactName:''},{reason:''},{reason:'x'.repeat(2001)},{organization:5},{consent:false},{uid:'spoof'},{email:'spoof@example.invalid'},{status:'sent'}])assert.equal((await h.send({action:'submit',id:crypto.randomUUID(),request:{...request,...changes}},'Bearer test-fan')).status,400);
 assert.equal((await h.send({action:'submit',id:'bad',request},'Bearer test-fan')).status,400);assert.equal(h.calls.length,0);
});
test('owner list is bounded and only supported statuses can be changed',async()=>{
 const h=harness(),id=crypto.randomUUID();assert.equal((await h.send({action:'list'},'Bearer test-owner')).status,200);assert.match(h.calls[0].path,/limit=100$/);
 for(const status of ['new','reviewed','sent','declined','archived'])assert.equal((await h.send({action:'status',id,status},'Bearer test-owner')).status,200);
 assert.equal((await h.send({action:'status',id,status:'approved-download'},'Bearer test-owner')).status,400);
 assert.deepEqual(Object.keys(h.calls[1].data).sort(),['status','updated_at']);assert.equal((await h.send({action:'delete',id},'Bearer test-owner')).status,200);
});
test('rejects unexpected origins and large bodies',async()=>{
 const h=harness();assert.equal((await h.send({action:'list'},'Bearer test-owner',{Origin:'https://evil.example'})).status,403);
 assert.equal((await h.send({filler:'x'.repeat(13000)},'Bearer test-fan')).status,413);assert.equal(h.calls.length,0);
});
test('receipt includes no kit, download URL or automatic delivery',async()=>{
 const h=harness(),id=crypto.randomUUID();const response=await h.send({action:'submit',id,request},'Bearer test-fan');assert.deepEqual(await response.json(),{received:true,id});
});
