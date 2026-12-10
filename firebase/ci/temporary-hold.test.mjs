import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,getDoc,getDocs,setDoc,serverTimestamp} from 'firebase/firestore';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8181'||process.env.ACCESS_TOKEN||process.env.GOOGLE_APPLICATION_CREDENTIALS)throw Error('Isolated credential-free emulator required');
const rules=readFileSync('firebase/temporary-hold.rules','utf8');
const ownerId='2V2DxbSincUBocSmgZHndQIHXd82';
test('temporary hold preserves owner access and records, denies all fan/public database access',async t=>{
 const env=await initializeTestEnvironment({projectId:'demo-stickyfrog-workshop',firestore:{host:'127.0.0.1',port:8181,rules}});t.after(()=>env.cleanup());
 const owner=env.authenticatedContext(ownerId).firestore(),fan=env.authenticatedContext('hold-fan',{email:'fan@example.invalid'}).firestore(),anon=env.unauthenticatedContext().firestore();
 await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'members',ownerId),{role:'owner'});await setDoc(doc(ctx.firestore(),'members','hold-fan'),{role:'vip',displayName:'Preserved Fan'});await setDoc(doc(ctx.firestore(),'bathroomWall','hold-record'),{uid:'hold-fan',message:'Preserved',createdAt:serverTimestamp()});});
 for(const db of [fan,anon]){
  for(const col of ['members','fanAccounts','bathroomWall','frogPit','suggestions','frogWatchFans'])await assertFails(getDocs(collection(db,col)));
  await assertFails(getDoc(doc(db,'members','hold-fan')));
  await assertFails(setDoc(doc(db,'bathroomWall','new'),{uid:'hold-fan',message:'blocked',createdAt:serverTimestamp()}));
 }
 assert.equal((await assertSucceeds(getDoc(doc(owner,'members',ownerId)))).data().role,'owner');
 assert.equal((await assertSucceeds(getDoc(doc(owner,'members','hold-fan')))).data().displayName,'Preserved Fan');
 assert.equal((await assertSucceeds(getDoc(doc(owner,'bathroomWall','hold-record')))).data().message,'Preserved');
 await assertSucceeds(getDocs(collection(owner,'fanAccounts')));
 await assertFails(getDocs(collection(owner,'workshopUnknown')));
});
