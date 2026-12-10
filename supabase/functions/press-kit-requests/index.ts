import {withTemporaryHold} from '../temporary-hold.mjs';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@5.10.0';
import {createHandler} from './core.mjs';

const project='stickyfrog-official';
const ownerUid='2V2DxbSincUBocSmgZHndQIHXd82';
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const url=Deno.env.get('SUPABASE_URL')!;
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
if(!url||!secret)throw Error('Missing server configuration');
async function db(path:string,method:string,body?:unknown){
 const response=await fetch(url+'/rest/v1/'+path,{method,headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',Prefer:'return=representation'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Database operation failed');
 return response.json();
}
async function verifyIdentity(authorization:string){
 try{
  if(!authorization.startsWith('Bearer '))return null;
  const {payload}=await jwtVerify(authorization.slice(7),jwks,{issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],requiredClaims:['sub','exp','iat']});
  const firebase=payload.firebase as {sign_in_provider?:string}|undefined;
  if(!payload.sub||payload.sub.length>128||firebase?.sign_in_provider==='anonymous')return null;
  let owner=false;
  if(payload.sub===ownerUid){
   const response=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/members/'+ownerUid,{headers:{Authorization:authorization},signal:AbortSignal.timeout(10000)});
   owner=response.ok&&(await response.json()).fields?.role?.stringValue==='owner';
  }
  return {uid:payload.sub,email:payload.email,owner};
 }catch{return null;}
}
// Firebase JWTs are verified above; the Supabase JWT gateway is intentionally unused.
Deno.serve(withTemporaryHold(createHandler({db,verifyIdentity}),async (token:string)=>(await verifyIdentity(token))?.owner===true));
