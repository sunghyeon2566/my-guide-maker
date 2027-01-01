// node test/worker.mjs : Worker의 키 숨김, 허용 목록, 저장 동작 확인
import assert from 'node:assert'; import { readFileSync as r } from 'node:fs';
const w = (await import('data:text/javascript;base64,' + r(new URL('../worker.js', import.meta.url)).toString('base64'))).default;
const mem = new Map(); let calls = []; globalThis.caches = { default: { match: async q => mem.get(q.url)?.clone(), put: async (q, v) => mem.set(q.url, v) } };
globalThis.fetch = async (u, o) => { calls.push([u.href, o.headers]); return Response.json({ items: [] }); };
const env = { YOUTUBE_API_KEY: 'SECRET', ASSETS: { fetch: () => new Response('page') } }, ctx = { waitUntil: p => p };
const get = (p, h) => w.fetch(new Request('https://a.test' + p, { headers: h }), env, ctx);
assert.equal(await (await get('/')).text(), 'page'); assert.deepEqual(await (await get('/api/config')).json(), { youtube: true });
const a = await get('/api/yt/search?q=x&type=video&evil=1'); assert.equal(a.status, 200); assert(!(await a.text()).includes('SECRET')); assert(!calls[0][0].includes('evil') && !calls[0][0].includes('SECRET')); assert.equal(calls[0][1]['x-goog-api-key'], 'SECRET');
await get('/api/yt/search?q=x&type=video'); assert.equal(calls.length, 1);
assert.equal((await get('/api/yt/captions?id=1')).status, 404); assert.equal((await get('/api/yt/constructor')).status, 404); assert.equal((await get('/api/thumb?id=../../x')).status, 400); assert.equal((await get('/api/yt/search?q=x', { 'sec-fetch-site': 'cross-site' })).status, 403);
console.log('worker ok');
