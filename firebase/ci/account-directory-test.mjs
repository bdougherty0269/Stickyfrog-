import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch, query, orderBy, limit} from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('Emulator required');
const {owner: ownerId} = JSON.parse(readFileSync('directory-context.json'));
const context = {email: 'fan@example.invalid', email_verified: false};
const identity = overrides => ({email: context.email, emailVerified: false, displayName: 'Fan', updatedAt: serverTimestamp(), ...overrides});

async function regression(env) {
  const owner = env.authenticatedContext(ownerId).firestore();
  const fan = env.authenticatedContext('fan', context).firestore();
  const anon = env.unauthenticatedContext().firestore();
  const typoOwner = env.authenticatedContext('2V2Dxb5incUBocSmgZHndQIHXd82').firestore();
  await assertSucceeds(setDoc(doc(owner, 'members', 'vip'), {role: 'vip', displayName: 'VIP'}));
  await assertSucceeds(setDoc(doc(owner, 'members', 'band'), {role: 'band', displayName: 'Band'}));
  await assertSucceeds(getDocs(collection(owner, 'members')));
  await assertFails(getDocs(collection(fan, 'members')));
  await assertFails(getDocs(collection(typoOwner, 'members')));
  await assertFails(setDoc(doc(fan, 'members', 'fan'), {role: 'vip'}));
  await assertFails(setDoc(doc(fan, 'members', 'fan'), {role: 'free'}));
  await assertSucceeds(getDoc(doc(fan, 'members', 'fan')));
  await assertFails(getDoc(doc(fan, 'members', 'vip')));
  await assertSucceeds(getDocs(collection(owner, 'frogWatchFans')));
  await assertFails(getDocs(collection(fan, 'frogWatchFans')));
  for (const db of [anon, fan]) await assertFails(getDocs(collection(db, 'frogPit')));
  for (const db of [owner, env.authenticatedContext('vip').firestore(), env.authenticatedContext('band').firestore()]) await assertSucceeds(getDocs(collection(db, 'frogPit')));
  await assertSucceeds(getDocs(collection(anon, 'bathroomWall')));
  const post = doc(fan, 'bathroomWall', 'directory-regression');
  await assertSucceeds(setDoc(post, {uid: 'fan', message: 'Test', createdAt: serverTimestamp()}));
  await assertFails(deleteDoc(post));
  await assertSucceeds(deleteDoc(doc(owner, 'bathroomWall', post.id)));
  const inbox = db => query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(100));
  for (const db of [anon, fan, typoOwner]) await assertFails(getDocs(inbox(db)));
  function submit() {
    const ref = doc(collection(fan, 'suggestions')), batch = writeBatch(fan);
    batch.set(ref, {uid: 'fan', category: 'Other', message: 'Directory regression', status: 'new', createdAt: serverTimestamp()});
    batch.set(doc(fan, 'suggestionCooldowns', 'fan'), {lastSubmittedAt: serverTimestamp(), suggestionId: ref.id});
    return batch.commit();
  }
  await assertSucceeds(submit());
  await assertFails(submit());
  assert.equal((await assertSucceeds(getDocs(inbox(owner)))).size, 1);
}

const baseline = await initializeTestEnvironment({projectId: 'demo-stickyfrog-ci', firestore: {rules: readFileSync('baseline.rules', 'utf8')}});
try {
  await baseline.clearFirestore();
  await regression(baseline);
  await assertFails(setDoc(doc(baseline.authenticatedContext('fan', context).firestore(), 'fanAccounts', 'fan'), identity()));
} finally {await baseline.cleanup();}

const env = await initializeTestEnvironment({projectId: 'demo-stickyfrog-ci', firestore: {rules: readFileSync('generated.rules', 'utf8')}});
try {
  await env.clearFirestore();
  await regression(env);
  const fan = env.authenticatedContext('fan', context).firestore();
  const other = env.authenticatedContext('other', {email: 'other@example.invalid', email_verified: true}).firestore();
  const owner = env.authenticatedContext(ownerId).firestore();
  const anon = env.unauthenticatedContext().firestore();
  const ref = doc(fan, 'fanAccounts', 'fan');
  await assertSucceeds(setDoc(ref, identity()));
  await assertSucceeds(getDoc(ref));
  await assertSucceeds(getDoc(doc(owner, 'fanAccounts', 'fan')));
  assert.equal((await assertSucceeds(getDocs(collection(owner, 'fanAccounts')))).size, 1);
  for (const db of [fan, other, anon]) await assertFails(getDocs(collection(db, 'fanAccounts')));
  for (const db of [other, anon]) await assertFails(getDoc(doc(db, 'fanAccounts', 'fan')));
  await assertFails(setDoc(doc(anon, 'fanAccounts', 'fake'), identity()));
  await assertFails(setDoc(doc(fan, 'fanAccounts', 'other'), identity()));
  for (const bad of [{role: 'vip'}, {role: 'owner'}, {email: 'forged@example.invalid'}, {emailVerified: true}, {displayName: 'x'.repeat(81)}, {updatedAt: new Date(0)}, {extra: true}]) await assertFails(setDoc(ref, identity(bad)));
  await assertFails(updateDoc(ref, {role: 'band', updatedAt: serverTimestamp()}));
  await assertFails(deleteDoc(ref));
  await assertSucceeds(updateDoc(ref, {displayName: 'Updated', updatedAt: serverTimestamp()}));
  await assertFails(setDoc(doc(fan, 'members', 'fan'), {role: 'vip'}));
  await assertFails(getDocs(collection(fan, 'frogPit')));
  await assertSucceeds(setDoc(doc(other, 'fanAccounts', 'other'), {email: 'other@example.invalid', emailVerified: true, displayName: '', updatedAt: serverTimestamp()}));
  const changed = env.authenticatedContext('fan', {email: 'changed@example.invalid', email_verified: true}).firestore();
  await assertSucceeds(setDoc(doc(changed, 'fanAccounts', 'fan'), {email: 'changed@example.invalid', emailVerified: true, displayName: 'Updated', updatedAt: serverTimestamp()}));
  await assertFails(setDoc(ref, identity({email: 'changed@example.invalid', emailVerified: true})));
  console.log('PASS: directory identity validation, self/administrator privacy, denied self-promotion, email updates and existing member/Pit/Wall/Watch/suggestion/cooldown behavior.');
} finally {await env.cleanup();}
