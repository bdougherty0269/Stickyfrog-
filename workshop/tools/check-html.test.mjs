import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkHTML} from './check-html.mjs';
test('parser finds classic/module errors and missing scripts without executing code', () => {
  const dir=mkdtempSync(join(tmpdir(),'workshop-html-')), file=join(dir,'index.html');
  try {
    writeFileSync(file,'<html><script>throw Error("must not execute")</script><script type="module">import x from "https://example.invalid/x";</script></html>');
    assert.equal(checkHTML(file).inline_scripts_parsed,2);
    for(const code of ['<script>const =</script>','<script type="module">export const =</script>','<script src="missing.js"></script>']) {
      writeFileSync(file,'<html>'+code+'</html>'); assert.throws(()=>checkHTML(file));
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
