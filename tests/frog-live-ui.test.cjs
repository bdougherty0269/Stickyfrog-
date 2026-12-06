const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('./dom/node_modules/jsdom');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','frog-live.js'),'utf8');
const id='9f38690b-35ef-4f84-8a43-dba933021763';
const event={id,title:'App test show',venue:'Test venue',location:'Tamaqua',starts_at:'2027-06-12T23:00:00Z',opens_at:'2027-06-12T21:00:00Z',closes_at:'2027-06-13T07:00:00Z',accepting_checkins:true,checkin_enabled:true,status:'published',checkin_count:0};
async function settle(){for(let i=0;i<20;i++)await new Promise(setImmediate);}
function setup(route,serve){
 const dom=new JSDOM('<main><div id="sfLiveRoot">Loading shows…</div><form id="sfMemberForm"></form></main>',{url:'https://bdougherty0269.github.io/Stickyfrog-/#'+route,runScripts:'outside-only'}),w=dom.window,calls=[];
 w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.AbortSignal.timeout=AbortSignal.timeout;w.go=k=>{w.location.hash=k;};
 w.fetch=async(url,options)=>{const body=JSON.parse(options.body);calls.push(body);return new Response(JSON.stringify(await serve(body)),{status:200});};
 w.eval(source);return {w,calls,dom};
}
test('signed-out visitors see sign-in, no check-in form and no private fetch',async()=>{
 const h=setup('live',async()=>({events:[event]}));h.w.sfFrogLive.mountPublic({getUser:()=>null,getToken:async()=>{throw Error('unexpected token request');}});await settle();
 assert.match(h.w.document.body.textContent,/Sign in to check in/);assert(!h.w.document.getElementById('sfLiveRoot').textContent.includes('Loading shows…'));assert.equal(h.w.document.querySelectorAll('.sfLiveCheckin').length,0);assert.deepEqual(h.calls.map(b=>b.action),['events']);h.dom.window.close();
});
test('a signed-in fan can check in, sees receipt and can undo without duplicate forms',async()=>{
 let checked=false;
 const h=setup('live',async body=>{
  if(body.action==='events')return {events:[event]};if(body.action==='my_checkins')return {checkins:checked?[{event_id:id,created_at:event.starts_at}]:[]};
  if(body.action==='check_in'){checked=true;return {checked_in:true,event_id:id,created_at:event.starts_at};}if(body.action==='undo_checkin'){checked=false;return {removed:true};}throw Error('Unexpected action');
 });
 const user={uid:'fan'};const ctx={getUser:()=>user,getToken:async()=>'token'};h.w.sfFrogLive.mountPublic(ctx);h.w.sfFrogLive.mountPublic(ctx);await settle();
 let form=h.w.document.querySelector('.sfLiveCheckin');form.elements.displayName.value='Brian';form.elements.consent.checked=true;form.dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await settle();
 assert.match(h.w.document.body.textContent,/You’re checked in/);assert.equal(h.calls.filter(b=>b.action==='check_in').length,1);assert.equal(h.w.document.querySelectorAll('.sfLiveCheckin').length,0);
 [...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='Undo my check-in').click();await settle();assert.equal(h.w.document.querySelectorAll('.sfLiveCheckin').length,1);h.dom.window.close();
});
test('a closed show offers no check-in form',async()=>{
 const h=setup('shows',async body=>body.action==='events'?{events:[{...event,accepting_checkins:false,checkin_enabled:false}]}:{checkins:[]});const user={uid:'fan'};
 h.w.sfFrogLive.mountPublic({getUser:()=>user,getToken:async()=>'token'});await settle();assert.equal(h.w.document.querySelectorAll('.sfLiveCheckin').length,0);assert.match(h.w.document.body.textContent,/Check-in window opens|not opened|has ended/);h.dom.window.close();
});
test('owner creates a private show, can inspect exact totals, and fan names are rendered safely',async()=>{
 let shows=[{...event,checkin_count:125}],saved;
 const h=setup('admin',async body=>{
  if(body.action==='owner_events')return {events:shows};
  if(body.action==='save_event'){saved=body;shows=[...shows,{...event,id:body.id,title:body.event.title,status:'draft',checkin_enabled:false,checkin_count:0}];return {saved:true};}
  if(body.action==='attendance')return {event,total:125,checkins:[{uid:'fan',display_name:'<img src=x onerror=bad()>',created_at:event.starts_at}]};
  throw Error('Unexpected action '+body.action);
 });
 h.w.sfFrogLive.mountOwner({authorized:()=>true,getToken:async()=>'token'});await settle();
 const form=h.w.document.querySelector('#sfLiveEventForm');for(const [key,value] of Object.entries({title:'New draft show',venue:'Venue',location:'Town',startsAt:'2027-08-20T19:00',closesAt:'2027-08-21T03:00'}))form.elements[key].value=value;
 form.dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await settle();assert(saved);assert.equal(saved.event.title,'New draft show');assert(!Object.hasOwn(saved.event,'status'));assert.equal(form.elements.title.value,'');
 [...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='View check-ins').click();await settle();
 assert.match(h.w.document.querySelector('.sfLiveAttendance').textContent,/125 total check-in/);assert.equal(h.w.document.querySelectorAll('img').length,0);assert.match(h.w.document.querySelector('.sfLiveAttendance').textContent,/<img src=x onerror=bad\(\)>/);assert([...h.w.document.querySelectorAll('button')].some(b=>b.textContent==='Next 100'));h.dom.window.close();
});
test('owner controls do not mount for a fan',()=>{
 const h=setup('admin',async()=>{throw Error('No request allowed');});h.w.sfFrogLive.mountOwner({authorized:()=>false,getToken:async()=>'token'});assert.equal(h.w.document.querySelector('#sfLiveOwner'),null);assert.equal(h.calls.length,0);h.dom.window.close();
});
