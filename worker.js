// Cloudflare Worker: 화면(docs/)을 보여 주고, 운영자의 유튜브 키를 숨긴 채 조사 요청만 대신 보냅니다.
const ALLOW = { search: ['part','type','q','maxResults','order','regionCode','relevanceLanguage','videoDuration','publishedAfter'], videos: ['part','id'], channels: ['part','id'] };
const json = (x, status = 200) => Response.json(x, { status });
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method !== 'GET') return json({ error: { message: 'GET only' } }, 405);
    if (url.pathname === '/api/config') return json({ youtube: !!env.YOUTUBE_API_KEY });
    // 다른 사이트가 이 주소를 빌려 쓰지 못하게 막음
    const site = req.headers.get('sec-fetch-site'); if (site && site !== 'same-origin') return json({ error: { message: 'forbidden' } }, 403);

    let target, headers = {}, ttl = 86400; const thumb = url.pathname === '/api/thumb', name = url.pathname.match(/^\/api\/yt\/(\w+)$/)?.[1];
    if (thumb) { const id = url.searchParams.get('id') || ''; if (!/^[\w-]{11}$/.test(id)) return json({ error: { message: 'bad id' } }, 400); target = new URL(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`); }
    else if (Object.hasOwn(ALLOW, name || '') && env.YOUTUBE_API_KEY) {
      target = new URL('https://www.googleapis.com/youtube/v3/' + name);
      for (const k of ALLOW[name]) { const v = url.searchParams.get(k); if (v) target.searchParams.set(k, v.slice(0, 1200)); }
      headers = { 'x-goog-api-key': env.YOUTUBE_API_KEY };
    } else return json({ error: { message: 'not found' } }, 404);

    // 같은 검색은 하루 동안 저장해 두고 다시 씀 (유튜브 검색은 하루 100회)
    const cacheKey = new Request(`${url.origin}/cache/${encodeURIComponent(target.href)}`), hit = await caches.default.match(cacheKey);
    if (hit) return hit;
    const r = await fetch(target, { headers }), out = new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': r.ok ? `public, max-age=${ttl}` : 'no-store' } });
    if (r.ok) ctx.waitUntil(caches.default.put(cacheKey, out.clone()));
    return out;
  }
};
