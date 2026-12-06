import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {collection, doc, getDocs, getDoc, query, orderBy, limit, writeBatch, serverTimestamp, updateDoc, deleteDoc, setDoc, Timestamp} from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Emulator required');
const {owner: ownerUid, wrongOwner: wrongOwnerUid} = JSON.parse(readFileSync('owner-context.json'));
const projectId = 'demo-stickyfrog-ci';
const inbox = db => query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(100));
const baseline = await initializeTestEnvironment({projectId, firestore: {rules: readFileSync('baseline.rules', 'utf8')}});
try {
  await assertFails(getDocs(inbox(baseline.authenticatedContext(ownerUid).firestore())));
  await assertSucceeds(getDocs(inbox(baseline.authenticatedContext(wrongOwnerUid).firestore())));
  console.log('Reproduced: production rules deny the application owner and allow the misspelled UID.');
} finally {
  await baseline.cleanup();
}

const env = await initializeTestEnvironment({projectId, firestore: {rules: readFileSync('generated.rules', 'utf8')}});
const fan = env.authenticatedContext('fan').firestore();
const owner = env.authenticatedContext(ownerUid).firestore();
const wrongOwner = env.authenticatedContext(wrongOwnerUid).firestore();
const anon = env.unauthenticatedContext().firestore();
function submit(db, uid, overrides = {}, double = false) {
  const ref = doc(collection(db, 'suggestions'));
  const data = {uid, category: 'Other', message: 'Emulator suggestion', createdAt: serverTimestamp(), status: 'new', ...overrides};
  const batch = writeBatch(db);
  batch.set(ref, data);
  batch.set(doc(db, 'suggestionCooldowns', uid), {lastSubmittedAt: serverTimestamp(), suggestionId: ref.id});
  if (double) batch.set(doc(collection(db, 'suggestions')), data);
  return {ref, run: () => batch.commit()};
}

try {
  await env.clearFirestore();
  await assertFails(getDocs(inbox(anon)));
  await assertFails(getDocs(inbox(fan)));
  await assertFails(getDocs(inbox(wrongOwner)));
  await assertFails(submit(anon, 'fan').run());
  for (const bad of [{uid: 'other'}, {status: 'saved'}, {category: 'invalid'}, {message: ''}, {message: 'x'.repeat(1001)}, {createdAt: Timestamp.fromMillis(0)}, {extra: true}]) {
    await assertFails(submit(fan, 'fan', bad).run());
  }
  await assertFails(submit(fan, 'fan', {}, true).run());
  await assertFails(setDoc(doc(collection(fan, 'suggestions')), {uid: 'fan', category: 'Other', message: 'test', createdAt: serverTimestamp(), status: 'new'}));
  await assertFails(setDoc(doc(fan, 'suggestionCooldowns', 'fan'), {lastSubmittedAt: serverTimestamp(), suggestionId: 'AAAAAAAAAAAAAAAAAAAA'}));
  const first = submit(fan, 'fan');
  await assertSucceeds(first.run());
  await assertFails(submit(fan, 'fan').run());
  await assertSucceeds(getDoc(doc(fan, 'suggestionCooldowns', 'fan')));
  await assertFails(getDoc(first.ref));
  await assertFails(updateDoc(first.ref, {status: 'saved'}));
  await assertFails(deleteDoc(first.ref));
  const ownerRef = doc(owner, 'suggestions', first.ref.id);
  const shown = await assertSucceeds(getDocs(inbox(owner)));
  assert.equal(shown.size, 1);
  await assertSucceeds(getDoc(ownerRef));
  await assertSucceeds(updateDoc(ownerRef, {status: 'reviewed'}));
  await assertSucceeds(updateDoc(ownerRef, {status: 'saved'}));
  await assertFails(updateDoc(ownerRef, {message: 'changed'}));
  await assertFails(updateDoc(ownerRef, {status: 'unknown'}));
  await assertFails(deleteDoc(doc(fan, 'suggestionCooldowns', 'fan')));
  await env.withSecurityRulesDisabled(async ctx => {
    await updateDoc(doc(ctx.firestore(), 'suggestionCooldowns', 'fan'), {lastSubmittedAt: Timestamp.fromMillis(Date.now() - 61000)});
  });
  await assertSucceeds(submit(fan, 'fan').run());
  // The owner's own submission must also follow the same atomic write contract.
  await assertSucceeds(submit(owner, ownerUid).run());
  await assertFails(submit(owner, ownerUid).run());
  await assertSucceeds(deleteDoc(ownerRef));
  // Existing public access and owner administration still follow their policies.
  await assertSucceeds(getDocs(collection(anon, 'bathroomWall')));
  await assertFails(setDoc(doc(anon, 'bathroomWall', 'anonymous'), {uid: 'fan', message: 'test', createdAt: serverTimestamp()}));
  await assertSucceeds(setDoc(doc(fan, 'bathroomWall', 'fan-post'), {uid: 'fan', message: 'test', createdAt: serverTimestamp()}));
  await assertFails(deleteDoc(doc(fan, 'bathroomWall', 'fan-post')));
  await assertSucceeds(deleteDoc(doc(owner, 'bathroomWall', 'fan-post')));
  await assertSucceeds(getDocs(collection(owner, 'members')));
  await assertFails(getDocs(collection(fan, 'members')));
  await assertFails(getDocs(collection(wrongOwner, 'members')));
  await assertSucceeds(getDocs(collection(owner, 'frogWatchFans')));
  await assertFails(getDocs(collection(fan, 'frogWatchFans')));
  await assertFails(getDocs(collection(wrongOwner, 'frogWatchFans')));
  await assertFails(getDocs(collection(anon, 'frogPit')));
  await assertFails(getDocs(collection(fan, 'frogPit')));
  await assertSucceeds(getDocs(collection(owner, 'frogPit')));
  console.log('PASS: exact app owner can query and moderate; fans and misspelled owner cannot read inbox.');
  console.log('PASS: fan and owner submissions, cooldown, validation, wall, members, Frog Watch and Frog Pit checks.');
} finally {
  await env.cleanup();
}
