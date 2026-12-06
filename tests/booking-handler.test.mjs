import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {createHandler,validateBooking} from '../supabase/functions/booking-requests/core.mjs';

const booking={contactName:'Test Venue Contact',email:'VENUE@example.com',phone:'',venue:'Test Venue',location:'Tamaqua, PA',eventDate:'2027-06-12',startTime:'19:30',performanceType:'Stickyfrog full band',eventType:'Club or bar',budget:'To discuss',details:'Synthetic booking test',consent:true};
function harness(){
 let time=Date.parse('2026-12-06T16:00:00Z');const calls=[];
 const sign=async value=>createHmac('sha256','test-only-secret').update(value).digest('hex');
 const handler=createHandler({now:()=>time,sign,verifySignature:async(value,sig)=>{const actual=await sign(value);return typeof sig==='string'&&sig.length===actual.length&&timingSafeEqual(Buffer.from(actual),Buffer.from(sig));},verifyOwner:async token=>token==='Bearer test-owner',db:async(path,method,data)=>{calls.push({path,method,data});if(path.startsWith('rpc/'))return {received:true,id:data.p_id};return path.startsWith('booking_requests?select=')?[]:[{id:'test-id'}];}});
 const send=(body,token,extra={})=>handler(new Request('https://booking.example/',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://bdougherty0269.github.io',...(token?{Authorization:token}:{}),...extra},body:JSON.stringify(body)}));
 return {send,calls,handler,advance:ms=>{time+=ms;}};
}
test('validates contact information, dates, lengths and exact fields',()=>{
 assert.equal(validateBooking(booking,'2026-12-06').email,'venue@example.com');
 for(const changes of [{email:'bad'},{eventDate:'2027-02-30'},{eventDate:'2026-01-01'},{contactName:''},{details:'x'.repeat(2001)},{performanceType:'fake'},{consent:false},{status:'contacted'},{phone:123}]){
  assert.throws(()=>validateBooking({...booking,...changes},'2026-12-06'));
 }
});
test('rejects every private action without a verified owner before database access',async()=>{
 const h=harness();
 for(const token of [undefined,'Bearer fake','Bearer ordinary-fan'])for(const action of ['list','status','delete']){
  const response=await h.send({action,id:crypto.randomUUID(),status:'contacted'},token);assert.equal(response.status,401);
 }
 assert.equal(h.calls.length,0);
});
test('valid public request passes only normalized fields and hashed rate identities to atomic RPC',async()=>{
 const h=harness();const challenge=(await (await h.send({action:'challenge'})).json()).challenge;h.advance(3000);
 const id=crypto.randomUUID();const response=await h.send({action:'submit',id,challenge,website:'',booking});
 assert.equal(response.status,200);assert.equal((await response.json()).id,id);
 assert.equal(h.calls.length,1);assert.equal(h.calls[0].path,'rpc/submit_booking_request');
 assert.equal(h.calls[0].data.p_data.email,'venue@example.com');assert.match(h.calls[0].data.p_email_key,/^e:[a-f0-9]{64}$/);assert.match(h.calls[0].data.p_hash,/^[a-f0-9]{64}$/);
});
test('blocks modified/expired/too-fast challenges, honeypots, bad references and invalid fields',async()=>{
 const h=harness();const challenge=(await (await h.send({action:'challenge'})).json()).challenge;const valid={action:'submit',id:crypto.randomUUID(),challenge,website:'',booking};
 assert.equal((await h.send(valid)).status,400);h.advance(3000);
 for(const changes of [{challenge:challenge+'a'},{website:'spam'},{id:'123'},{booking:{...booking,owner:true}},{booking:{...booking,consent:false}}])assert.equal((await h.send({...valid,...changes})).status,400);
 h.advance(46*60000);assert.equal((await h.send(valid)).status,400);assert.equal(h.calls.length,0);
});
test('private operations require valid IDs and statuses and owner list is bounded',async()=>{
 const h=harness();assert.equal((await h.send({action:'list'},'Bearer test-owner')).status,200);assert.match(h.calls[0].path,/limit=100$/);
 const id=crypto.randomUUID();assert.equal((await h.send({action:'status',id,status:'contacted'},'Bearer test-owner')).status,200);
 assert.deepEqual(Object.keys(h.calls[1].data).sort(),['status','updated_at']);
 assert.equal((await h.send({action:'status',id,status:'confirmed'},'Bearer test-owner')).status,400);
 assert.equal((await h.send({action:'delete',id:'bad'},'Bearer test-owner')).status,400);
 assert.equal((await h.send({action:'delete',id},'Bearer test-owner')).status,200);
});
test('rejects other origins and oversized bodies without database access',async()=>{
 const h=harness();assert.equal((await h.send({action:'challenge'},null,{Origin:'https://evil.example'})).status,403);
 assert.equal((await h.send({action:'submit',filler:'x'.repeat(13000)})).status,413);assert.equal(h.calls.length,0);
});
