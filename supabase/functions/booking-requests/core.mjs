export const FORMATS = ['Stickyfrog full band','Bare Bones acoustic duo','Open to either'];
export const EVENTS = ['Club or bar','Private party','Festival or community event','Other'];
export const STATUSES = ['new','contacted','archived'];
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validateBooking(raw, today = new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Complete the booking form.');
  const fields = {contactName:80,email:254,phone:40,venue:120,location:200,eventDate:10,startTime:5,performanceType:40,eventType:40,budget:80,details:2000};
  const allowed = new Set([...Object.keys(fields),'consent']);
  if (Object.keys(raw).some(key=>!allowed.has(key))) throw Error('Unexpected booking field.');
  const data = {};
  for (const [key,max] of Object.entries(fields)) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') throw Error('Invalid '+key+'.');
    data[key] = (raw[key] || '').trim();
    if ([...data[key]].length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data[key])) throw Error('Invalid '+key+'.');
  }
  if (!data.contactName || !data.venue || !data.location) throw Error('Enter your name, venue and event location.');
  data.email = data.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw Error('Enter a valid email address.');
  if (!FORMATS.includes(data.performanceType) || !EVENTS.includes(data.eventType)) throw Error('Choose a performance format and event type.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate) || Number.isNaN(Date.parse(data.eventDate+'T12:00:00Z')) || new Date(data.eventDate+'T12:00:00Z').toISOString().slice(0,10)!==data.eventDate || data.eventDate<today || Number(data.eventDate.slice(0,4))>Number(today.slice(0,4))+5) throw Error('Choose a valid upcoming event date.');
  if (data.startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.startTime)) throw Error('Choose a valid start time.');
  if (raw.consent !== true) throw Error('Please agree to be contacted about this request.');
  data.consent = true;
  return data;
}

export function createHandler({db,verifyOwner,sign,verifySignature,now=()=>Date.now(),allowedOrigin='https://bdougherty0269.github.io'}) {
  const headers = {'Content-Type':'application/json','Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
  const reply = (value,status=200,extra={}) => new Response(JSON.stringify(value),{status,headers:{...headers,...extra}});
  const selected = 'id,created_at,updated_at,status,contact_name,email,phone,venue,location,event_date,start_time,performance_type,event_type,budget,details';
  return async req => {
    if (req.headers.has('origin') && req.headers.get('origin')!==allowedOrigin) return reply({error:'Origin not allowed'},403);
    if (req.method==='OPTIONS') return new Response(null,{status:204,headers});
    if (req.method!=='POST') return reply({error:'Method not allowed'},405);
    if (req.headers.get('content-type')?.split(';')[0]!=='application/json') return reply({error:'JSON required'},415);
    let body;
    try {
      if (Number(req.headers.get('content-length')||0)>12000) return reply({error:'Request too large'},413);
      const reader=req.body?.getReader();
      if(!reader)return reply({error:'Missing request'},400);
      let length=0;const chunks=[];
      while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>12000){await reader.cancel();return reply({error:'Request too large'},413);}chunks.push(value);}
      const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
      body=JSON.parse(new TextDecoder().decode(bytes));
      if(!body||typeof body!=='object'||Array.isArray(body))throw Error();
    } catch {return reply({error:'Invalid request'},400);}
    try {
      if (body.action==='challenge') {
        const payload=now()+'.'+crypto.randomUUID();
        return reply({challenge:payload+'.'+await sign('challenge:'+payload)});
      }
      if (body.action==='submit') {
        if (typeof body.website!=='string'||body.website!=='') return reply({error:'Unable to submit this request'},400);
        if (typeof body.challenge!=='string'||!UUID.test(body.id||'')) return reply({error:'Reload the booking form and try again.'},400);
        const parts=body.challenge.split('.');
        if(parts.length!==3||!/^\d{13}$/.test(parts[0])||!UUID.test(parts[1])||!await verifySignature('challenge:'+parts[0]+'.'+parts[1],parts[2]))return reply({error:'Reload the booking form and try again.'},400);
        const age=now()-Number(parts[0]);
        if(age<2000)return reply({error:'Please take a moment to check your details, then send again.'},400);
        if(age>45*60000)return reply({error:'The form expired. Reload it and try again.'},400);
        let data;
        try{data=validateBooking(body.booking,new Date(now()).toLocaleDateString('en-CA',{timeZone:'America/New_York'}));}catch(e){return reply({error:e.message},400);}
        const emailKey='e:'+await sign('email:'+data.email);
        // Platform-supplied IP headers supplement email and global limits; no raw IP is stored.
        const ip=(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',').at(-1)||'').trim();
        const ipKey=ip&&/^[0-9a-f.:]{3,80}$/i.test(ip)?'i:'+await sign('ip:'+ip):'';
        const hash=await sign('booking:'+JSON.stringify(data));
        const result=await db('rpc/submit_booking_request','POST',{p_id:body.id,p_data:data,p_email_key:emailKey,p_ip_key:ipKey,p_hash:hash});
        if(result.received)return reply({received:true,id:result.id});
        if(result.code==='rate_limited')return reply({error:result.error,retryAfter:result.retryAfter},429,{'Retry-After':String(result.retryAfter)});
        return reply({error:result.error||'Unable to save request'},result.code==='conflict'?409:400);
      }
      if(!['list','status','delete'].includes(body.action))return reply({error:'Unknown action'},400);
      const permitted=await verifyOwner(req.headers.get('authorization')||'');
      if(!permitted)return reply({error:'Owner access required'},401);
      if(body.action==='list'){
        const rows=await db('booking_requests?select='+selected+'&order=created_at.desc,id.desc&limit=100','GET');
        return reply({requests:rows});
      }
      if(!UUID.test(body.id||''))return reply({error:'Invalid request reference'},400);
      if(body.action==='status'){
        if(!STATUSES.includes(body.status))return reply({error:'Invalid booking status'},400);
        const rows=await db('booking_requests?id=eq.'+body.id+'&select=id,status','PATCH',{status:body.status,updated_at:new Date(now()).toISOString()});
        return rows.length?reply({updated:true}):reply({error:'Request not found'},404);
      }
      const rows=await db('booking_requests?id=eq.'+body.id+'&select=id','DELETE');
      return rows.length?reply({deleted:true}):reply({error:'Request not found'},404);
    }catch(e){console.error('Booking handler failure',e?.name||'Error');return reply({error:'Booking service is temporarily unavailable. Please retry.'},503);}
  };
}
