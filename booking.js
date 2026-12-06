/* Stickyfrog booking intake and owner-only management. No private data is cached to disk. */
(()=>{
'use strict';
const endpoint='https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/booking-requests';
const apiKey='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
let draft={},requestId=null,challenge='',challengePromise=null,publicBusy=false,publicMessage='';
async function api(body,token){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:apiKey,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const err=new Error(data.error||'The booking service could not complete this request.');err.retryAfter=data.retryAfter;throw err;}
 return data;
}
function getChallenge(){
 if(!challengePromise)challengePromise=api({action:'challenge'}).then(data=>{challenge=data.challenge;return challenge;}).finally(()=>{challengePromise=null;});
 return challengePromise;
}
function mountPublic(){
 if(location.hash!=='#booking'||document.getElementById('sfBookingForm'))return;
 const root=document.getElementById('sfBookingRoot');if(!root)return;
 root.innerHTML=`<p>Tell us about your event. Choose the full Stickyfrog band, the Bare Bones acoustic duo, or ask about either format.</p><p><a class="sfBookingDownload" href="./Stickyfrog-Press-Kit.pdf" download>Download Press Kit (PDF)</a></p><form id="sfBookingForm"><fieldset><legend>Event details</legend><label>Performance format<select class="field" name="performanceType" required><option value="">Choose a format</option><option>Stickyfrog full band</option><option>Bare Bones acoustic duo</option><option>Open to either</option></select></label><label>Event type<select class="field" name="eventType" required><option value="">Choose an event type</option><option>Club or bar</option><option>Private party</option><option>Festival or community event</option><option>Other</option></select></label><div class="sfBookingPair"><label>Preferred date<input class="field" type="date" name="eventDate" required></label><label>Start time (optional)<input class="field" type="time" name="startTime"></label></div><label>Venue or event name<input class="field" name="venue" required maxlength="120" autocomplete="organization"></label><label>Event location<input class="field" name="location" required maxlength="200" placeholder="Town, state and venue address" autocomplete="street-address"></label><label>Budget (optional)<input class="field" name="budget" maxlength="80" placeholder="Your estimated entertainment budget"></label><label>Anything else we should know? (optional)<textarea class="field" name="details" rows="5" maxlength="2000" placeholder="Set length, flexible dates, indoor or outdoor, sound equipment, or special requests"></textarea></label></fieldset><fieldset><legend>Your contact information</legend><label>Your name<input class="field" name="contactName" required maxlength="80" autocomplete="name"></label><label>Email<input class="field" name="email" type="email" required maxlength="254" autocomplete="email"></label><label>Phone (optional)<input class="field" name="phone" type="tel" maxlength="40" autocomplete="tel"></label><label class="sfBookingConsent"><input type="checkbox" name="consent" required> I agree to be contacted about this booking request.</label></fieldset><div class="sfBookingHoney" aria-hidden="true"><label>Leave this field blank<input name="website" tabindex="-1" autocomplete="off"></label></div><p>Your request and contact details are shared privately with Stickyfrog's owner so they can reply. Sending a request does not reserve a date or confirm a booking.</p><button type="submit" class="cta" disabled>Send booking request</button><p role="status" aria-live="polite"></p></form>`;
 const form=root.querySelector('form'),send=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');
 const date=form.elements.eventDate;date.min=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
 const fieldNames=['performanceType','eventType','eventDate','startTime','venue','location','budget','details','contactName','email','phone'];
 for(const name of fieldNames)form.elements[name].value=draft[name]||'';
 form.elements.consent.checked=draft.consent===true;
 function capture(){for(const name of fieldNames)draft[name]=form.elements[name].value;draft.consent=form.elements.consent.checked;requestId=null;publicMessage='';}
 form.addEventListener('input',capture);form.addEventListener('change',capture);
 function paint(){if(!form.isConnected)return;for(const set of form.querySelectorAll('fieldset'))set.disabled=publicBusy;send.disabled=publicBusy||!challenge;send.textContent=publicBusy?'Sending request…':'Send booking request';status.textContent=publicMessage||(!challenge?'Preparing the booking form…':'');}
 paint();
 if(!challenge)getChallenge().then(paint).catch(()=>{if(!form.isConnected)return;publicMessage='Could not connect. Close and reopen Book the Band to retry. Your draft is kept while this app stays open.';paint();});
 form.onsubmit=async event=>{
  event.preventDefault();if(publicBusy||!form.reportValidity()||!challenge)return;
  for(const name of fieldNames)draft[name]=form.elements[name].value.trim();draft.consent=form.elements.consent.checked;
  const submitted={...draft};requestId=requestId||crypto.randomUUID();const id=requestId;
  publicBusy=true;publicMessage='Sending your private booking request…';paint();
  try{
   const data=await api({action:'submit',id,challenge,website:form.elements.website.value,booking:submitted});
   if(!data.received)throw new Error('Receipt was not confirmed. Please retry.');
   draft={};requestId=null;publicMessage='Booking request received! Stickyfrog will follow up using the contact information you provided. Reference: '+data.id;
   const current=document.getElementById('sfBookingForm');if(current)current.reset();
  }catch(error){
   publicMessage=error.retryAfter?'Please wait about '+error.retryAfter+' seconds before sending another booking request.':error.name==='TimeoutError'||error.name==='TypeError'?'We could not confirm receipt. Please retry; your reference is kept to prevent duplicate requests.':error.message;
   if(/expired|Reload the booking form/.test(error.message)){challenge='';try{await getChallenge();}catch{}}
  }finally{
   publicBusy=false;
   const current=document.getElementById('sfBookingForm');
   if(current&&current!==form){for(const set of current.querySelectorAll('fieldset'))set.disabled=false;current.querySelector('[type=submit]').disabled=!challenge;current.querySelector('[type=submit]').textContent='Send booking request';current.querySelector('[role=status]').textContent=publicMessage;}
   paint();
  }
 };
}
function mountOwner({authorized,getToken}){
 if(location.hash!=='#admin'||!authorized()||document.getElementById('sfBookingInbox'))return;
 const before=document.getElementById('sfMemberForm');if(!before)return;
 const root=document.createElement('section');root.id='sfBookingInbox';root.className='panel';
 root.innerHTML='<h2>📅 Private Booking Inbox</h2><p>Owner only. Requests do not confirm a performance date. No automatic emails are sent.</p><label>Status<select class="field"><option value="">All requests</option><option value="new">New</option><option value="contacted">Contacted</option><option value="archived">Archived</option></select></label><button type="button">Refresh booking requests</button><p role="status" aria-live="polite"></p><div class="sfBookingRows"></div>';
 before.before(root);
 const filter=root.querySelector('select'),refresh=root.querySelector('button'),status=root.querySelector('[role=status]'),list=root.querySelector('.sfBookingRows');
 let rows=[],busy=false;
 const active=()=>authorized()&&location.hash==='#admin'&&root.isConnected;
 const setBusy=value=>{busy=value;for(const node of root.querySelectorAll('button,select'))node.disabled=value;};
 function draw(){
  list.replaceChildren();if(!active())return;
  const shown=rows.filter(row=>!filter.value||row.status===filter.value);
  status.textContent=shown.length+' booking request(s) shown (latest 100).';
  for(const row of shown){
   const card=document.createElement('article');card.className='panel sfBookingCard';
   const title=document.createElement('h3');title.textContent=row.venue;card.append(title);
   const eventDate=new Date(row.event_date+'T12:00:00').toLocaleDateString();
   const lines=[eventDate+(row.start_time?' at '+row.start_time+' (venue local time)':''),row.performance_type+' • '+row.event_type,'Location: '+row.location,'Contact: '+row.contact_name,'Email: '+row.email,...(row.phone?['Phone: '+row.phone]:[]),...(row.budget?['Budget: '+row.budget]:[]),...(row.details?['Details: '+row.details]:[]),'Status: '+row.status,'Received: '+new Date(row.created_at).toLocaleString(),'Reference: '+row.id];
   for(const text of lines){const p=document.createElement('p');p.textContent=text;card.append(p);}
   const controls=document.createElement('div');controls.className='sfBookingControls';
   const email=document.createElement('a');email.textContent='Reply by email';email.href='mailto:'+encodeURIComponent(row.email)+'?subject='+encodeURIComponent('Stickyfrog booking: '+row.venue+' - '+row.event_date);email.className='sfBookingEmail';controls.append(email);
   for(const [label,value] of [['Mark contacted','contacted'],['Archive','archived'],['Reopen','new'],['Delete','delete']]){
    if(value===row.status)continue;
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.onclick=async()=>{
     if(!active()||busy)return;
     if(value==='delete'&&!confirm('Permanently delete this booking request and its contact details?'))return;
     setBusy(true);status.textContent='Updating booking request…';
     try{const token=await getToken();if(!active())return;await api({action:value==='delete'?'delete':'status',id:row.id,...(value==='delete'?{}:{status:value})},token);}
     catch(error){if(active())status.textContent=error.message;return;}
     finally{setBusy(false);}
     await load();
    };
    controls.append(button);
   }
   card.append(controls);list.append(card);
  }
 }
 async function load(){
  if(!active()||busy)return;setBusy(true);rows=[];list.replaceChildren();status.textContent='Loading private booking requests…';
  try{const token=await getToken();if(!active())return;const data=await api({action:'list'},token);if(!active())return;rows=data.requests||[];draw();}
  catch(error){if(active())status.textContent=error.message;}
  finally{setBusy(false);}
 }
 refresh.onclick=load;filter.onchange=()=>{if(!busy)draw();};status.textContent='Select Refresh booking requests to view your inbox.';
}
window.sfBooking={mountPublic,mountOwner};
window.addEventListener('hashchange',mountPublic);mountPublic();
})();
