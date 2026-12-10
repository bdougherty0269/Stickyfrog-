import {withTemporaryHold} from '../temporary-hold.mjs';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@5.10.0';
import {createHandler} from './core.mjs';

const project='stickyfrog-official';
const ownerUid='2V2DxbSincUBocSmgZHndQIHXd82';
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const url=Deno.env.get('SUPABASE_URL')!;
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
if(!url||!secret)throw Error('Missing server configuration');
const hmac=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
const sign=async(text:string)=>[...new Uint8Array(await crypto.subtle.sign('HMAC',hmac,new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const verifySignature=async(text:string,signature:string)=>{
  if(!/^[0-9a-f]{64}$/.test(signature))return false;
  const bytes=Uint8Array.from(signature.match(/../g)!,x=>parseInt(x,16));
  return crypto.subtle.verify('HMAC',hmac,bytes,new TextEncoder().encode(text));
};
async function db(path:string,method:string,body?:unknown){
  const response=await fetch(url+'/rest/v1/'+path,{method,headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Database operation failed');
  return response.json();
}
async function verifyOwner(authorization:string){
  try{
    if(!authorization.startsWith('Bearer '))return false;
    const {payload}=await jwtVerify(authorization.slice(7),jwks,{issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],requiredClaims:['sub','exp','iat']});
    if(payload.sub!==ownerUid)return false;
    const response=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/members/'+ownerUid,{headers:{Authorization:authorization},signal:AbortSignal.timeout(10000)});
    return response.ok&&(await response.json()).fields?.role?.stringValue==='owner';
  }catch{return false;}
}
Deno.serve(withTemporaryHold(createHandler({db,verifyOwner,sign,verifySignature}),verifyOwner));
