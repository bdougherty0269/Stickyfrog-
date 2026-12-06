import {readFileSync,writeFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,collection,writeBatch,setDoc,getDoc,getDocs,updateDoc,deleteDoc,serverTimestamp,Timestamp} from 'firebase/firestore';
import assert from 'node:assert/strict';
const projectId='demo-stickyfrog-ci';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('Emulator required');
const env=await initializeTestEnvironment({projectId,firestore:{rules:readFileSync('generated.rules','utf8')}});
const fan=env.authenticatedContext('fan').firestore(), owner=env.authenticatedContext('test-owner').firestore(), anon=env.unauthenticatedContext().firestore();
function submit(db,uid,overrides={},double=false){
 const ref=doc(collection(db,'suggestions')), batch=writeBatch(db);
 const data={uid,category:'Other',message:'test',createdAt:serverTimestamp(),status:'new',...overrides};
 batch.set(ref,data); batch.set(doc(db,'suggestionCooldowns',uid),{lastSubmittedAt:serverTimestamp(),suggestionId:ref.id});
 if(double) batch.set(doc(collection(db,'suggestions')),data);
 return {ref,run:()=>batch.commit()};
}
try {
 await env.clearFirestore();
 await assertFails(submit(anon,'fan').run());
 for(const bad of [{uid:'other'},{status:'saved'},{category:'invalid'},{message:'x'.repeat(1001)},{createdAt:Timestamp.fromMillis(0)},{extra:true}]) await assertFails(submit(fan,'fan',bad).run());
 await assertFails(submit(fan,'fan',{},true).run());
 await assertFails(setDoc(doc(collection(fan,'suggestions')),{uid:'fan',category:'Other',message:'test',createdAt:serverTimestamp(),status:'new'}));
 await assertFails(setDoc(doc(fan,'suggestionCooldowns','fan'),{lastSubmittedAt:serverTimestamp(),suggestionId:'AAAAAAAAAAAAAAAAAAAA'}));
 const first=submit(fan,'fan'); await assertSucceeds(first.run());
 await assertFails(submit(fan,'fan').run());
 await assertFails(getDoc(first.ref)); await assertFails(getDocs(collection(fan,'suggestions')));
 await assertFails(updateDoc(first.ref,{status:'saved'})); await assertFails(deleteDoc(first.ref));
 const ownerRef=doc(owner,'suggestions',first.ref.id);
 await assertSucceeds(getDocs(collection(owner,'suggestions')));
 await assertSucceeds(updateDoc(ownerRef,{status:'reviewed'}));
 await assertFails(updateDoc(ownerRef,{message:'changed'}));
 await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'suggestionCooldowns','fan'),{lastSubmittedAt:Timestamp.fromMillis(Date.now()-61000)});});
 await assertSucceeds(submit(fan,'fan').run());
 await assertSucceeds(deleteDoc(ownerRef));
 console.log('Suggestion fragment security checks passed (synthetic owner; not production rules)');
} finally {await env.cleanup();}
