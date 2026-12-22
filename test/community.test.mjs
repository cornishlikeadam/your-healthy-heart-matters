import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
Object.assign(process.env, { PORT:'18041', HOST:'127.0.0.1', DATA_DIR:mkdtempSync(tmpdir()+'/community-'), ADMIN_PASSWORD:'test-only', PUBLIC_SITE:'0', AI_LIVE:'0' });
const {server} = await import('../server.js');
const base = 'http://127.0.0.1:18041';
const get = async path => (await fetch(base + path)).text();
const send = (path,fields,cookie='') => fetch(base + path,{method:'POST',headers:{origin:base,cookie},body:new URLSearchParams(fields),redirect:'manual'});
const login = async () => (await send('/admin/login',{password:'test-only'})).headers.get('set-cookie').split(';')[0];
test.after(()=>server.close());

test('demo activity is confined to its own page',async()=>{
  const html = await get('/demo');
  for (const name of ['forum','chat','events','news']) assert.ok(html.includes('data-panel="'+name+'"'));
  assert.match(html,/fictional/);
  assert.doesNotMatch(html,/<form/);
  for (const path of ['/','/events','/heart-to-heart']) {
    const page = await get(path);
    assert.match(page,/href="\/demo/);
    assert.doesNotMatch(page,/Family recipe swap|quiet days|Kitchen table/);
  }
});

test('only the desk can publish or remove a story, with escaped text and an optional HTTPS link',async()=>{
  const h = await login();
  const story = {title:'Garden opening',body:'A <small> announcement',url:'https://example.org/'};
  await send('/admin/update',story);
  await send('/admin/update',{...story,url:'javascript:alert(1)'},h);
  assert.doesNotMatch(await get('/events'),/Garden opening/);
  await send('/admin/update',story,h);
  const page = await get('/events');
  assert.match(page,/A &lt;small&gt; announcement/);
  assert.match(page,/href="https:\/\/example.org\/"/);
  const id = /id="update(\d+)"/.exec(page)[1];
  assert.ok((await get('/')).includes('/events#update'+id));
  await send('/admin/update/delete',{id});
  assert.match(await get('/events'),/Garden opening/);
  await send('/admin/update/delete',{id},h);
  assert.doesNotMatch(await get('/'),/Garden opening/);
  assert.doesNotMatch(await get('/events'),/Garden opening/);
});

test('two visitors, two questions and a reviewed answer change the feed order',async()=>{
  const h = await login();
  for (const title of ['First question','Second question']) {
    const res = await send('/heart-to-heart',{name:'Pat',title,body:'A story'});
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const html = await (await fetch(base+'/heart-to-heart',{headers:{cookie}})).text();
    const id = /data-mine="(\d+)"/.exec(html)[1];
    await send('/admin/post/live',{id},h);
    if (title.startsWith('First')) await send('/admin/post/reply',{id,body:'Thank you'},h);
  }
  assert.match(await get('/heart-to-heart?show=new'),/Second question[\s\S]*First question/);
  assert.match(await get('/heart-to-heart?show=popular'),/First question[\s\S]*Second question/);
  assert.doesNotMatch(await get('/heart-to-heart?show=waiting'),/First question/);
});
