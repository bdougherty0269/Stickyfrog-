export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const uidOK=value=>typeof value==='string'&&value.length>0&&value.length<=128&&!/[\x00-\x1f\x7f]/.test(value);
function text(value,max,required=false){
 if(typeof value!=='string'||/[\x00-\x1f\x7f]/.test(value)||[...value.trim()].length>max||required&&!value.trim())throw Error('Please complete the required fields within their limits.');
 return value.trim();
}
export function validateEvent(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['title','venue','location','startsAt','closesAt'].includes(k)))throw Error('Invalid show details.');
 const title=text(raw.title,120,true),venue=text(raw.venue,120,true),location=text(raw.location,160);
 const startsAt=Date.parse(raw.startsAt),closesAt=Date.parse(raw.closesAt);
 if(typeof raw.startsAt!=='string'||typeof raw.closesAt!=='string'||!Number.isFinite(startsAt)||!Number.isFinite(closesAt)||startsAt<Date.UTC(2020,0)||closesAt<=startsAt||closesAt-startsAt>48*3600000)throw Error('Choose a start and a check-in closing time within 48 hours of the start.');
 return {title,venue,location,starts_at:new Date(startsAt).toISOString(),opens_at:new Date(startsAt-2*3600000).toISOString(),closes_at:new Date(closesAt).toISOString()};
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
   let length=0;const chunks=[];
   while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>12000){await reader.cancel();return reply({error:'Request too large'},413);}chunks.push(value);}
   const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
   let body;try{body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{return reply({error:'Invalid request'},400);}
   const ownerActions=['owner_events','save_event','publish','unpublish','open','close','cancel','delete_event','attendance','remove_checkin'];
   if(!['events','my_checkins','check_in','undo_checkin',...ownerActions].includes(body.action))return reply({error:'Unknown action'},400);
   let identity=null;
   if(body.action!=='events'){
    identity=await verifyIdentity(req.headers.get('authorization')||'');
    if(!identity||!uidOK(identity.uid))return reply({error:'Sign in to use Frog Live.'},401);
    if(ownerActions.includes(body.action)&&!identity.owner)return reply({error:'Owner access required'},403);
   }
   if(body.action==='events'){
    const events=await db('frog_live_events?select=id,title,venue,location,starts_at,opens_at,closes_at,checkin_enabled&status=eq.published&closes_at=gte.'+encodeURIComponent(new Date(now()-86400000).toISOString())+'&order=starts_at.asc,id.asc&limit=100','GET');
    return reply({events:events.map(e=>({...e,accepting_checkins:e.checkin_enabled&&now()>=Date.parse(e.opens_at)&&now()<Date.parse(e.closes_at)}))});
   }
   if(body.action==='my_checkins')return reply({checkins:await db('frog_live_checkins?select=event_id,created_at&uid=eq.'+encodeURIComponent(identity.uid)+'&order=created_at.desc&limit=500','GET')});
   if(body.action==='owner_events')return reply({events:await db('rpc/frog_live_owner_events','POST',{})});
   if(!UUID.test(body.id||''))return reply({error:'Invalid show reference'},400);
   if(body.action==='check_in'){
    if(body.consent!==true)return reply({error:'Please agree to share your check-in with Stickyfrog’s owner.'},400);
    let name;try{name=text(body.displayName,80,true);}catch(e){return reply({error:e.message},400);}
    const result=await db('rpc/frog_live_check_in','POST',{p_event_id:body.id,p_uid:identity.uid,p_name:name,p_consent:true});
    return result.checked_in?reply(result):reply({error:result.error||'Check-in is unavailable'},result.code==='not_found'?404:409);
   }
   if(body.action==='undo_checkin'||body.action==='remove_checkin'){
    const uid=body.action==='undo_checkin'?identity.uid:body.uid;
    if(!uidOK(uid))return reply({error:'Invalid fan reference'},400);
    await db('frog_live_checkins?event_id=eq.'+body.id+'&uid=eq.'+encodeURIComponent(uid)+'&select=event_id','DELETE');
    return reply({removed:true});
   }
   if(body.action==='attendance'){
    const page=body.page??0;if(!Number.isInteger(page)||page<0||page>10000)return reply({error:'Invalid attendance page'},400);
    const result=await db('rpc/frog_live_attendance','POST',{p_event_id:body.id,p_offset:page*100});
    return result?reply(result):reply({error:'Show not found'},404);
   }
   let data={};
   if(body.action==='save_event'){try{data=validateEvent(body.event);}catch(e){return reply({error:e.message},400);}}
   const action=body.action==='save_event'?'save':body.action==='delete_event'?'delete':body.action;
   const result=await db('rpc/frog_live_manage_event','POST',{p_action:action,p_id:body.id,p_data:data});
   return result.error?reply({error:result.error},result.code==='not_found'?404:400):reply(result);
  }catch(e){console.error('Frog Live failure',e?.name||'Error');return reply({error:'Frog Live is temporarily unavailable. Please retry.'},503);}
 };
}
