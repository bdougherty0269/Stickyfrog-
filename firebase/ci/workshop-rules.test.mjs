import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,writeBatch,serverTimestamp} from 'firebase/firestore';

// No credential discovery and no non-emulated Firebase target are permitted.
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8181') throw Error('Workshop loopback emulator on port 8181 required');
if(process.env.ACCESS_TOKEN || process.env.GOOGLE_APPLICATION_CREDENTIALS) throw Error('Remove production credentials before emulator tests');
const rules=readFileSync(new URL('../baseline/firestore.rules',import.meta.url),'utf8');
const evidence=JSON.parse(readFileSync(new URL('../../workshop/evidence/firebase-audit.json',import.meta.url)));
assert.equal(createHash('sha256').update(rules).digest('hex'),evidence.rules[0].sha256,'Snapshot must match inspected release');
const ownerId=readFileSync(new URL('../../index.html',import.meta.url),'utf8').match(/const ownerId='([^']+)'/)[1];
assert(rules.includes('"'+ownerId+'"'),'App and rule owner identities must match');

test('verified production rules retain privacy and existing behavior in isolated Firebase',async t=>{
 const env=await initializeTestEnvironment({projectId:'demo-stickyfrog-workshop',firestore:{host:'127.0.0.1',port:8181,rules}});
 t.after(()=>env.cleanup());await env.clearFirestore();
 const claims={email:'fan@example.invalid',email_verified:false};
 const owner=env.authenticatedContext(ownerId).firestore(),fan=env.authenticatedContext('fan',claims).firestore(),other=env.authenticatedContext('other').firestore(),anon=env.unauthenticatedContext().firestore();
 await env.withSecurityRulesDisabled(async ctx=>{
  for(const [id,role,displayName] of [['vip','vip','Test VIP'],['unnamed','vip',''],['fan','free','Test Fan']]) await setDoc(doc(ctx.firestore(),'members',id),{role,displayName});
 });
 await t.test('account directory is private and identities cannot grant themselves roles',async()=>{
  const profile=doc(fan,'fanAccounts','fan');
  await assertSucceeds(setDoc(profile,{email:claims.email,emailVerified:false,displayName:'Test Fan',updatedAt:serverTimestamp()}));
  await assertSucceeds(getDoc(profile));await assertSucceeds(getDoc(doc(owner,'fanAccounts','fan')));
  for(const db of [anon,fan,other]) await assertFails(getDocs(collection(db,'fanAccounts')));
  await assertFails(getDoc(doc(other,'fanAccounts','fan')));
  await assertFails(updateDoc(profile,{role:'vip',updatedAt:serverTimestamp()}));
  await assertFails(setDoc(doc(fan,'members','fan'),{role:'owner'}));
  await assertFails(updateDoc(profile,{email:'forged@example.invalid',updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(profile));
 });
 await t.test('suggestions require atomic paired writes and server-enforced cooldown; inbox stays private',async()=>{
  const payload={uid:'fan',category:'Other',message:'Workshop fixture',createdAt:serverTimestamp(),status:'new'};
  await assertFails(setDoc(doc(collection(fan,'suggestions')),payload));
  const submit=()=>{const ref=doc(collection(fan,'suggestions')),batch=writeBatch(fan);batch.set(ref,{...payload,createdAt:serverTimestamp()});batch.set(doc(fan,'suggestionCooldowns','fan'),{lastSubmittedAt:serverTimestamp(),suggestionId:ref.id});return {id:ref.id,run:()=>batch.commit()};};
  const first=submit();await assertSucceeds(first.run());await assertFails(submit().run());
  for(const db of [anon,fan,other])await assertFails(getDocs(collection(db,'suggestions')));
  await assertSucceeds(getDocs(collection(owner,'suggestions')));
  await assertSucceeds(updateDoc(doc(owner,'suggestions',first.id),{status:'reviewed'}));
  await assertFails(updateDoc(doc(owner,'suggestions',first.id),{message:'rewritten'}));
 });
 await t.test('VIP chat requires the saved membership name and cannot impersonate the owner',async()=>{
  for(const db of [fan,anon])await assertFails(getDocs(collection(db,'frogPit')));
  const vip=env.authenticatedContext('vip').firestore(),unnamed=env.authenticatedContext('unnamed').firestore();
  await assertSucceeds(getDocs(collection(vip,'frogPit')));
  const message={uid:'vip',role:'vip',name:'Test VIP',message:'Fixture only',createdAt:serverTimestamp()};
  await assertSucceeds(setDoc(doc(vip,'frogPit','valid-vip'),message));
  await assertFails(setDoc(doc(vip,'frogPit','forged-owner'),{...message,role:'owner',name:'Stickyfrog'}));
  await assertFails(setDoc(doc(unnamed,'frogPit','missing-name'),{...message,uid:'unnamed',name:''}));
 });
 await t.test('public wall reads and signed-in posts preserve owner-only deletion',async()=>{
  await assertSucceeds(getDocs(collection(anon,'bathroomWall')));
  const data={uid:'fan',message:'Fixture only',createdAt:serverTimestamp()};
  await assertFails(setDoc(doc(anon,'bathroomWall','anon'),data));
  await assertFails(setDoc(doc(fan,'bathroomWall','oversize'),{...data,message:'x'.repeat(501)}));
  await assertSucceeds(setDoc(doc(fan,'bathroomWall','valid'),data));
  await assertFails(deleteDoc(doc(fan,'bathroomWall','valid')));
  await assertSucceeds(deleteDoc(doc(owner,'bathroomWall','valid')));
 });
 await t.test('named analytics require opt-in, bound page increments and private owner listing',async()=>{
  const tracking=doc(fan,'frogWatchFans','fan'),consent=doc(fan,'frogWatchConsent','fan');
  const data={displayName:'Fixture Fan',lastSeen:serverTimestamp(),section:'home',visits:1,pageViews:{home:1}};
  await assertFails(setDoc(tracking,data));
  await assertSucceeds(setDoc(consent,{enabled:true,changedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(tracking,data));
  await assertFails(updateDoc(tracking,{lastSeen:serverTimestamp(),pageViews:{home:1000}}));
  await assertSucceeds(updateDoc(tracking,{lastSeen:serverTimestamp(),pageViews:{home:2}}));
  for(const db of [fan,other,anon])await assertFails(getDocs(collection(db,'frogWatchFans')));
  await assertSucceeds(getDocs(collection(owner,'frogWatchFans')));
  const batch=writeBatch(fan);batch.delete(tracking);batch.set(consent,{enabled:false,changedAt:serverTimestamp()});
  await assertSucceeds(batch.commit());await assertFails(setDoc(tracking,data));
 });
 await t.test('unknown collections are denied even for the application owner',async()=>{
  for(const db of [owner,fan,anon]){
   await assertFails(getDocs(collection(db,'workshopUnknown')));
   await assertFails(setDoc(doc(db,'workshopUnknown','fixture'),{value:true}));
  }
 });
});
