export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const uidOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const fanFields=['id','title','details','reward_type','event_title','stage_only','opens_at','closes_at','status','effective_status','issued_at','claimed_at','fulfilled_at','cancelled_at'];
const fanView=x=>Object.fromEntries(fanFields.filter(k=>Object.hasOwn(x,k)).map(k=>[k,x[k]]));
function text(x,max,required=false){if(typeof x!=='string'||/[\x00-\x1f\x7f]/.test(x)||[...x.trim()].length>max||required&&!x.trim())throw Error('Complete the required fields within their limits.');return x.trim();}
export function validateDrop(raw,now=Date.now()){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['recipientUid','recipientName','title','details','rewardType','eventId','stageOnly','opensAt','closesAt'].includes(k)))throw Error('Invalid reward details.');
 if(!uidOK(raw.recipientUid))throw Error('Choose a fan.');
 const recipient_name=text(raw.recipientName,80,true),title=text(raw.title,120,true),details=text(raw.details,1000);
 if(!['merch','experience','other'].includes(raw.rewardType))throw Error('Choose a reward type. Admission rewards need connected ticket inventory and are not available yet.');
 const event_id=raw.eventId||null;if(event_id!==null&&!UUID.test(event_id))throw Error('Choose a valid show.');
 if(typeof raw.stageOnly!=='boolean'||raw.stageOnly&&!event_id)throw Error('Choose a show for an in-person stage reward.');
 const opens=Date.parse(raw.opensAt),closes=Date.parse(raw.closesAt);
 if(typeof raw.opensAt!=='string'||typeof raw.closesAt!=='string'||!Number.isFinite(opens)||!Number.isFinite(closes)||closes<=opens||closes<=now||opens<Date.UTC(2020,0)||closes>now+10*366*86400000)throw Error('Choose a future claim deadline after the opening time (up to 10 years).');
 return {recipient_uid:raw.recipientUid,recipient_name,title,details,reward_type:raw.rewardType,event_id,stage_only:raw.stageOnly,opens_at:new Date(opens).toISOString(),closes_at:new Date(closes).toISOString()};
}
export function createHandler({db,verifyIdentity,now=()=>Date.now(),allowedOrigin='https://bdougherty0269.github.io'}){
 const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 return async req=>{
  if(req.headers.has('origin')&&req.headers.get('origin')!==allowedOrigin)return reply({error:'Origin not allowed'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'Method not allowed'},405);
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'JSON required'},415);
  try{
   if(Number(req.headers.get('content-length')||0)>12000)return reply({error:'Request too large'},413);
   const reader=req.body?.getReader();if(!reader)return reply({error:'Missing request'},400);
   let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12000){await reader.cancel();return reply({error:'Request too large'},413);}chunks.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
   let body;try{body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{return reply({error:'Invalid request'},400);}
   const ownerActions=['candidates','owner_drops','save','issue','cancel','fulfill'];
   if(!['mine','join','leave','claim',...ownerActions].includes(body.action))return reply({error:'Unknown action'},400);
   const identity=await verifyIdentity(req.headers.get('authorization')||'');
   if(!identity||!uidOK(identity.uid))return reply({error:'Sign in to use Frog Drop.'},401);
   if(ownerActions.includes(body.action)&&!identity.owner)return reply({error:'Owner access required'},403);
   if(body.action==='join'){
    if(body.consent!==true)return reply({error:'Agree to share your reward-list name with the owner.'},400);
    let name;try{name=text(body.displayName,80,true);}catch(e){return reply({error:e.message},400);}
    await db('frog_drop_fans?on_conflict=uid','POST',{uid:identity.uid,display_name:name},'resolution=merge-duplicates,return=minimal');return reply({joined:true});
   }
   if(body.action==='leave'){await db('frog_drop_fans?uid=eq.'+identity.uid,'DELETE');return reply({removed:true});}
   const page=body.page??0;if(!Number.isInteger(page)||page<0||page>10000)return reply({error:'Invalid page'},400);
   if(body.action==='mine'||body.action==='owner_drops'){
    const filter=body.status||'all';if(!['all','draft','scheduled','pending','claimed','fulfilled','cancelled','expired'].includes(filter))return reply({error:'Invalid reward status'},400);
    const result=await db('rpc/frog_drop_list','POST',{p_uid:identity.uid,p_owner:body.action==='owner_drops',p_status:filter,p_offset:page*100});
    if(body.action==='mine'){
     const profile=await db('frog_drop_fans?select=display_name&uid=eq.'+identity.uid+'&limit=1','GET');
     return reply({...result,drops:result.drops.map(fanView),profile:profile[0]||null});
    }return reply(result);
   }
   if(body.action==='candidates'){
    if(body.eventId&&!UUID.test(body.eventId))return reply({error:'Invalid show'},400);
    return reply(await db('rpc/frog_drop_candidates','POST',{p_event_id:body.eventId||null,p_offset:page*100}));
   }
   if(!UUID.test(body.id||''))return reply({error:'Invalid reward reference'},400);
   let result;
   if(body.action==='save'){
    let data;try{data=validateDrop(body.drop,now());}catch(e){return reply({error:e.message},400);}
    result=await db('rpc/frog_drop_save','POST',{p_id:body.id,p_actor_uid:identity.uid,p_data:data});
   }else{
    if(body.action==='fulfill'&&body.confirmDelivered!==true)return reply({error:'Confirm you personally handed over this reward.'},400);
    result=await db('rpc/frog_drop_transition','POST',{p_action:body.action,p_id:body.id,p_actor_uid:identity.uid,p_confirm_delivered:body.confirmDelivered===true,p_confirm_attendance:body.confirmAttendance===true});
   }
   if(result.error)return reply({error:result.error},result.code==='not_found'?404:409);
   return reply(body.action==='claim'?{ok:true,drop:fanView(result.drop)}:result);
  }catch(e){console.error('Frog Drop failure',e?.name||'Error');return reply({error:'Frog Drop is temporarily unavailable. Please retry.'},503);}
 };
}
