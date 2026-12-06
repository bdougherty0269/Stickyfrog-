/* Frog Live: voluntary show check-ins. Names are visible only to Stickyfrog. */
(()=>{
'use strict';
const endpoint='https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/frog-live';
const apiKey='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
let returnRoute=null,fanUid=null,fanName='',editId=null,editDraft={};
const time=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const localInput=value=>{const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const node=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
const button=(text,action)=>{const b=node('button',text);b.type='button';b.onclick=action;return b;};
async function api(body,token){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:apiKey,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Frog Live could not complete this request.');return data;
}
function mountPublic({getUser,getToken}){
 const user=getUser();
 if(fanUid!==(user?.uid||null)){fanUid=user?.uid||null;fanName='';}
 if(returnRoute&&user&&['#login','#register'].includes(location.hash)){const route=returnRoute;returnRoute=null;go(route);return;}
 if(!['#live','#shows'].includes(location.hash)||document.getElementById('sfLivePublic'))return;
 const host=document.getElementById('sfLiveRoot');if(!host)return;
 const root=node('section');root.id='sfLivePublic';host.replaceChildren(root);
 root.append(node('p','Check in when you arrive at a show. Your name and check-in are shared privately with Stickyfrog. Times are shown in your device’s time zone.'));
 if(!user){const controls=node('div',undefined,'sfBookingControls');for(const [label,route] of [['Sign in to check in','login'],['Create free account','register']])controls.append(button(label,()=>{returnRoute=location.hash.slice(1);go(route);}));root.append(controls);}
 const refresh=button('Refresh shows',load),status=node('p'),list=node('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(refresh,status,list);
 let busy=false,events=[],mine=new Map(),notice='';
 const active=()=>root.isConnected&&['#live','#shows'].includes(location.hash)&&getUser()===user;
 const setBusy=value=>{busy=value;for(const b of root.querySelectorAll('button'))b.disabled=value;};
 async function act(body){
  if(busy||!active())return;setBusy(true);status.textContent='Saving check-in…';let ok=false;
  try{const token=await getToken();if(!active())return;const data=await api(body,token);if(!active())return;notice=body.action==='check_in'?'You’re checked in! Enjoy the show.':'Your check-in was removed.';ok=body.action==='check_in'?data.checked_in:data.removed;}
  catch(e){if(active())status.textContent=e.message;}
  finally{setBusy(false);}
  if(ok)await load();
 }
 function draw(){
  list.replaceChildren();if(!active())return;
  status.textContent=notice||(!events.length?'No shows have been announced yet. Check back soon.':events.length+' announced show(s).');
  for(const e of events){
   const card=node('article',undefined,'panel sfLiveCard');card.append(node('h2',e.title));
   for(const text of [e.venue,...(e.location?[e.location]:[]),'Show starts: '+time(e.starts_at)])card.append(node('p',text));
   const own=mine.get(e.id);
   if(own){card.append(node('p','✓ You checked in on '+time(own.created_at)));card.append(button('Undo my check-in',()=>{if(confirm('Remove your check-in for '+e.title+'?'))act({action:'undo_checkin',id:e.id});}));}
   else if(!e.accepting_checkins){
    const when=Date.now()<Date.parse(e.opens_at)?'Check-in window opens: '+time(e.opens_at):Date.now()>=Date.parse(e.closes_at)?'Check-in has ended.':'Stickyfrog has not opened check-in yet.';
    card.append(node('p',when));
   }else if(!user){card.append(node('p','Sign in above to check in at this show.'));}
   else{
    const form=document.createElement('form');form.className='sfLiveCheckin';
    form.innerHTML='<label>Your display name<input class="field" name="displayName" required maxlength="80" autocomplete="nickname"></label><label class="sfBookingConsent"><input type="checkbox" name="consent" required> Share my name and this check-in privately with Stickyfrog.</label><button class="cta" type="submit">I’m here!</button>';
    form.elements.displayName.value=fanName||user.displayName||'';form.elements.displayName.oninput=()=>{fanName=form.elements.displayName.value;};
    form.onsubmit=event=>{event.preventDefault();if(form.reportValidity())act({action:'check_in',id:e.id,displayName:form.elements.displayName.value.trim(),consent:form.elements.consent.checked});};card.append(form);
   }
   card.append(node('small','A self check-in does not reserve admission or automatically award a reward.'));list.append(card);
  }
 }
 async function load(){
  if(busy||!active())return;setBusy(true);status.textContent='Loading shows…';list.replaceChildren();
  try{const token=user?await getToken():null;if(!active())return;const [publicData,personal]=await Promise.all([api({action:'events'}),user?api({action:'my_checkins'},token):Promise.resolve({checkins:[]})]);if(!active())return;events=publicData.events||[];mine=new Map((personal.checkins||[]).map(c=>[c.event_id,c]));draw();}
  catch(e){if(active())status.textContent=e.message;}
  finally{setBusy(false);}
 }
 load();
}
function mountOwner({authorized,getToken}){
 if(location.hash!=='#admin'||!authorized()||document.getElementById('sfLiveOwner'))return;
 const before=document.getElementById('sfMemberForm');if(!before)return;
 const root=node('section',undefined,'panel');root.id='sfLiveOwner';before.before(root);
 root.innerHTML=`<h2>🐸 Frog Live — Shows &amp; Check-ins</h2><p>Announce a show, enable its check-in, then view the private fan list here. One account counts once per show. These are fan-reported check-ins; rewards and fulfillment stay manual.</p><form id="sfLiveEventForm"><fieldset><legend>Create or edit a show</legend><label>Show name<input class="field" name="title" required maxlength="120" placeholder="Stickyfrog at…"></label><label>Venue<input class="field" name="venue" required maxlength="120"></label><label>Town or public event location (optional)<input class="field" name="location" maxlength="160"></label><label>Show starts<input class="field" name="startsAt" type="datetime-local" required></label><label>Check-in closes<input class="field" name="closesAt" type="datetime-local" required></label></fieldset><p>Enter times in your device’s local time zone. Check-in can begin two hours before the start, only after you publish the show and enable check-in. New shows are saved as private drafts.</p><button class="cta" type="submit">Save show</button><button type="button" data-new>New show / clear form</button></form><button type="button" data-refresh>Refresh shows &amp; counts</button><p role="status" aria-live="polite"></p><div class="sfLiveEvents"></div><section class="sfLiveAttendance" aria-label="Private show check-ins"></section>`;
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),list=root.querySelector('.sfLiveEvents'),attendance=root.querySelector('.sfLiveAttendance');
 const fields=['title','venue','location','startsAt','closesAt'];for(const key of fields)form.elements[key].value=editDraft[key]||'';
 let busy=false,events=[],selected=null,page=0,notice='';
 const active=()=>authorized()&&location.hash==='#admin'&&root.isConnected;
 const setBusy=value=>{busy=value;for(const el of root.querySelectorAll('button,fieldset'))el.disabled=value;};
 function capture(){for(const key of fields)editDraft[key]=form.elements[key].value;}
 form.addEventListener('input',capture);form.addEventListener('change',capture);
 form.elements.startsAt.addEventListener('change',()=>{if(!form.elements.closesAt.value&&form.elements.startsAt.value)form.elements.closesAt.value=localInput(new Date(form.elements.startsAt.value).getTime()+8*3600000);capture();});
 function clear(){editId=null;editDraft={};form.reset();}
 root.querySelector('[data-new]').onclick=()=>{if(!busy){clear();status.textContent='New private show draft.';}};
 async function request(body){const token=await getToken();if(!active())throw Error('Administrator session changed.');const data=await api(body,token);if(!active())throw Error('Administrator session changed.');return data;}
 async function mutate(body,message){
  if(!active()||busy)return;setBusy(true);status.textContent='Saving show…';let ok=false;
  try{await request(body);if(!active())return;notice=message;ok=true;if(body.action==='save_event')clear();if(body.action==='delete_event'&&selected===body.id){selected=null;attendance.replaceChildren();}}
  catch(e){if(active())status.textContent=e.message;}
  finally{setBusy(false);}
  if(ok){await load();if(selected)await loadAttendance();}
 }
 form.onsubmit=event=>{event.preventDefault();if(busy||!form.reportValidity())return;capture();editId=editId||crypto.randomUUID();mutate({action:'save_event',id:editId,event:{...editDraft,startsAt:new Date(editDraft.startsAt).toISOString(),closesAt:new Date(editDraft.closesAt).toISOString()}},'Show saved. Publish a draft when its details are ready.');};
 function draw(){
  list.replaceChildren();if(!active())return;status.textContent=notice||(events.length?events.length+' show(s) shown (latest 100).':'No shows yet. Save your first show as a draft above.');
  for(const e of events){
   const card=node('article',undefined,'panel sfLiveCard');card.append(node('h3',e.title));
   for(const text of [e.venue,...(e.location?[e.location]:[]),'Starts: '+time(e.starts_at),'Status: '+e.status,'Check-in: '+(e.checkin_enabled?'enabled for the scheduled window':'closed'),'Window: '+time(e.opens_at)+' – '+time(e.closes_at)])card.append(node('p',text));
   const count=node('p','Check-ins: '+e.checkin_count);count.dataset.eventCount=e.id;card.append(count);
   const controls=node('div',undefined,'sfBookingControls');
   controls.append(button('View check-ins',()=>{selected=e.id;page=0;loadAttendance();}),button('Edit show',()=>{editId=e.id;editDraft={title:e.title,venue:e.venue,location:e.location,startsAt:localInput(e.starts_at),closesAt:localInput(e.closes_at)};for(const key of fields)form.elements[key].value=editDraft[key];form.scrollIntoView({behavior:'smooth',block:'center'});}));
   const actions=e.status==='published'?[['Unpublish','unpublish'],[e.checkin_enabled?'Close check-in':'Enable check-in',e.checkin_enabled?'close':'open']]:[['Publish show','publish']];
   if(e.status!=='cancelled')actions.push(['Cancel show','cancel']);
   for(const [label,action] of actions)controls.append(button(label,()=>{if(action==='cancel'&&!confirm('Cancel '+e.title+'? It will leave the public show list and check-in will close.'))return;mutate({action,id:e.id},label+' saved.');}));
   controls.append(button('Delete show',()=>{if(confirm('Permanently delete '+e.title+' and all '+e.checkin_count+' check-in(s)? This cannot be undone.')){if(editId===e.id)clear();mutate({action:'delete_event',id:e.id},'Show deleted.');}}));
   card.append(controls);list.append(card);
  }
 }
 async function load(){
  if(!active()||busy)return;setBusy(true);status.textContent='Loading your shows and counts…';list.replaceChildren();
  try{const data=await request({action:'owner_events'});events=data.events||[];draw();}
  catch(e){if(active())status.textContent=e.message;}
  finally{setBusy(false);}
 }
 async function loadAttendance(){
  if(!active()||busy||!selected)return;const id=selected;setBusy(true);attendance.replaceChildren(node('p','Loading private check-ins…'));
  try{
   const data=await request({action:'attendance',id,page});if(!active()||selected!==id)return;
   attendance.replaceChildren(node('h3',data.event.title+' — Private Check-ins'),node('p',data.total+' total check-in(s). Names are supplied by fans. Refresh to see new arrivals.'));
   const count=root.querySelector('[data-event-count="'+id+'"]');if(count)count.textContent='Check-ins: '+data.total;
   attendance.append(button('Refresh check-ins',loadAttendance));
   if(!data.checkins.length)attendance.append(node('p',page?'No check-ins on this page.':'No fans have checked in yet.'));
   for(const row of data.checkins){const card=node('article',undefined,'panel');card.append(node('strong',row.display_name),node('p',time(row.created_at)));card.append(button('Remove check-in',()=>{if(confirm('Permanently remove '+row.display_name+' from this show’s check-in list?'))mutate({action:'remove_checkin',id,uid:row.uid},'Check-in removed.');}));attendance.append(card);}
   const nav=node('div',undefined,'sfBookingControls');
   if(page>0)nav.append(button('Previous 100',()=>{page--;loadAttendance();}));
   if((page+1)*100<data.total)nav.append(button('Next 100',()=>{page++;loadAttendance();}));attendance.append(nav);attendance.scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){if(active())attendance.replaceChildren(node('p',e.message));}
  finally{setBusy(false);}
 }
 root.querySelector('[data-refresh]').onclick=async()=>{await load();if(selected)await loadAttendance();};
 load();
}
window.sfFrogLive={mountPublic,mountOwner};
})();
