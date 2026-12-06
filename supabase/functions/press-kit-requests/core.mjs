export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const STATUSES=['new','reviewed','sent','declined','archived'];
export function validateRequest(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Complete the request form.');
 const fields={contactName:80,organization:120,reason:2000};
 if(Object.keys(raw).some(key=>!Object.hasOwn(fields,key)&&key!=='consent'))throw Error('Unexpected request field.');
 const data={};
 for(const [key,max] of Object.entries(fields)){
  if(typeof raw[key]!=='string')throw Error('Invalid '+key+'.');
  data[key]=raw[key].trim();
  if([...data[key]].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data[key]))throw Error('Invalid '+key+'.');
 }
 if(!data.contactName||!data.reason)throw Error('Enter your name and why you would like the press kit.');
 if(raw.consent!==true)throw Error('Please agree to be contacted about your request.');
 return {...data,consent:true};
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
   const identity=await verifyIdentity(req.headers.get('authorization')||'');
   if(!identity)return reply({error:'Sign in to request a press kit.'},401);
   if(Number(req.headers.get('content-length')||0)>12000)return reply({error:'Request too large'},413);
   const reader=req.body?.getReader();if(!reader)return reply({error:'Missing request'},400);
   let length=0;const chunks=[];
   while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>12000){await reader.cancel();return reply({error:'Request too large'},413);}chunks.push(value);}
   const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   let body;try{body=JSON.parse(new TextDecoder().decode(bytes));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{return reply({error:'Invalid request'},400);}
   if(body.action==='submit'){
    if(!UUID.test(body.id||''))return reply({error:'Invalid request reference'},400);
    if(!identity.uid||typeof identity.email!=='string'||identity.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email))return reply({error:'Your signed-in account needs a valid email address.'},400);
    let data;try{data=validateRequest(body.request);}catch(e){return reply({error:e.message},400);}
    const normalized={...data,email:identity.email.toLowerCase()};
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(normalized))))].map(n=>n.toString(16).padStart(2,'0')).join('');
    const result=await db('rpc/submit_press_kit_request','POST',{p_id:body.id,p_uid:identity.uid,p_data:normalized,p_hash:hash});
    if(result.received)return reply({received:true,id:result.id});
    return reply({error:result.error||'Unable to save request',...(result.retryAfter?{retryAfter:result.retryAfter}:{})},result.code==='rate_limited'?429:result.code==='conflict'?409:400);
   }
   if(!['list','status','delete'].includes(body.action))return reply({error:'Unknown action'},400);
   if(!identity.owner)return reply({error:'Owner access required'},403);
   if(body.action==='list')return reply({requests:await db('press_kit_requests?select=id,created_at,updated_at,status,contact_name,email,organization,reason&order=created_at.desc,id.desc&limit=100','GET')});
   if(!UUID.test(body.id||''))return reply({error:'Invalid request reference'},400);
   if(body.action==='status'){
    if(!STATUSES.includes(body.status))return reply({error:'Invalid request status'},400);
    const rows=await db('press_kit_requests?id=eq.'+body.id+'&select=id,status','PATCH',{status:body.status,updated_at:new Date(now()).toISOString()});
    return rows.length?reply({updated:true}):reply({error:'Request not found'},404);
   }
   const rows=await db('press_kit_requests?id=eq.'+body.id+'&select=id','DELETE');
   return rows.length?reply({deleted:true}):reply({error:'Request not found'},404);
  }catch(e){console.error('Press kit request failure',e?.name||'Error');return reply({error:'Press kit requests are temporarily unavailable. Please retry.'},503);}
 };
}
