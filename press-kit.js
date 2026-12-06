/* Press kit requests only. No kit, download URL, or automatic delivery is published. */
(()=>{
'use strict';
const endpoint='https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/press-kit-requests';
const apiKey='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS';
let draftUid=null,draft={},requestId=null,busy=false,message='',returnToRequest=false;
async function api(body,token){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:apiKey,Authorization:'Bearer '+token},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(data.error||'Unable to complete this request.');error.retryAfter=data.retryAfter;throw error;}
 return data;
}
function mountPublic({getUser,getToken}){
 const user=getUser();
 if(draftUid!==(user?.uid||null)){draftUid=user?.uid||null;draft={};requestId=null;message='';}
 if(returnToRequest&&user&&['#login','#register'].includes(location.hash)){returnToRequest=false;go('press');return;}
 if(location.hash!=='#press'||document.getElementById('sfPressForm'))return;
 const root=document.getElementById('sfPressRoot');if(!root)return;
 root.innerHTML='<p>Our press kit is being prepared. You can request a copy now. Stickyfrog’s owner reviews each request and decides whether and when to send it.</p>';
 if(!user){
  const p=document.createElement('p');p.textContent='Sign in to request a press kit. Booking requests are open to everyone.';root.append(p);
  const button=document.createElement('button');button.className='cta';button.textContent='Sign in to request a press kit';button.onclick=()=>{returnToRequest=true;go('login');};root.append(button);const create=document.createElement('button');create.className='access';create.textContent='Create free account';create.onclick=()=>{returnToRequest=true;go('register');};root.append(create);return;
 }
 root.insertAdjacentHTML('beforeend',`<form id="sfPressForm"><fieldset><legend>Request a press kit</legend><label>Your name<input class="field" name="contactName" required maxlength="80" autocomplete="name"></label><label>Account email<input class="field" name="email" type="email" readonly></label><label>Venue, publication or organization (optional)<input class="field" name="organization" maxlength="120" autocomplete="organization"></label><label>Why would you like the press kit?<textarea class="field" name="reason" required maxlength="2000" rows="5" placeholder="Tell us about your venue, coverage or interest in Stickyfrog."></textarea></label><label class="sfBookingConsent"><input type="checkbox" name="consent" required> I agree to be contacted about this request.</label></fieldset><p>Your request and account email are shared privately with Stickyfrog’s owner. A request does not guarantee a copy or provide download access.</p><button class="cta" type="submit">Send press kit request</button><p role="status" aria-live="polite"></p></form>`);
 const form=root.querySelector('form'),send=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]');
 form.elements.email.value=form.elements.email.defaultValue=user.email||'';
 const names=['contactName','organization','reason'];
 for(const name of names)form.elements[name].value=draft[name]||'';form.elements.consent.checked=draft.consent===true;
 const active=()=>form.isConnected&&getUser()===user&&location.hash==='#press';
 function capture(){if(!active())return;for(const name of names)draft[name]=form.elements[name].value;draft.consent=form.elements.consent.checked;requestId=null;message='';}
 form.addEventListener('input',capture);form.addEventListener('change',capture);
 function paint(){if(!active())return;form.querySelector('fieldset').disabled=busy;send.disabled=busy;send.textContent=busy?'Sending request…':'Send press kit request';status.textContent=message;}
 paint();
 form.onsubmit=async event=>{
  event.preventDefault();if(busy||!active()||!form.reportValidity())return;
  for(const name of names)draft[name]=form.elements[name].value;draft.consent=form.elements.consent.checked;
  requestId=requestId||crypto.randomUUID();const id=requestId,submitted={...draft};
  busy=true;message='Sending your private request…';paint();
  try{
   const token=await getToken();if(getUser()!==user)throw Error('Your sign-in changed. Please try again.');
   const data=await api({action:'submit',id,request:submitted},token);
   if(!data.received)throw Error('Receipt was not confirmed. Please retry.');
   if(getUser()!==user)return;
   draft={};requestId=null;message='Request received! Stickyfrog’s owner will review it. The press kit will be sent only at the owner’s discretion when it is ready. Reference: '+data.id;
   const current=document.getElementById('sfPressForm');if(current)current.reset();
  }catch(error){if(getUser()===user)message=error.retryAfter?'Please wait about '+error.retryAfter+' seconds before requesting again.':error.name==='TimeoutError'||error.name==='TypeError'?'We could not confirm receipt. Please retry; your reference is kept to prevent duplicates.':error.message;}
  finally{busy=false;paint();const current=document.getElementById('sfPressForm');if(current&&current!==form&&getUser()===user){current.querySelector('fieldset').disabled=false;current.querySelector('[type=submit]').disabled=false;current.querySelector('[type=submit]').textContent='Send press kit request';current.querySelector('[role=status]').textContent=message;}}
 };
}
function mountOwner({authorized,getToken}){
 if(location.hash!=='#admin'||!authorized()||document.getElementById('sfPressInbox'))return;
 const before=document.getElementById('sfMemberForm');if(!before)return;
 const root=document.createElement('section');root.id='sfPressInbox';root.className='panel';
 root.innerHTML='<h2>📄 Private Press Kit Requests</h2><p>Owner only. The press kit remains on hold. You choose who receives it and send it yourself when ready. Status changes do not send anything.</p><label>Status<select class="field"><option value="">All requests</option><option value="new">New</option><option value="reviewed">Reviewed</option><option value="sent">Sent manually</option><option value="declined">Declined</option><option value="archived">Archived</option></select></label><button type="button">Refresh press kit requests</button><p role="status" aria-live="polite"></p><div class="sfPressRows"></div>';
 before.before(root);
 const filter=root.querySelector('select'),refresh=root.querySelector('button'),status=root.querySelector('[role=status]'),list=root.querySelector('.sfPressRows');
 let rows=[],busy=false;
 const active=()=>authorized()&&location.hash==='#admin'&&root.isConnected;
 const setBusy=value=>{busy=value;for(const node of root.querySelectorAll('button,select'))node.disabled=value;};
 function draw(){
  list.replaceChildren();if(!active())return;
  const shown=rows.filter(row=>!filter.value||row.status===filter.value);status.textContent=shown.length+' press kit request(s) shown (latest 100).';
  for(const row of shown){
   const card=document.createElement('article');card.className='panel sfBookingCard';const title=document.createElement('h3');title.textContent=row.contact_name;card.append(title);
   for(const text of ['Email: '+row.email,...(row.organization?['Organization: '+row.organization]:[]),'Reason: '+row.reason,'Status: '+(row.status==='sent'?'sent manually':row.status),'Received: '+new Date(row.created_at).toLocaleString(),'Reference: '+row.id]){const p=document.createElement('p');p.textContent=text;card.append(p);}
   const controls=document.createElement('div');controls.className='sfBookingControls';const email=document.createElement('a');email.className='sfBookingEmail';email.textContent='Reply by email';email.href='mailto:'+encodeURIComponent(row.email)+'?subject='+encodeURIComponent('Stickyfrog press kit request');controls.append(email);
   for(const [label,value] of [['Mark reviewed','reviewed'],['Mark sent manually','sent'],['Decline','declined'],['Archive','archived'],['Reopen','new'],['Delete','delete']]){
    if(value===row.status)continue;const button=document.createElement('button');button.type='button';button.textContent=label;
    button.onclick=async()=>{
     if(!active()||busy)return;
     if(value==='delete'&&!confirm('Permanently delete this press kit request and its contact details?'))return;
     if(value==='sent'&&!confirm('Have you already sent the press kit yourself? This only marks the request as sent; it does not send or release anything.'))return;
     setBusy(true);status.textContent='Updating press kit request…';
     try{const token=await getToken();if(!active())return;await api({action:value==='delete'?'delete':'status',id:row.id,...(value==='delete'?{}:{status:value})},token);}
     catch(error){if(active())status.textContent=error.message;return;}
     finally{setBusy(false);}
     await load();
    };controls.append(button);
   }
   card.append(controls);list.append(card);
  }
 }
 async function load(){
  if(!active()||busy)return;setBusy(true);rows=[];list.replaceChildren();status.textContent='Loading private press kit requests…';
  try{const token=await getToken();if(!active())return;const data=await api({action:'list'},token);if(!active())return;rows=data.requests||[];draw();}
  catch(error){if(active())status.textContent=error.message;}
  finally{setBusy(false);}
 }
 refresh.onclick=load;filter.onchange=()=>{if(!busy)draw();};status.textContent='Select Refresh press kit requests to view your inbox.';
}
window.sfPressKit={mountPublic,mountOwner};
})();
