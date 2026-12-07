/* Frog Drop: owner-selected rewards and private fan claims. */
(()=>{
'use strict';
const endpoint='https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/frog-drop';
const liveEndpoint=endpoint.replace(/frog-drop$/,'frog-live');
const key='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,action)=>{const b=node('button',text);b.type='button';b.onclick=action;return b;};
const time=x=>new Date(x).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const local=x=>{const d=new Date(x);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const labels={draft:'Private draft',scheduled:'Scheduled',pending:'Waiting to be claimed',claimed:'Claimed — awaiting handover',fulfilled:'Handed over',cancelled:'Cancelled',expired:'Claim deadline passed'};
let returnToDrop=false,editId=null,savedDraft={};
async function api(body,token,url=endpoint){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+token},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Frog Drop could not complete this request.');return d;
}
function showDrop(d,owner=false){
 const card=node('article',undefined,'panel sfLiveCard');card.append(node(owner?'h3':'h2',d.title));
 if(owner)card.append(node('p','For: '+d.recipient_name+' · account …'+d.recipient_uid.slice(-6)));
 card.append(node('p',labels[d.effective_status||d.status]||d.status));
 if(d.details)card.append(node('p',d.details));
 if(d.event_title)card.append(node('p','Show: '+d.event_title));
 card.append(node('p','Claim opens: '+time(d.opens_at)),node('p','Claim deadline: '+time(d.closes_at)));
 if(d.stage_only)card.append(node('p','In-person stage reward: stay checked in at this show. Stickyfrog confirms attendance and hands over your reward.'));
 if(d.claimed_at)card.append(node('p','Claimed: '+time(d.claimed_at)));
 if(d.fulfilled_at)card.append(node('p','Handed over: '+time(d.fulfilled_at)));
 return card;
}
function mountPublic({getUser,getToken}){
 const user=getUser();
 if(returnToDrop&&user&&['#login','#register'].includes(location.hash)){returnToDrop=false;go('drop');return;}
 if(location.hash!=='#drop'||document.getElementById('sfDropPublic'))return;
 const host=document.getElementById('sfDropRoot');if(!host)return;
 const root=node('section');root.id='sfDropPublic';host.replaceChildren(root);
 root.append(node('p','Your private Stickyfrog rewards. Stickyfrog chooses each drop and personally arranges the handover. Claiming a reward lets Stickyfrog know you want it.'));
 if(!user){root.append(node('p','Sign in to see your rewards or optionally join the reward list.'));for(const [text,route] of [['Sign in','login'],['Create free account','register']])root.append(button(text,()=>{returnToDrop=true;go(route);}));return;}
 const form=node('form');form.innerHTML='<label>Your reward-list name<input class="field" name="displayName" required maxlength="80" autocomplete="nickname"></label><label class="sfBookingConsent"><input type="checkbox" name="consent" required> Share this name privately with Stickyfrog so I can be considered for a drop.</label><button type="submit">Join / update reward list</button>';
 root.append(node('h2','Optional reward list'),node('p','Joining does not guarantee a reward. You can receive a drop through a show check-in or your existing membership without joining this list.'),form);
 const leave=button('Leave reward list',()=>{if(confirm('Remove your name from the reward sign-up list? Earlier show check-ins and reward records are kept.'))act({action:'leave'},'You left the reward sign-up list.');});leave.hidden=true;
 const refresh=button('Refresh my rewards',load),status=node('p'),list=node('div'),nav=node('div',undefined,'sfBookingControls');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(leave,node('h2','My rewards'),refresh,status,list,nav);
 let busy=false,page=0,notice='';
 const active=()=>root.isConnected&&location.hash==='#drop'&&getUser()===user;
 const setBusy=v=>{busy=v;for(const el of root.querySelectorAll('button,input'))el.disabled=v;};
 async function request(body){const token=await getToken();if(!active())throw Error('Your sign-in changed.');const d=await api(body,token);if(!active())throw Error('Your sign-in changed.');return d;}
 async function act(body,message){
  if(busy||!active())return;setBusy(true);status.textContent='Saving…';let ok=false;
  try{await request(body);notice=message;ok=true;}catch(e){if(active())status.textContent=e.message;}finally{setBusy(false);}if(ok)await load();
 }
 form.onsubmit=e=>{e.preventDefault();if(form.reportValidity())act({action:'join',displayName:form.elements.displayName.value.trim(),consent:form.elements.consent.checked},'Your reward-list name was saved.');};
 async function load(){
  if(busy||!active())return;setBusy(true);list.replaceChildren();nav.replaceChildren();status.textContent='Loading your private rewards…';
  try{
   const d=await request({action:'mine',page});if(!active())return;leave.hidden=!d.profile;
   if(d.profile){form.elements.displayName.value=d.profile.display_name;form.elements.consent.checked=true;}
   else{form.reset();form.elements.displayName.value=user.displayName||'';}
   status.textContent=notice||(d.total?d.total+' reward(s).':'No drops for you yet. Check back after Stickyfrog issues a reward.');notice='';
   for(const drop of d.drops){const card=showDrop(drop);if(drop.effective_status==='pending')card.append(button('Claim this reward',()=>act({action:'claim',id:drop.id},'Reward claimed! Stickyfrog will arrange the handover.')));list.append(card);}
   if(page>0)nav.append(button('Previous 100',()=>{page--;load();}));if((page+1)*100<d.total)nav.append(button('Next 100',()=>{page++;load();}));
  }catch(e){if(active())status.textContent=e.message;}finally{setBusy(false);}
 }
 load();
}
function mountOwner({authorized,getToken,getMembers=async()=>[]}){
 if(location.hash!=='#admin'||!authorized()||document.getElementById('sfDropOwner'))return;
 const before=document.getElementById('sfMemberForm');if(!before)return;
 const root=node('section',undefined,'panel');root.id='sfDropOwner';before.before(root);
 root.innerHTML=`<h2>🎁 Frog Drop — Manual Rewards</h2><p>Choose a fan, save a private draft, then issue it when ready. Only the recipient sees an issued drop. Rewards are handed over by you. Admission rewards will be available after ticket inventory is connected.</p><form id="sfDropForm"><fieldset><legend>Create or edit a private reward draft</legend><label>Choose fans from<select class="field" name="eventId"><option value="">Reward list, memberships &amp; previous check-ins</option></select></label><button type="button" data-fans>Refresh fan choices</button><p data-fan-status role="status"></p><div class="sfBookingControls" data-fan-pages></div><label>Recipient<select class="field" name="recipientUid" required><option value="">Choose a fan</option></select></label><label>Reward name<input class="field" name="title" required maxlength="120" placeholder="Stickyfrog T-shirt"></label><label>Reward type<select class="field" name="rewardType"><option value="merch">Merchandise</option><option value="experience">Band experience / recognition</option><option value="other">Other (no admission)</option></select></label><label>Details and handover instructions<textarea class="field" name="details" maxlength="1000" rows="3"></textarea></label><label class="sfBookingConsent"><input type="checkbox" name="stageOnly"> In-person stage reward — require a show check-in and my attendance confirmation.</label><label>Claim window starts<input class="field" name="opensAt" type="datetime-local" required></label><label>Claim window length<select class="field" name="unit"><option value="minute">Minutes</option><option value="hour" selected>Hours</option><option value="day">Days</option><option value="month">Months</option><option value="exact">Exact deadline</option></select></label><label data-duration>Length<input class="field" name="duration" type="number" min="1" max="10000" value="24" required></label><label data-exact hidden>Claim deadline<input class="field" name="closesAt" type="datetime-local"></label><p data-preview></p></fieldset><button class="cta" type="submit">Save private draft</button><button type="button" data-clear>New drop / clear form</button></form><h3>Reward tracker</h3><label>Status<select class="field" data-filter><option value="all">All rewards</option><option value="draft">Private drafts</option><option value="scheduled">Scheduled</option><option value="pending">Waiting to be claimed</option><option value="claimed">Claimed</option><option value="fulfilled">Handed over</option><option value="expired">Claim deadline passed</option><option value="cancelled">Cancelled</option></select></label><button type="button" data-refresh>Refresh rewards</button><p role="status" data-status aria-live="polite"></p><div data-list></div><div class="sfBookingControls" data-pages></div>`;
 const form=root.querySelector('form'),status=root.querySelector('[data-status]'),list=root.querySelector('[data-list]'),nav=root.querySelector('[data-pages]'),filter=root.querySelector('[data-filter]'),fanStatus=root.querySelector('[data-fan-status]'),fanNav=root.querySelector('[data-fan-pages]');
 const saveStatus=node('p');saveStatus.id='sfDropDraftStatus';saveStatus.setAttribute('data-save-status','');saveStatus.setAttribute('role','status');saveStatus.setAttribute('aria-live','polite');form.querySelector('[type=submit]').before(saveStatus);
 function draftFeedback(message){saveStatus.textContent=message;status.textContent=message;}
 form.addEventListener('invalid',()=>{const invalid=[...form.elements].find(el=>el.willValidate&&!el.validity.valid);if(!invalid)return;const label={recipientUid:'Recipient',title:'Reward name',opensAt:'Claim window starts',duration:'Length',closesAt:'Claim deadline'}[invalid.name]||'the highlighted field';invalid.setAttribute('aria-describedby',saveStatus.id);draftFeedback('Check '+label+'. '+invalid.validationMessage);},true);
 const fields=['eventId','recipientUid','title','rewardType','details','opensAt','unit','duration','closesAt'];
 let busy=false,page=0,fanPage=0,fans=[],selectedFan=null,notice='';
 const active=()=>root.isConnected&&authorized()&&location.hash==='#admin';
 const setBusy=v=>{busy=v;for(const el of root.querySelectorAll('button,fieldset,select'))el.disabled=v;};
 async function request(body,url){const token=await getToken();if(!active())throw Error('Administrator session changed.');const d=await api(body,token,url);if(!active())throw Error('Administrator session changed.');return d;}
 function capture(){for(const key of fields)savedDraft[key]=form.elements[key].value;savedDraft.stageOnly=form.elements.stageOnly.checked;const f=fans.find(x=>x.uid===form.elements.recipientUid.value);if(f){selectedFan=f;savedDraft.recipientName=f.display_name;}}
 function deadline(){
  const start=new Date(form.elements.opensAt.value),n=Number(form.elements.duration.value),unit=form.elements.unit.value;if(unit==='exact')return new Date(form.elements.closesAt.value);
  if(!Number.isInteger(n)||n<1||n>10000)return new Date(NaN);
  if(unit==='month'){const day=start.getDate();start.setDate(1);start.setMonth(start.getMonth()+n);const last=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();start.setDate(Math.min(day,last));return start;}
  return new Date(start.getTime()+n*({minute:60000,hour:3600000,day:86400000}[unit]||NaN));
 }
 function preview(){const exact=form.elements.unit.value==='exact';root.querySelector('[data-exact]').hidden=!exact;root.querySelector('[data-duration]').hidden=exact;form.elements.closesAt.required=exact;form.elements.closesAt.disabled=!exact;form.elements.duration.required=!exact;form.elements.duration.disabled=exact;const d=deadline();root.querySelector('[data-preview]').textContent=Number.isFinite(d.getTime())?'Claim deadline: '+time(d)+' (your device’s local time)':'';}
 function restore(){for(const key of fields)if(savedDraft[key]!==undefined)form.elements[key].value=savedDraft[key];form.elements.stageOnly.checked=!!savedDraft.stageOnly;if(!form.elements.opensAt.value)form.elements.opensAt.value=local(Date.now());preview();}
 function clear(){editId=null;savedDraft={};selectedFan=null;form.reset();form.elements.opensAt.value=local(Date.now());saveStatus.textContent='';preview();}
 form.addEventListener('input',()=>{capture();preview();});form.addEventListener('change',()=>{capture();preview();});
 async function loadFans(){
  if(!active()||busy)return;setBusy(true);fanStatus.textContent='Loading private fan choices…';fanNav.replaceChildren();
  try{
   const eventId=form.elements.eventId.value;const [d,members]=await Promise.all([request({action:'candidates',eventId,page:fanPage}),!eventId&&fanPage===0?getMembers():Promise.resolve([])]);if(!active())return;
   const merged=new Map(d.fans.map(f=>[f.uid,f]));for(const m of members)if(!merged.has(m.uid))merged.set(m.uid,m);fans=[...merged.values()].sort((a,b)=>a.display_name.localeCompare(b.display_name));
   const select=form.elements.recipientUid;const prior=eventId===savedDraft.eventId?savedDraft.recipientUid:'';select.replaceChildren(new Option('Choose a fan',''));
   for(const f of fans)select.append(new Option(f.display_name+' · account …'+f.uid.slice(-6),f.uid));
   if(prior&&!fans.some(f=>f.uid===prior)&&editId){select.append(new Option(savedDraft.recipientName+' · saved recipient',prior));}
   select.value=prior||'';fanStatus.textContent=fans.length?fans.length+' fan choices on this page.':'No fans here yet. Fans can join the reward list or check in at a show.';
   if(fanPage>0)fanNav.append(button('Previous fan page',()=>{fanPage--;loadFans();}));if((fanPage+1)*100<d.total)fanNav.append(button('Next fan page',()=>{fanPage++;loadFans();}));
  }catch(e){if(active())fanStatus.textContent=e.message;}finally{setBusy(false);}
 }
 form.elements.eventId.onchange=()=>{savedDraft.eventId=form.elements.eventId.value;savedDraft.recipientUid='';savedDraft.recipientName='';selectedFan=null;fanPage=0;loadFans();};
 root.querySelector('[data-fans]').onclick=loadFans;
 root.querySelector('[data-clear]').onclick=()=>{if(!busy){clear();fanPage=0;loadFans();status.textContent='New private reward draft.';}};
 async function mutate(body,message){
  if(busy||!active())return;const saving=body.action==='save';setBusy(true);if(saving)draftFeedback('Saving private draft…');else status.textContent='Saving reward…';let ok=false;
  try{await request(body);notice=message;ok=true;if(saving){clear();filter.value='draft';page=0;draftFeedback(message);}}
  catch(e){if(active()){if(saving)draftFeedback(e.message);else status.textContent=e.message;}}
  finally{setBusy(false);}if(ok){if(saving)await loadFans();await load();}
 }
 form.onsubmit=e=>{
  e.preventDefault();if(busy||!active())return;
  try{
   if(!form.reportValidity())return;capture();const end=deadline();if(!Number.isFinite(end.getTime())){draftFeedback('Choose a valid claim deadline.');return;}
   editId=editId||crypto.randomUUID();mutate({action:'save',id:editId,drop:{recipientUid:form.elements.recipientUid.value,recipientName:savedDraft.recipientName||selectedFan?.display_name||'',title:form.elements.title.value.trim(),details:form.elements.details.value.trim(),rewardType:form.elements.rewardType.value,eventId:form.elements.eventId.value||null,stageOnly:form.elements.stageOnly.checked,opensAt:new Date(form.elements.opensAt.value).toISOString(),closesAt:end.toISOString()}},'Private draft saved. Find it in Reward tracker and select Issue drop to send it.');
  }catch(error){const code=/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(error?.name)?error.name:'Error';draftFeedback('Could not start saving ('+code+'). Refresh the app and try again.');}
 };
 async function load(){
  if(busy||!active())return;setBusy(true);list.replaceChildren();nav.replaceChildren();status.textContent='Loading your reward tracker…';
  try{
   const d=await request({action:'owner_drops',page,status:filter.value});if(!active())return;status.textContent=notice||d.total+' reward(s) match this filter.';notice='';
   for(const drop of d.drops){const card=showDrop(drop,true),controls=node('div',undefined,'sfBookingControls');
    if(drop.status==='draft'){
     controls.append(button('Edit draft',async()=>{if(busy)return;editId=drop.id;savedDraft={eventId:drop.event_id||'',recipientUid:drop.recipient_uid,recipientName:drop.recipient_name,title:drop.title,details:drop.details,rewardType:drop.reward_type,stageOnly:drop.stage_only,opensAt:local(drop.opens_at),unit:'exact',closesAt:local(drop.closes_at)};restore();fanPage=0;await loadFans();form.scrollIntoView({behavior:'smooth',block:'center'});}));
     controls.append(button('Issue drop',()=>{if(confirm('Issue “'+drop.title+'” to '+drop.recipient_name+' (account …'+drop.recipient_uid.slice(-6)+')? Claim window: '+time(drop.opens_at)+' to '+time(drop.closes_at)+'. This makes the reward visible to this fan.'))mutate({action:'issue',id:drop.id},'Drop issued to the selected fan.');}));
    }
    if(['claimed','pending'].includes(drop.effective_status))controls.append(button('Mark handed over',()=>{if(!confirm('Have you personally handed “'+drop.title+'” to '+drop.recipient_name+'?'+(drop.stage_only?' Confirm that this fan is physically present at the show.':'')))return;mutate({action:'fulfill',id:drop.id,confirmDelivered:true,confirmAttendance:drop.stage_only},'Reward marked handed over.');}));
    if(!['fulfilled','cancelled'].includes(drop.status))controls.append(button('Cancel drop',()=>{if(confirm('Cancel “'+drop.title+'” for '+drop.recipient_name+'? The history will be kept.'))mutate({action:'cancel',id:drop.id},'Drop cancelled.');}));
    card.append(controls);list.append(card);
   }
   if(page>0)nav.append(button('Previous 100 rewards',()=>{page--;load();}));if((page+1)*100<d.total)nav.append(button('Next 100 rewards',()=>{page++;load();}));
  }catch(e){if(active())status.textContent=e.message;}finally{setBusy(false);}
 }
 filter.onchange=()=>{page=0;load();};root.querySelector('[data-refresh]').onclick=load;
 async function start(){
  restore();setBusy(true);try{const d=await request({action:'owner_events'},liveEndpoint);if(!active())return;for(const e of d.events.filter(x=>x.status!=='cancelled'))form.elements.eventId.append(new Option(e.title+' — '+time(e.starts_at),e.id));restore();}catch(e){if(active())fanStatus.textContent='Show choices unavailable: '+e.message;}finally{setBusy(false);}
  if(active()){await loadFans();await load();}
 }
 start();
}
window.sfFrogDrop={mountPublic,mountOwner};
})();
