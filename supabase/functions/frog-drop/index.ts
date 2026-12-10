import {withTemporaryHold} from '../temporary-hold.mjs';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@5.10.0';
import {createHandler} from './core.mjs';
const project='stickyfrog-official',ownerUid='2V2DxbSincUBocSmgZHndQIHXd82';
const jwks=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const url=Deno.env.get('SUPABASE_URL')!,secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
if(!url||!secret)throw Error('Missing server configuration');
async function db(path:string,method:string,body?:unknown,prefer='return=representation'){
 const response=await fetch(url+'/rest/v1/'+path,{method,headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Database operation failed');
 const text=await response.text();return text?JSON.parse(text):null;
}
async function verifyIdentity(authorization:string){
 try{
  if(!authorization.startsWith('Bearer '))return null;
  const {payload}=await jwtVerify(authorization.slice(7),jwks,{issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],requiredClaims:['sub','exp','iat']});
  const provider=(payload.firebase as {sign_in_provider?:string}|undefined)?.sign_in_provider;
  if(!payload.sub||payload.sub.length>128||!provider||provider==='anonymous')return null;
  let owner=false;
  if(payload.sub===ownerUid){
   const response=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/members/'+ownerUid,{headers:{Authorization:authorization},signal:AbortSignal.timeout(10000)});
   owner=response.ok&&(await response.json()).fields?.role?.stringValue==='owner';
  }
  return {uid:payload.sub,owner};
 }catch{return null;}
}
// Firebase tokens are verified here; Supabase's JWT gateway is not used.
Deno.serve(withTemporaryHold(createHandler({db,verifyIdentity}),async (token:string)=>(await verifyIdentity(token))?.owner===true));
