import test from 'node:test';
import assert from 'node:assert/strict';
import {withTemporaryHold} from '../supabase/functions/temporary-hold.mjs';
test('hold rejects anonymous, fan and forged-owner requests before handlers can read or write',async()=>{
  let calls=0;const guarded=withTemporaryHold(()=>{calls++;return new Response('private');},async token=>token==='Bearer verified-owner');
  for(const token of ['', 'Bearer fan','Bearer forged-owner']){
    const r=await guarded(new Request('https://example.invalid',{method:'POST',headers:{authorization:token}}));
    assert.equal(r.status,503);assert.equal((await r.json()).on_hold,true);
  }
  assert.equal(calls,0);
  assert.equal(await (await guarded(new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer verified-owner'}}))).text(),'private');
  assert.equal(calls,1);
});
test('verifier failure closes access and preflight delegates without granting data access',async()=>{
  let calls=0;const guarded=withTemporaryHold(()=>{calls++;return new Response(null,{status:204});},async()=>{throw Error('offline');});
  assert.equal((await guarded(new Request('https://example.invalid'))).status,503);assert.equal(calls,0);
  assert.equal((await guarded(new Request('https://example.invalid',{method:'OPTIONS'}))).status,204);assert.equal(calls,1);
});
