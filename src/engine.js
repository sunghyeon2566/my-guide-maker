// ---------- 유튜브 조사 ----------
const MODE = { server: false }; // Worker로 배포하면 /api/config 응답으로 true가 됩니다.
async function yt(path, params, key) {
  const u = new URL(MODE.server && !key ? '/api/yt/' + path : 'https://www.googleapis.com/youtube/v3/' + path, location.href);
  Object.entries(params).forEach(([k, v]) => v && u.searchParams.set(k, v));
  const r = await fetch(u, key ? { headers: { 'x-goog-api-key': key } } : undefined), j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const why = j.error?.errors?.[0]?.reason || j.error?.details?.[0]?.reason || '';
    throw new Error(/quota|rateLimit/i.test(why) || r.status === 429 ? '오늘 쓸 수 있는 유튜브 검색 횟수를 모두 썼습니다. 한국 시간으로 오후 4~5시쯤 다시 채워집니다. 그동안은 아래 "직접 입력"을 써 주세요.'
      : /KEY_INVALID|badRequest/i.test(why) ? '유튜브 API 키가 맞지 않습니다. 설정에서 키를 다시 확인해 주세요.'
      : '유튜브 조사에 실패했습니다: ' + (j.error?.message || r.status));
  }
  return j;
}
const isoSec = d => { const m = (d || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
async function research({ q, months, duration, minViews }, key, short) {
  const day = new Date(); day.setUTCHours(0, 0, 0, 0); day.setUTCMonth(day.getUTCMonth() - months);
  const s = await yt('search', { part: 'snippet', type: 'video', q, maxResults: 50, order: 'viewCount', regionCode: 'KR', relevanceLanguage: 'ko', videoDuration: duration, publishedAfter: day.toISOString().replace('.000', '') }, key);
  const ids = [...new Set((s.items || []).map(x => x.id?.videoId).filter(Boolean))];
  if (!ids.length) return [];
  const v = await yt('videos', { part: 'snippet,statistics,contentDetails', id: ids.join(',') }, key);
  const chs = [...new Set((v.items || []).map(x => x.snippet.channelId))];
  const c = chs.length ? await yt('channels', { part: 'statistics', id: chs.join(',') }, key) : { items: [] };
  const sub = Object.fromEntries((c.items || []).map(x => [x.id, x.statistics.hiddenSubscriberCount ? 0 : +x.statistics.subscriberCount || 0]));
  return (v.items || []).map(x => ({ id: x.id, title: x.snippet.title, channel: x.snippet.channelTitle, date: x.snippet.publishedAt.slice(0, 10), sec: isoSec(x.contentDetails?.duration), views: +x.statistics?.viewCount || 0, subs: sub[x.snippet.channelId] || 0 }))
    .filter(x => x.subs >= 100 && x.views >= minViews && (!short || x.sec <= 180) && /[가-힣]/.test(x.title)).sort((a, b) => b.views / b.subs - a.views / a.subs);
}
const thumbUrl = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
async function thumbPart(id) { // 썸네일 분석은 Worker 배포판에서만 가능 (브라우저가 외부 이미지를 직접 읽지 못함)
  const r = await fetch('/api/thumb?id=' + id); if (!r.ok) return null;
  const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x);
  return { inlineData: { mimeType: 'image/jpeg', data: btoa(s) } };
}

// ---------- 글 도구 ----------
function splitScript(text, n) { // 대본을 정확히 n조각으로 나눔. 가까운 문장 끝, 없으면 띄어쓰기에서 자름
  const t = text.trim(), ends = [], spaces = [];
  for (const m of t.matchAll(/[.?!…]["”’』」]?(?=\s)|\n/g)) ends.push(m.index + m[0].length);
  for (const m of t.matchAll(/\s/g)) spaces.push(m.index);
  const near = (arr, x, lo, hi) => arr.reduce((b, p) => p > lo && p < hi && (b < 0 || Math.abs(p - x) < Math.abs(b - x)) ? p : b, -1);
  const cuts = [0], step = t.length / n;
  for (let i = 1; i < n; i++) {
    const x = step * i, prev = cuts[i - 1]; let c = near(ends, x, Math.max(prev + 1, x - step * .6), x + step * .39);
    if (c < 0) c = near(spaces, x, prev + 1, t.length - (n - i));
    if (c <= prev) c = prev + 1;
    cuts.push(c);
  }
  cuts.push(t.length);
  return cuts.slice(0, -1).map((c, i) => t.slice(c, cuts[i + 1]).trim());
}
function planComps(n) { // 구도는 프로그램이 정함: 연속 중복 없음, 사물 클로즈업을 고르게 배치
  const every = Math.max(4, Math.floor(n / Math.max(8, n / 9))); const out = []; let k = Math.floor(Math.random() * COMPS.length);
  for (let i = 0; i < n; i++) { if (i % every === every - 1) out.push('object close-up'); else { k = (k + 4) % COMPS.length; out.push(COMPS[k]); } }
  return out;
}
function likeness(a, b) { // 글자 두 개씩 묶어 비교한 비슷함 (0~1)
  const g = s => { s = s.split('|')[0].replace(/[^가-힣a-z0-9]/gi, ''); const r = []; for (let i = 0; i < s.length - 1; i++) r.push(s.slice(i, i + 2)); return r; };
  const A = g(a), B = g(b), pool = [...B]; let hit = 0; for (const x of A) { const i = pool.indexOf(x); if (i >= 0) { hit++; pool.splice(i, 1); } }
  return A.length + B.length ? 2 * hit / (A.length + B.length) : 0;
}

// ---------- Gemini ----------
class Limit extends Error {}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function gemini({ key, model, system, parts, schema, search, onWait }) {
  const body = { contents: [{ role: 'user', parts }], generationConfig: { maxOutputTokens: 32768 } };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: 'application/json', responseSchema: schema });
  if (search) body.tools = [{ googleSearch: {} }];
  for (let n = 0; ; n++) {
    let r, j;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) }); j = await r.json(); }
    catch (e) { if (n < 2) { onWait?.('연결이 끊겨 다시 시도합니다'); await wait(4000); continue; } throw new Error('인터넷 연결을 확인해 주세요. 여기까지 만든 내용은 저장되어 있습니다.'); }
    if (r.ok) {
      const c = j.candidates?.[0], text = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      let data = text.trim();
      if (data && schema) { try { data = JSON.parse(data.replace(/^```\w*|```$/g, '')); } catch { data = null; } }
      if (data) return { data, sources: (c.groundingMetadata?.groundingChunks || []).map(x => x.web).filter(Boolean) };
      if (n < 1) { onWait?.('답이 비어 있어 다시 요청합니다'); continue; }
      throw new Error('AI가 답을 완성하지 못했습니다' + (c?.finishReason ? ` (${c.finishReason})` : '') + '. "이어서 만들기"를 눌러 주세요.');
    }
    const msg = j.error?.message || '', raw = JSON.stringify(j.error?.details || '');
    if (r.status === 429) {
      if (search) throw new Limit(msg);
      if (/PerDay/i.test(raw) || n >= 5) throw new Limit(`${model}의 오늘 사용 한도를 모두 썼습니다.`);
      const sec = Math.min(90, +(raw.match(/"retryDelay":"(\d+)/)?.[1] || 20) + 2);
      onWait?.(`무료 한도(분당 횟수)에 맞춰 ${sec}초 쉽니다`); await wait(sec * 1000); continue;
    }
    if (r.status >= 500 && n < 4) { onWait?.('AI 서버가 붐벼 잠시 뒤 다시 시도합니다'); await wait(6000 * (n + 1)); continue; }
    if (/API_KEY_INVALID/.test(raw) || /API key not valid/i.test(msg)) throw new Error('Gemini API 키가 맞지 않습니다. 설정에서 키를 다시 확인해 주세요.');
    throw new Error(r.status === 404 ? `모델 ${model}을 찾을 수 없습니다. 설정에서 다른 모델을 골라 주세요.` : `AI 요청 오류(${r.status}): ${msg}`);
  }
}
const S = 'STRING', str = { type: S }, arr = items => ({ type: 'ARRAY', items }), obj = (p, opt = []) => ({ type: 'OBJECT', properties: p, required: Object.keys(p).filter(k => !opt.includes(k)) });

// ---------- 제작 작업 ----------
function newJob({ guide, topic, refs, history, material, titleMode, guideId, name, over, fmt }) {
  const g = readGuide(guide, fmt), sp = withSpec(g.spec, over), short = g.fmt === 'short', segs = short ? 0 : Math.max(2, Math.ceil(sp.chars / 2600));
  const batches = short ? 0 : Math.ceil(sp.scenes / 20), eps = short ? sp.eps : 0, imgs = Math.ceil(eps * sp.cuts / 20) || 0;
  const steps = short ? [...(g.kind === 'fact' ? ['research'] : []), 'plan', ...Array.from({ length: eps }, (_, i) => 'eps' + i), 'metaS', ...Array.from({ length: imgs }, (_, i) => 'img' + i), ...(g.kind === 'fact' ? ['facts'] : [])] : [...(g.kind === 'fact' ? ['research'] : []), 'plan', ...Array.from({ length: segs }, (_, i) => 'seg' + i), 'hook', 'meta', ...Array.from({ length: batches }, (_, i) => 'scn' + i), ...(g.kind === 'fact' ? ['facts'] : [])];
  const pick = (ids, list) => { const xs = byIds(list, ids); return xs[Math.floor(Math.random() * xs.length)]; };
  const arc = pick(g.a.arc, arcsOf(g)[g.kind]), hook = pick(g.a.hook, hooksOf(g)[g.kind]), ending = (g.a.ending || [])[Math.floor(Math.random() * (g.a.ending || []).length)];
  return { id: Date.now(), fmt: g.fmt, outro: g.outro, name, guideId, guide, topic, refs, history, material, titleMode, kind: g.kind, spec: sp, style: g.style, cta: g.cta, segs, steps, done: 0, arc, hook, ending, out: { script: [], scenes: [], eps: [], imgs: [], comps: short ? [] : planComps(sp.scenes) } };
}
function stepName(job, s) {
  const n = +s.slice(3);
  if (s.startsWith('eps')) return `${n + 1}화 시나리오와 나레이션`;
  if (s.startsWith('img')) return '이미지 프롬프트';
  if (s === 'metaS') return '제목·썸네일·설명·해시태그';
  return s === 'research' ? '자료 조사' : s === 'plan' ? '이야기 설계와 인물' : s === 'hook' ? '후킹 대본과 씬' : s === 'meta' ? '제목·썸네일·설명·태그' : s === 'facts' ? '사실 확인 목록'
    : s.startsWith('seg') ? `본편 대본 ${n + 1}/${job.segs}` : `본편 이미지 프롬프트 ${n * 20 + 1}~${Math.min(job.spec.scenes, n * 20 + 20)}`;
}
const lastCta = (job, i) => i === job.spec.eps - 1 ? job.outro : SHORT_CTA;
const epScript = (job, i) => [...job.out.eps[i].scenes.flatMap(x => x.blocks.map(b => b.trim())), lastCta(job, i)].join('\n\n');
const script = job => job.fmt === 'short' ? job.out.eps.map((_, i) => epScript(job, i)).join('\n\n') : job.out.script.join('\n\n');
const sheetOf = (job, keys) => (keys || []).map(k => (job.out.plan.characters.find(c => c.key === k) || job.out.plan.characters.find(c => c.name === k))?.sheet).filter(Boolean);
const fullPrompt = (job, en, keys, comp) => { const sh = sheetOf(job, keys); return `${comp ? comp[0].toUpperCase() + comp.slice(1) + ': ' : ''}${en.trim().replace(/\.$/, '')}. ${sh.length ? `Characters in frame: ${sh.join('; ')}. ` : ''}${job.style}`; };

async function runStep(job, cfg, onWait) {
  const step = job.steps[job.done], o = job.out, sp = job.spec, fic = job.kind === 'fiction';
  const call = (text, schema, x = {}) => gemini({ key: cfg.gemini, model: x.light ? cfg.lite : cfg.model, system: x.noGuide ? '' : '아래는 이 채널의 제작 지침서입니다. 지침서의 방향, 문체, 금지 사항을 지키되 이번 요청에서 말한 부분만 출력합니다.\n\n' + guideBody(job.guide), parts: [{ text }, ...(x.parts || [])], schema, search: x.search, onWait });
  const refs = job.refs.map(refLine).join('\n');
  const base = `주제: ${job.topic}\n${specLine(sp)}\n${job.history ? `이전 사용 목록 (이름, 사물, 대사, 전개를 다시 쓰지 말 것):\n${job.history}\n` : ''}${job.material ? `제작자가 준 자료 (가장 우선하는 근거):\n${job.material}\n` : ''}${o.research ? `조사한 내용:\n${o.research}\n` : ''}`;
  const design = () => `이야기 설계:\n${JSON.stringify({ logline: o.plan.logline, coreLine: o.plan.coreLine, objects: o.plan.objects, secret: o.plan.secret, characters: o.plan.characters.map(c => [c.key, c.ko]) })}`;
  const n = +step.slice(3);

  if (step === 'research') {
    const ask = `${base}\n위 주제로 영상을 만들기 위한 사실을 조사해 주세요. 확인된 사실, 날짜, 숫자, 서로 다른 해석을 항목으로 정리하고 항목마다 근거를 적습니다. 확실하지 않은 것은 "확인 필요"라고 표시합니다. 출처를 지어내지 마세요.`;
    try { const r = await call(ask, null, { search: true, noGuide: true }); o.research = r.data; o.sources = r.sources; o.searched = r.sources.length > 0; }
    catch (e) { // 무료 등급에서는 구글 검색 연결이 막힐 수 있음
      if (/키가 맞지|인터넷/.test(e.message)) throw e;
      onWait?.('실시간 검색을 쓸 수 없어 일반 지식으로 정리합니다'); const r = await call(ask, null, { noGuide: true }); o.research = r.data; o.sources = []; o.searched = false; }
  } else if (job.fmt === 'short' && step !== 'facts') {
    await shortStep(job, step, n, { base, call, refs, onWait });
  } else if (step === 'plan') {
    const arc = job.arc ? `이번 편의 이야기 틀: ${job.arc.name}\n${job.arc.beats.map(b => `~${b[0]}% ${b[1]}`).join('\n')}\n결말 방식: ${job.ending || '자유'}` : '지침서의 설계표를 따릅니다.';
    const r = await call(`${base}\n${arc}\n\n이번 편의 설계를 만듭니다.\n- 이야기 장치는 지침서 3장에서 ${sp.useDev}개를 고릅니다.\n- characters: 이름 있는 인물은 ${sp.people}명 이하. 반복해서 나오는 인물 또는 대상. key는 짧은 한국어 이름(나이대가 다르면 이름_나이), ko는 역할 설명, sheet는 영어 30~45단어 외형 문구. 이름은 sheet에 넣지 않습니다.\n- objects: 핵심 사물 2~4개의 생김새\n- coreLine: 영상을 관통하는 한 문장\n- secret: 후킹, 제목, 썸네일에서 공개하면 안 되는 내용\n- outline: 본편을 정확히 ${job.segs}개 구간으로 나눈 줄거리. 구간마다 일어나는 일, 새로 밝혀지는 것, 끝나는 상태를 3~5문장으로 구체적으로 씁니다.\n- used: 다음 편에서 겹치지 않도록 적는 이번 편 사용 목록 한 줄`,
      obj({ logline: str, coreLine: str, secret: str, objects: arr(str), characters: arr(obj({ key: str, ko: str, sheet: str })), outline: arr(str), used: str }));
    o.plan = r.data;
  } else if (step.startsWith('seg')) {
    const have = script(job).length, left = job.segs - n, target = Math.round((sp.chars - have) / left), last = n === job.segs - 1;
    const ask = `${base}\n${design()}\n\n전체 구간 줄거리:\n${o.plan.outline.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n${have ? `바로 앞까지 쓴 대본의 끝부분:\n${script(job).slice(-1500)}\n\n` : ''}지금은 ${n + 1}번 구간만 씁니다. 공백 포함 ${Math.round(target * 1.05)}자 안팎으로 충분히 길게 씁니다. 낭독할 대본 본문만 쓰고 제목, 번호, 괄호 지시문은 쓰지 않습니다.\n${n ? '앞 내용을 되풀이하거나 다시 인사하지 말고 자연스럽게 이어 씁니다.' : '지침서 1장의 본편 첫 문장 규칙으로 시작합니다.'} ${last ? '지침서 1장의 마지막 인사로 끝냅니다.' : '아직 끝맺거나 작별 인사를 하지 않습니다.'}`;
    let t = (await call(ask)).data;
    if (t.length < target * .7) { onWait?.('분량이 모자라 이어서 씁니다'); t += '\n\n' + (await call(`${ask}\n\n지금까지 쓴 이 구간:\n${t}\n\n${target - t.length}자가 더 필요합니다. 위 글 다음에 이어질 내용만 씁니다.${last ? ' 이미 작별 인사를 했다면 그 앞에 들어갈 내용이 아니라 덧붙이는 성찰로 잇고 인사를 한 번만 합니다.' : ''}`)).data; }
    o.script[n] = t.replace(/^#+.*$/gm, '').replace(/\*\*/g, '').trim();
  } else if (step === 'hook') {
    const t = script(job), p = job.arc?.hookPct || [62, 72], mid = t.length * (p[0] + p[1]) / 200, w = Math.max(700, t.length * .065), cut = t.slice(Math.max(0, Math.floor(mid - w)), Math.ceil(mid + w));
    const K = sp.hookScenes, bodyMin = sp.hookMin - job.cta.length, bodyMax = sp.hookMax - job.cta.length;
    const ask = `${design()}\n\n본편에서 후킹으로 쓸 장면:\n${cut}\n\n이 장면으로 첫 ${sp.hookSec}초 후킹을 만듭니다.${job.hook ? ` 방식: ${job.hook.name} - ${job.hook.rule}` : ''}\n- pieces는 정확히 ${K}개. narration을 순서대로 이으면 완성된 후킹 대본이 됩니다. 전체 ${bodyMin}~${bodyMax}자.\n- 마지막 조각 뒤에 프로그램이 "${job.cta}"를 붙이므로 그 문장은 쓰지 않습니다.\n- 장면에 없는 사건을 만들지 말고 secret은 글과 그림 모두에서 공개하지 않습니다.\n- source: 본편 장면의 실제 구절 그대로\n- screen, action, emotion, camera: 한국어 씬 설계\n- en: 영어 장면 묘사 한두 문장. 인물은 이름 대신 역할로 부르고 외형은 쓰지 않습니다.\n- chars: 화면에 나오는 characters의 key 목록`;
    const sch = obj({ pieces: arr(obj({ narration: str, source: str, screen: str, action: str, emotion: str, camera: str, en: str, chars: arr(str) })) });
    let ps = (await call(ask, sch)).data.pieces; const len = x => x.reduce((a, b) => a + b.narration.trim().length + 1, 0);
    if (ps.length !== K || len(ps) < bodyMin * .85 || len(ps) > bodyMax * 1.15) { onWait?.('후킹 길이를 다시 맞춥니다'); const r = (await call(`${ask}\n\n앞선 답은 ${ps.length}조각, ${len(ps)}자였습니다. 반드시 ${K}조각, ${bodyMin}~${bodyMax}자로 맞춰 주세요.`, sch)).data.pieces; if (r.length === K) ps = r; }
    if (ps.length !== K) throw new Error(`후킹 씬이 ${K}개로 나오지 않았습니다. "이어서 만들기"를 눌러 주세요.`);
    ps[K - 1].narration = ps[K - 1].narration.trim() + ' ' + job.cta; o.hook = ps;
  } else if (step === 'meta') {
    const thumbs = []; if (MODE.server) for (const [i, r] of job.refs.slice(0, 6).entries()) if (r.id) { const p = await thumbPart(r.id).catch(() => null); if (p) thumbs.push({ text: `R${i + 1}의 실제 썸네일:` }, p); }
    const r = await call(`${base}\n${design()}\n구간 줄거리:\n${o.plan.outline.join('\n')}\n\n지금 유튜브에서 구독자 대비 조회수가 높은 실제 영상:\n${refs}\n\n[제목] 제목을 새로 지어내지 말고 반드시 위 실제 제목을 바탕으로 만듭니다. ${TITLE_RULE[job.titleMode]} ref에는 바탕이 된 번호(숫자만)를 적습니다. 참고 영상을 고르게 씁니다. 제목의 내용은 본편에 실제로 있어야 합니다.\n- titles ${sp.titles}개, shorts 3개\n[썸네일] ${thumbs.length ? '첨부한 실제 썸네일의 글자 수, 줄 수, 인물 크기, 배치를 따릅니다.' : '참고 영상의 썸네일 글자가 있으면 그 길이와 말의 구조를 따르고, 없으면 참고 제목의 핵심 구절 구조를 따릅니다.'} thumbs ${sp.thumbs}개, 줄바꿈은 " / ". 문구 내용은 이번 편의 것입니다.\n- thumbEn: 새로 그릴 썸네일의 영어 장면 묘사. 참고 그림을 베끼지 않습니다. 글자 자리를 비웁니다. thumbChars: 나오는 characters의 key\n- description: 지침서 8장대로 쓴 설명란 전체(해시태그 포함)\n- tags: 30개\n- own: 제작자가 직접 채울 자리 3개. where는 본편의 어느 대목인지, what은 무엇을 넣을지\n- secret은 공개하지 않습니다.`,
      obj({ titles: arr(obj({ ref: { type: 'INTEGER' }, text: str })), shorts: arr(obj({ ref: { type: 'INTEGER' }, text: str })), thumbs: arr(obj({ ref: { type: 'INTEGER' }, text: str })), thumbEn: str, thumbChars: arr(str), description: str, tags: arr(str), own: arr(obj({ where: str, what: str })) }), { parts: thumbs });
    o.meta = r.data;
  } else if (step.startsWith('scn')) {
    o.chunks ||= splitScript(script(job), sp.scenes);
    const from = n * 20, list = o.chunks.slice(from, from + 20).map((c, i) => ({ no: from + i + 1, composition: o.comps[from + i], narration: c }));
    const sch = obj({ scenes: arr(obj({ no: { type: 'INTEGER' }, en: str, chars: arr(str) })) });
    const ask = `${design()}\n\n아래 나레이션 조각마다 이미지 장면을 영어로 만듭니다.\n${JSON.stringify(list)}\n\n- 조각마다 하나씩, 정확히 ${list.length}개. no를 그대로 씁니다.\n- en: 그 나레이션에서 실제로 일어나는 행동, 표정, 장소, 시간대와 조명을 영어 한두 문장으로. 정해진 composition에 맞추되 구도 이름은 쓰지 않습니다(프로그램이 붙입니다).\n- 인물은 이름 대신 역할로 부르고 외형은 쓰지 않습니다. chars에 나오는 인물의 key를 적습니다.\n- composition이 object close-up이면 그 대목의 사물만 그리고 chars는 비웁니다.\n- 인사말이나 성찰 대목은 그 말에 어울리는 구체적인 풍경이나 사물을 그립니다.\n- 그림 속에 읽히는 글자를 넣지 않습니다.`;
    const got = {}; for (let t = 0; t < 2; t++) { const r = await call(ask + (t ? `\n\n빠진 번호를 반드시 채워 주세요: ${list.filter(x => !got[x.no]).map(x => x.no).join(', ')}` : ''), sch, { light: true, noGuide: true }); for (const x of r.data.scenes) if (x.en) got[x.no] ||= x; if (list.every(x => got[x.no])) break; onWait?.('빠진 장면을 채웁니다'); }
    if (!list.every(x => got[x.no])) throw new Error('일부 장면이 빠졌습니다. "이어서 만들기"를 눌러 주세요.');
    list.forEach((x, i) => { o.scenes[from + i] = { en: got[x.no].en, chars: x.composition === 'object close-up' ? [] : got[x.no].chars }; });
  } else if (step === 'facts') {
    const r = await call(`조사한 내용:\n${o.research}\n${job.material ? `제작자 자료:\n${job.material}\n` : ''}${o.sources?.length ? `검색 출처:\n${o.sources.map(x => `${x.title} ${x.uri}`).join('\n')}\n` : ''}\n대본:\n${script(job)}\n\n대본에 나온 날짜, 숫자, 인용, 인과 주장을 모두 뽑아 목록으로 만듭니다. source에는 위 자료에 실제로 있는 근거만 적고, 없으면 "확인 필요"라고 적습니다. 주소를 지어내지 마세요.`, obj({ facts: arr(obj({ claim: str, source: str })) }), { light: true, noGuide: true });
    o.facts = r.data.facts;
  }
  job.done++;
}

const refSection = (job, groups) => `[유튜브에서 고른 실제 영상]\n${job.refs.map(refLine).join('\n')}\n\n[무엇을 참고했는지]\n${groups.map(([name, xs]) => xs.map((x, i) => `${name} ${i + 1}: R${x.ref}`).join('\n')).join('\n')}`;
function sections(job) {
  const o = job.out, out = [], add = (id, title, text) => out.push({ id, title, text });
  if (job.fmt === 'short') return shortSections(job);
  if (o.meta) {
    const m = o.meta;
    add('titles', '제목', `[롱폼 제목]\n\n${m.titles.map(x => x.text).join('\n\n')}\n\n[쇼츠 제목]\n\n${m.shorts.map(x => x.text).join('\n\n')}`);
    add('thumbs', '썸네일', `[썸네일 문구]\n\n${m.thumbs.map(x => x.text).join('\n\n')}\n\n[썸네일 이미지 프롬프트]\n${fullPrompt(job, m.thumbEn, m.thumbChars)}`);
    add('desc', '설명란', m.description);
    const tags = []; for (const t of [...(genreOf(readGuide(job.guide).a || {})?.tags || '').split(','), ...m.tags].map(t => t.replace(/[#,]/g, '').trim())) if (t && !tags.includes(t) && tags.length < 30 && [...tags, t].join(', ').length <= 500) tags.push(t);
    add('tags', '태그', tags.join(', '));
  }
  if (o.plan) add('chars', '그림체·인물', `[COMMON STYLE]\n${job.style}\n\n[CHARACTER SHEET]\n${o.plan.characters.map(c => `[${c.key}] ${c.sheet}`).join('\n')}`);
  if (o.hook) {
    const tc = i => `${clock(i * w)}~${clock(i * w + w)}`, w = job.spec.hookSec / job.spec.hookScenes, no = i => String(i + 1).padStart(2, '0');
    add('hook', '후킹 대본', o.hook.map(x => x.narration.trim()).join('\n'));
    add('hookA', '후킹 씬 설계', o.hook.map((x, i) => `후킹 Scene ${no(i)} | ${tc(i)}\n본문 대응: 「${x.source}」\n화면: ${x.screen}\n행동: ${x.action}\n표정과 감정: ${x.emotion}\n카메라 연출: ${x.camera}\n나레이션: 「${x.narration.trim()}」`).join('\n\n'));
    add('hookB', '후킹 프롬프트', o.hook.map((x, i) => `Hook Prompt ${no(i)} | ${tc(i)}\n${fullPrompt(job, x.en, x.chars)}`).join('\n\n'));
  }
  if (o.script.length) add('script', '본편 대본', script(job));
  if (o.scenes.length) {
    const total = o.chunks.reduce((a, c) => a + c.length, 0), secs = job.spec.minutes * 60; let cum = 0;
    add('scenes', '본편 프롬프트', o.scenes.map((x, i) => { const a = job.spec.hookSec + Math.round(cum / total * secs); cum += o.chunks[i].length; const b = job.spec.hookSec + Math.round(cum / total * secs); return `Scene ${String(i + 1).padStart(3, '0')} | ${clock(a)}~${clock(b)} | 「${o.chunks[i].replace(/\s+/g, ' ').slice(0, 14)}」\n${fullPrompt(job, x.en, x.chars, o.comps[i])}`; }).join('\n\n'));
  }
  if (o.meta) add('refs', '참고 영상', refSection(job, [['롱폼 제목', o.meta.titles], ['쇼츠 제목', o.meta.shorts], ['썸네일', o.meta.thumbs]]));
  if (o.meta) add('own', '내가 채울 부분', `아래 세 곳은 AI가 대신 쓰지 않았습니다. 직접 쓰거나 녹음해 넣어 주세요.\n\n${o.meta.own.map((x, i) => `${i + 1}. ${x.where}\n   ${x.what}`).join('\n\n')}`);
  if (o.facts) add('facts', '사실 확인', factText(o));
  if (o.plan) add('used', '사용 목록', `${job.arc ? `틀: ${job.arc.name} / 후킹: ${job.hook?.name} / 결말: ${job.ending} / ` : ''}${o.plan.used}`);
  return out;
}

const factText = o => `${o.searched ? '' : '실시간 검색 없이 정리한 내용입니다. 올리기 전에 모든 항목을 직접 확인해 주세요.\n\n'}${o.facts.map(x => `□ ${x.claim}\n   근거: ${x.source}`).join('\n')}${o.sources?.length ? `\n\n[검색 출처]\n${o.sources.map(x => `${x.title}: ${x.uri}`).join('\n')}` : ''}`;
// ---------- 복사해서 쓰는 방식 (API 키 없이) ----------
function chatPrompts({ guide, topic, refs, history, material, titleMode, over, fmt }) {
  const g = readGuide(guide, fmt), s = withSpec(g.spec, over), short = g.fmt === 'short', half = Math.ceil(s.scenes / 20);
  const rf = refs.length ? `\n\n[방금 유튜브에서 조사한 참고 영상]\n번호 | 제목 | 구독자 | 조회수 | 구독자 대비 배수\n${refs.map(refLine).join('\n')}\n제목과 썸네일 문구는 반드시 이 목록을 바탕으로 만들고 번호를 적어 주세요. ${TITLE_RULE[titleMode]}`
    : `\n\n[유튜브 조사] 웹 검색으로 지침서에 적힌 검색어에 맞는 최근 유튜브 ${short ? '쇼츠' : '영상'} 가운데 구독자 대비 조회수가 높은 영상을 10개 찾아 제목, 구독자, 조회수, 주소를 먼저 표로 보여 주세요. 찾지 못한 수치는 지어내지 말고 비워 두세요.`;
  const whole = `${guideBody(guide)}\n\n[이번 편 주제]\n${topic}\n\n${specLine(s)}\n\n[이전 사용 목록]\n${history || '없음'}${material ? `\n\n[제작자 자료]\n${material}` : ''}${rf}`;
  if (short) return [['지침서와 주제 전달', `${whole}\n\n지침서의 최종 출력 형식대로 처음부터 끝까지 한 번에 완성해 주세요.`], ['끊겼을 때만', '계속'], ['마지막 점검', `각 화가 ${s.cuts}장면, 이미지 ${s.cuts}장인지, 시나리오와 나레이션 대본과 통합 대본의 문구가 같은지, 고정 멘트가 마지막 줄인지 확인하고 틀린 부분만 고쳐 다시 써 주세요.`]];
  const list = [
    ['지침서와 주제 전달', `${whole}\n\n이제부터 단계별로 요청하겠습니다. 먼저 이번 편에 쓸 이야기 틀, 후킹 방식, 결말을 고르고 구간별 줄거리와 [COMMON STYLE], [CHARACTER SHEET]만 써 주세요.`]];
  const parts = Math.max(2, Math.ceil(s.chars / 5000));
  for (let i = 0; i < parts; i++) list.push([`본편 대본 ${i + 1}/${parts}`, `본편 대본을 ${parts}번에 나누어 씁니다. 이번은 ${i + 1}번째이고 공백 포함 약 ${num(Math.round(s.chars / parts))}자입니다. ${i ? '앞 대본에 바로 이어 쓰고 되풀이하지 마세요.' : '본편 첫 문장 규칙으로 시작해 주세요.'} ${i === parts - 1 ? '마지막 인사까지 끝내 주세요.' : '아직 끝맺지 마세요.'}`]);
  list.push(['후킹 대본과 씬', `지금까지 쓴 본편의 실제 장면으로 지침서의 후킹 대본과 씬 설계 ${s.hookScenes}개, 프롬프트 ${s.hookScenes}개를 써 주세요.`]);
  list.push(['제목·썸네일·설명·태그', `지침서 6~9장대로 제목 ${s.titles}개와 쇼츠 제목 3개, 썸네일 문구 ${s.thumbs}개와 이미지 프롬프트, 설명란, 태그 30개를 써 주세요. 제목과 썸네일 문구마다 참고 영상 번호를 적어 주세요.`]);
  for (let i = 0; i < half; i++) list.push([`이미지 프롬프트 ${i * 20 + 1}~${Math.min(s.scenes, i * 20 + 20)}`, `본편 이미지 프롬프트 Scene ${i * 20 + 1}번부터 ${Math.min(s.scenes, i * 20 + 20)}번까지 써 주세요. 전체는 ${s.scenes}개이고 대본 전체에 고르게 나눕니다. 인물 문구와 [COMMON STYLE]을 줄이지 말고 매번 전부 넣어 주세요.`]);
  list.push(['마무리', `제작자가 직접 채울 부분 세 군데${g.kind === 'fact' ? ', 사실 확인 목록' : ''}, 이번 편 사용 목록 한 줄을 써 주세요.`]);
  return list;
}
