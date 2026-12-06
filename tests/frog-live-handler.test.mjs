import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHandler,validateEvent} from '../supabase/functions/frog-live/core.mjs';
const id='9f38690b-35ef-4f84-8a43-dba933021763';
const event={title:'Stickyfrog test',venue:'Test only',location:'Tamaqua, PA',startsAt:'2027-06-12T23:00:00Z',closesAt:'2027-06-13T07:00:00Z'};
function harness(role='fan',result=[]){
 const calls=[];
 const handler=createHandler({now:()=>Date.parse('2027-06-12T23:15:00Z'),verifyIdentity:async auth=>auth==='Bearer valid'?{uid:'fan-123',owner:role==='owner'}:null,db:async(...args)=>{calls.push(args);if(result instanceof Error)throw result;return result;}});
 const call=async(body,auth='Bearer valid',extra={})=>{const r=await handler(new Request('https://example.test',{method:'POST',headers:{'content-type':'application/json',origin:'https://bdougherty0269.github.io',...(auth?{authorization:auth}:{}),...extra},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};};
 return {call,calls};
}
test('public show listing is constrained to published dates and contains no attendance query',async()=>{
 const h=harness('fan',[{id,opens_at:'2027-06-12T21:00:00Z',closes_at:event.closesAt,checkin_enabled:true}]);
 const r=await h.call({action:'events'},null);assert.equal(r.status,200);assert.equal(r.data.events[0].accepting_checkins,true);
 assert.match(h.calls[0][0],/status=eq.published/);assert.match(h.calls[0][0],/limit=100/);assert(!h.calls[0][0].includes('uid'));assert(!h.calls[0][0].includes('checkins'));
});
test('all personal and owner actions require sign-in before database access',async()=>{
 const h=harness();
 for(const action of ['my_checkins','check_in','undo_checkin','owner_events','save_event','publish','unpublish','open','close','cancel','delete_event','attendance','remove_checkin'])assert.equal((await h.call({action,id},null)).status,401,action);
 assert.equal(h.calls.length,0);
});
test('ordinary fans cannot create, publish, count or read other fans',async()=>{
 const h=harness();
 for(const action of ['owner_events','save_event','publish','unpublish','open','close','cancel','delete_event','attendance','remove_checkin'])assert.equal((await h.call({action,id,uid:'someone-else'})).status,403,action);
 assert.equal(h.calls.length,0);
});
test('check-in derives identity from the token, requires consent and uses atomic RPC',async()=>{
 const h=harness('fan',{checked_in:true,event_id:id,created_at:'2027-06-12T23:15:00Z'});
 assert.equal((await h.call({action:'check_in',id,displayName:' Brian ',consent:false})).status,400);
 assert.equal((await h.call({action:'check_in',id,displayName:'',consent:true})).status,400);
 assert.equal((await h.call({action:'check_in',id,displayName:' Brian ',consent:true,uid:'spoofed-owner'})).status,200);
 assert.deepEqual(h.calls[0],['rpc/frog_live_check_in','POST',{p_event_id:id,p_uid:'fan-123',p_name:'Brian',p_consent:true}]);
});
test('closed or nonexistent shows do not produce success receipts',async()=>{
 for(const [code,status] of [['closed',409],['not_found',404]]){const h=harness('fan',{code,error:'Unavailable'});const r=await h.call({action:'check_in',id,displayName:'Fan',consent:true});assert.equal(r.status,status);assert(!r.data.checked_in);}
});
test('fans can only retrieve and remove their own check-in',async()=>{
 const h=harness();await h.call({action:'my_checkins',uid:'someone-else'});await h.call({action:'undo_checkin',id,uid:'someone-else'});
 for(const c of h.calls){assert.match(c[0],/uid=eq.fan-123/);assert(!c[0].includes('someone-else'));}
 assert.match(h.calls[1][0],new RegExp('event_id=eq.'+id));
});
test('owner dates are normalized and invalid windows or extra event fields rejected',async()=>{
 const data=validateEvent(event);assert.equal(data.opens_at,'2027-06-12T21:00:00.000Z');
 for(const bad of [{...event,closesAt:event.startsAt},{...event,closesAt:'2027-06-16T00:00:00Z'},{...event,title:'x'.repeat(121)},{...event,status:'published'},{...event,startsAt:null}])assert.throws(()=>validateEvent(bad));
 const h=harness('owner',{saved:true});assert.equal((await h.call({action:'save_event',id,event})).status,200);assert.equal(h.calls[0][2].p_action,'save');assert.deepEqual(h.calls[0][2].p_data,data);
});
test('owner attendance is paginated and mutations validate identifiers',async()=>{
 const h=harness('owner',{total:101,checkins:[]});
 assert.equal((await h.call({action:'attendance',id,page:-1})).status,400);assert.equal((await h.call({action:'attendance',id,page:1})).status,200);assert.equal(h.calls[0][2].p_offset,100);
 assert.equal((await h.call({action:'publish',id:'bad'})).status,400);
 assert.equal((await h.call({action:'remove_checkin',id,uid:'x'.repeat(129)})).status,400);
});
test('request boundaries and internal failures are handled without leaking data',async()=>{
 const h=harness('fan',new Error('secret-service-key'));
 assert.equal((await h.call({action:'events'},null,{origin:'https://evil.example'})).status,403);
 assert.equal((await h.call({action:'events',padding:'x'.repeat(13000)})).status,413);
 const r=await h.call({action:'events'},null);assert.equal(r.status,503);assert(!JSON.stringify(r.data).includes('secret-service-key'));
});
test('function owner identity matches the actual app owner exactly',()=>{
 const server=readFileSync(new URL('../supabase/functions/frog-live/index.ts',import.meta.url),'utf8');
 const app=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.equal(server.match(/ownerUid='([^']+)'/)[1],app.match(/const ownerId='([^']+)'/)[1]);
 assert.match(server,/algorithms:\['RS256'\]/);assert.match(server,/issuer:'https:\/\/securetoken.google.com\/'\+project,audience:project/);
});
