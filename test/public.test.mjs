import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env,{PUBLIC_SITE:'1',AI_LIVE:'0',PORT:'18042',HOST:'127.0.0.1',DATA_DIR:mkdtempSync(tmpdir()+'/public-heart-'),ADMIN_PASSWORD:'trial-only'});
const { server } = await import('../server.js');
test.after(()=>server.close());
test('public mode closes the rehearsal and test member entrance',async()=>{
  const origin='http://127.0.0.1:18042';
  assert.equal((await fetch(origin+'/demo')).status,404);
  for (const path of ['/','/heart-to-heart','/events','/members']) {
    const res=await fetch(origin+path);
    assert.equal(res.status,200);
    assert.doesNotMatch(await res.text(),/href="\/demo|action="\/members\/try/);
  }
  assert.equal((await fetch(origin+'/members/try',{method:'POST',headers:{origin},body:new URLSearchParams()})).status,404);
});
