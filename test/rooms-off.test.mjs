import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env, { PORT: '18044', HOST: '127.0.0.1', DATA_DIR: mkdtempSync(tmpdir() + '/off-'), ADMIN_PASSWORD: 'test-only', WATCH_ROOMS: '0', AI_LIVE: '0' });
const { server } = await import('../server.js'), B = 'http://127.0.0.1:18044'; test.after(() => server.close());
test('WATCH_ROOMS=0 takes the rooms off the site and out of the server', async () => {
  const h = await (await fetch(B + '/watch')).text(); assert.doesNotMatch(h, /id="company"|Watch with somebody|send somebody a code/); assert.match(h, /id="pad"/); assert.doesNotMatch(await (await fetch(B + '/')).text(), /up to five people/);
  assert.equal((await fetch(B + '/watch/room', { method: 'POST', headers: { origin: B }, body: new URLSearchParams({ do: 'open', name: 'Rose' }) })).status, 404); assert.equal((await fetch(B + '/watch/room?key=x')).status, 404);
});
