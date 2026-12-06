const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('./dom/node_modules/jsdom');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','frog-drop.js'),'utf8');
const id='9f38690b-35ef-4f84-8a43-dba933021763';
const reward={id,title:'T-shirt',details:'Ask Brian',recipient_uid:'fan1',recipient_name:'Fan One',reward_type:'merch',event_id:null,event_title:'',stage_only:false,status:'pending',effective_status:'pending',opens_at:'2026-12-01T20:00:00Z',closes_at:'2027-12-01T20:00:00Z'};
async function settle(){for(let i=0;i<35;i++)await new Promise(setImmediate);}
function setup(route,serve){
 const dom=new JSDOM('<main><div id="sfDropRoot">Loading…</div><form id="sfMemberForm"></form></main>',{url:'https://bdougherty0269.github.io/Stickyfrog-/#'+route,runScripts:'outside-only'}),w=dom.window,calls=[];
 w.HTMLElement.prototype.scrollIntoView=()=>{};w.AbortSignal.timeout=AbortSignal.timeout;w.confirm=()=>true;w.go=k=>{w.location.hash=k;};
 w.fetch=async(url,options)=>{const body=JSON.parse(options.body);calls.push(body);return new Response(JSON.stringify(await serve(body)),{status:200});};w.eval(source);return {w,calls,dom};
}
test('signed-out visitors see a sign-in gate without fetching any private data',async()=>{
 const h=setup('drop',async()=>{throw Error('Unexpected request');});h.w.sfFrogDrop.mountPublic({getUser:()=>null});await settle();assert.match(h.w.document.body.textContent,/Sign in to see your rewards/);assert.equal(h.calls.length,0);h.dom.window.close();
});
test('fans see and claim a pending reward; claimed status does not imply handover',async()=>{
 let claimed=false;const h=setup('drop',async b=>{if(b.action==='mine')return {profile:null,total:1,drops:[{...reward,status:claimed?'claimed':'pending',effective_status:claimed?'claimed':'pending'}]};if(b.action==='claim'){claimed=true;return {ok:true};}throw Error('Unexpected action');});
 const user={uid:'fan1'};h.w.sfFrogDrop.mountPublic({getUser:()=>user,getToken:async()=>'fan-token'});await settle();
 [...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='Claim this reward').click();await settle();assert(claimed);assert.match(h.w.document.body.textContent,/Claimed — awaiting handover/);assert(![...h.w.document.querySelectorAll('button')].some(b=>b.textContent==='Mark handed over'));h.dom.window.close();
});
test('expired rewards have no claim control and fan names are rendered as text',async()=>{
 const h=setup('drop',async()=>({profile:null,total:1,drops:[{...reward,title:'<img src=x onerror=bad()>',effective_status:'expired'}]}));const user={uid:'fan1'};h.w.sfFrogDrop.mountPublic({getUser:()=>user,getToken:async()=>'token'});await settle();assert.equal(h.w.document.querySelectorAll('img').length,0);assert(![...h.w.document.querySelectorAll('button')].some(b=>b.textContent==='Claim this reward'));h.dom.window.close();
});
test('owner saves a private draft, then must separately confirm issuing and handover',async()=>{
 let current={...reward,status:'draft',effective_status:'draft'},saved;
 const h=setup('admin',async b=>{if(b.action==='owner_events')return {events:[]};if(b.action==='candidates')return {fans:[{uid:'fan1',display_name:'Fan One'}],total:1};if(b.action==='owner_drops')return {total:1,drops:[current]};if(b.action==='save'){saved=b;return {ok:true};}if(b.action==='issue'){current={...current,status:'pending',effective_status:'pending'};return {ok:true};}if(b.action==='fulfill'){assert.equal(b.confirmDelivered,true);return {ok:true};}throw Error('Unexpected '+b.action);});
 h.w.sfFrogDrop.mountOwner({authorized:()=>true,getToken:async()=>'token'});await settle();const f=h.w.document.querySelector('#sfDropForm');f.elements.recipientUid.value='fan1';f.elements.title.value='T-shirt';f.elements.details.value='Collect from Brian';f.elements.opensAt.value='2027-01-31T12:00';
 assert.equal(f.elements.closesAt.disabled,true);assert.equal(f.elements.duration.disabled,false);
 f.elements.duration.value='10001';f.elements.unit.value='exact';f.elements.closesAt.value='2027-02-28T12:00';f.dispatchEvent(new h.w.Event('change',{bubbles:true}));
 assert.equal(f.elements.duration.disabled,true);assert.equal(f.elements.closesAt.disabled,false);assert.equal(f.checkValidity(),true,'Hidden invalid length must not block an exact deadline');
 f.elements.unit.value='month';f.elements.duration.value='1';f.dispatchEvent(new h.w.Event('change',{bubbles:true}));assert.equal(f.elements.closesAt.disabled,true);assert.equal(f.elements.duration.disabled,false);
 f.dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await settle();
 assert(saved);assert.equal(saved.drop.recipientUid,'fan1');assert.equal(saved.drop.recipientName,'Fan One');assert.equal(new Date(saved.drop.closesAt).getUTCMonth(),1);assert.equal(new Date(saved.drop.closesAt).getUTCDate(),28);assert(!h.calls.some(c=>c.action==='issue'));
 assert.equal(f.elements.recipientUid.value,'');assert(h.calls.filter(c=>c.action==='candidates').length>=2,'Saving refreshes fan choices for the next draft');
 h.w.confirm=()=>false;[...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='Issue drop').click();await settle();assert(!h.calls.some(c=>c.action==='issue'));
 h.w.confirm=()=>true;[...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='Issue drop').click();await settle();assert(h.calls.some(c=>c.action==='issue'));[...h.w.document.querySelectorAll('button')].find(b=>b.textContent==='Mark handed over').click();await settle();assert(h.calls.some(c=>c.action==='fulfill'));h.dom.window.close();
});
test('owner panel never mounts for a fan',()=>{const h=setup('admin',async()=>{throw Error('Unexpected');});h.w.sfFrogDrop.mountOwner({authorized:()=>false});assert.equal(h.w.document.getElementById('sfDropOwner'),null);assert.equal(h.calls.length,0);h.dom.window.close();});
