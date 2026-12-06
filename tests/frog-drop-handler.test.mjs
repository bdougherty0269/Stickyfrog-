import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,validateDrop} from '../supabase/functions/frog-drop/core.mjs';
const id='9f38690b-35ef-4f84-8a43-dba933021763',owner='2V2DxbSincUBocSmgZHndQIHXd82';
const now=Date.parse('2026-12-06T22:00:00Z');
const drop={recipientUid:'fan1',recipientName:'Fan One',title:'T-shirt',details:'Collect from Brian',rewardType:'merch',eventId:null,stageOnly:false,opensAt:'2026-12-06T21:00:00Z',closesAt:'2026-12-07T21:00:00Z'};
function setup(serve=async()=>({ok:true,drop:{id}})){
 const calls=[];const handler=createHandler({now:()=>now,db:async(...args)=>{calls.push(args);return serve(...args);},verifyIdentity:async token=>token==='Bearer owner'?{uid:owner,owner:true}:token==='Bearer fan'?{uid:'fan1',owner:false}:null});
 return {calls,call:async(body,token='fan',options={})=>{const r=await handler(new Request('https://test.invalid',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://bdougherty0269.github.io',...(token?{Authorization:'Bearer '+token}:{}),...options.headers},body:typeof body==='string'?body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};}};
}
test('every action requires authentication and all owner actions reject ordinary fans',async()=>{
 const h=setup();for(const action of ['mine','join','leave','claim','candidates','owner_drops','save','issue','cancel','fulfill'])assert.equal((await h.call({action,id},null)).status,401,action);
 for(const action of ['candidates','owner_drops','save','issue','cancel','fulfill'])assert.equal((await h.call({action,id},'fan')).status,403,action);assert.equal(h.calls.length,0);
});
test('strict reward validation rejects extra fields, invalid identities, admission and bad schedules',()=>{
 assert.equal(validateDrop(drop,now).recipient_uid,'fan1');
 for(const raw of [{...drop,status:'fulfilled'},{...drop,recipientUid:'fan&select=*'},{...drop,title:''},{...drop,rewardType:'admission'},{...drop,stageOnly:true},{...drop,closesAt:drop.opensAt},{...drop,closesAt:'2020-01-01'}])assert.throws(()=>validateDrop(raw,now));
});
test('draft save is owner-only and uses token identity, validated fields and client retry reference',async()=>{
 const h=setup();const r=await h.call({action:'save',id,drop,uid:'forged'},'owner');assert.equal(r.status,200);assert.equal(h.calls[0][0],'rpc/frog_drop_save');assert.equal(h.calls[0][2].p_actor_uid,owner);assert.equal(h.calls[0][2].p_data.recipient_uid,'fan1');assert.equal(h.calls[0][2].p_id,id);
});
test('fan list is scoped to token UID and exposes only their reward fields',async()=>{
 const h=setup(async path=>path==='rpc/frog_drop_list'?{total:1,drops:[{id,title:'T-shirt',recipient_uid:'fan1',recipient_name:'Private name',created_at:'internal',status:'pending',effective_status:'pending'}]}:[]);
 const r=await h.call({action:'mine',uid:'another-fan',page:2});assert.equal(r.status,200);assert.equal(h.calls[0][2].p_uid,'fan1');assert.equal(h.calls[0][2].p_owner,false);assert.equal(h.calls[0][2].p_offset,200);assert.deepEqual(Object.keys(r.data.drops[0]),['id','title','status','effective_status']);
});
test('claim ignores spoofed recipient/status and gives an idempotent safe receipt',async()=>{
 const h=setup(async()=>({ok:true,drop:{id,recipient_uid:'fan1',recipient_name:'Secret',claimed_at:'stamp',status:'claimed'}}));
 const r=await h.call({action:'claim',id,uid:'owner',status:'fulfilled'});assert.equal(r.status,200);assert.equal(h.calls[0][2].p_actor_uid,'fan1');assert.equal(h.calls[0][2].p_action,'claim');assert.equal(r.data.drop.recipient_uid,undefined);assert.equal(r.data.drop.claimed_at,'stamp');
});
test('fan directory join needs consent and can only save/delete the caller profile',async()=>{
 const h=setup();assert.equal((await h.call({action:'join',displayName:'Fan',consent:false})).status,400);
 assert.equal((await h.call({action:'join',displayName:'Fan',consent:true,uid:'other'})).status,200);assert.equal(h.calls[0][2].uid,'fan1');assert.equal(h.calls[0][3],'resolution=merge-duplicates,return=minimal');
 await h.call({action:'leave',uid:'other'});assert.equal(h.calls[1][0],'frog_drop_fans?uid=eq.fan1');
});
test('owner handover needs explicit confirmation; attendance confirmation reaches the atomic RPC',async()=>{
 const h=setup();assert.equal((await h.call({action:'fulfill',id},'owner')).status,400);assert.equal(h.calls.length,0);
 assert.equal((await h.call({action:'fulfill',id,confirmDelivered:true,confirmAttendance:true},'owner')).status,200);assert.equal(h.calls[0][2].p_confirm_delivered,true);assert.equal(h.calls[0][2].p_confirm_attendance,true);
});
test('bounded queries, bad references and transition failures return useful errors',async()=>{
 const h=setup(async()=>({error:'Claim window closed',code:'closed'}));
 assert.equal((await h.call({action:'claim',id:'bad'})).status,400);assert.equal((await h.call({action:'mine',page:-1})).status,400);assert.equal((await h.call({action:'owner_drops',status:'bad'},'owner')).status,400);assert.equal((await h.call({action:'candidates',eventId:'bad'},'owner')).status,400);
 assert.equal((await h.call({action:'claim',id})).status,409);assert.equal(h.calls.length,1);
});
test('cross-origin, oversized and malformed requests are rejected before database access',async()=>{
 const h=setup();assert.equal((await h.call({action:'mine'},'fan',{headers:{Origin:'https://untrusted.invalid'}})).status,403);assert.equal((await h.call('x')).status,400);assert.equal((await h.call({action:'join',displayName:'x'.repeat(13000)})).status,413);assert.equal(h.calls.length,0);
});
