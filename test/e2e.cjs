// 가짜 응답으로 전체 흐름을 확인: NODE 환경에 playwright 필요
const { chromium } = require('playwright'), fs = require('fs'), assert = require('assert'), path = require('path');
const shots = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), errs = [], log = { main: 0, lite: 0 };
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let quota = true, lastMeta = '', scenePrompts = [];
  await p.route(/fonts\.g|ytimg/, r => r.abort());
  await p.route(/googleapis\.com\/youtube/, r => { const u = r.request().url(); const ids = Array.from({ length: 12 }, (_, i) => `vid${String(i).padStart(8, '0')}`);
    r.fulfill({ json: u.includes('/search') ? { items: ids.map(i => ({ id: { videoId: i } })) } : u.includes('/videos') ? { items: ids.map((i, n) => ({ id: i, snippet: { title: n === 11 ? 'English only' : `빈 지게를 지고 고개를 넘던 아버지 ${n} <b>x</b>`, channelTitle: '채널' + n, channelId: 'c' + n, publishedAt: '2026-11-02T00:00:00Z' }, statistics: { viewCount: String(50000 + n * 9000) }, contentDetails: { duration: 'PT1H2M3S' } })) } : { items: ids.map((_, n) => ({ id: 'c' + n, statistics: { subscriberCount: String(1000 * (n + 1)) } })) } }); });
  await p.route(/generativelanguage/, r => {
    const q = JSON.parse(r.request().postData()), lite = r.request().url().includes('lite'), t = q.contents[0].parts[0].text; log[lite ? 'lite' : 'main']++;
    const ok = x => r.fulfill({ json: { candidates: [{ content: { parts: [{ text: typeof x === 'string' ? x : JSON.stringify(x) }] }, finishReason: 'STOP' }] } });
    if (q.tools) return r.fulfill({ status: 429, json: { error: { message: 'no grounding' } } });
    const sc = q.generationConfig.responseSchema?.properties;
    if (!sc) { if (/2번 구간만/.test(t) && quota) { quota = false; return r.fulfill({ status: 429, json: { error: { message: 'q', details: [{ quotaId: 'GenerateRequestsPerDay' }] } } }); }
      const n = +(t.match(/공백 포함 (\d+)자/)?.[1] || 500); return ok('늙은 뱃사공은 말없이 노를 저었습니다. '.repeat(Math.ceil(n / 22)).slice(0, n)); }
    if (sc.outline) return ok({ logline: 'l', coreLine: 'c', secret: 's', objects: ['o'], characters: [{ key: '사공', ko: '주인공', sheet: 'SHEET-A 70-year-old man' }, { key: '아이', ko: '아이', sheet: 'SHEET-B child' }], outline: Array(+t.match(/정확히 (\d+)개 구간/)[1]).fill('줄거리'), used: '사공 사용됨' });
    if (sc.pieces) return ok({ pieces: Array.from({ length: +t.match(/정확히 (\d+)개/)[1] }, () => ({ narration: '노인은 배를 돌리지 않았습니다. 모두가 손가락질했습니다.', source: 's', screen: 's', action: 'a', emotion: 'e', camera: 'c', en: 'The old boatman rows.', chars: ['사공'] })) });
    if (sc.titles) { lastMeta = t; return ok({ titles: Array(10).fill(0).map((_, i) => ({ ref: 1 + i % 3, text: i ? '새 제목 ' + i : '빈 지게를 지고 고개를 넘던 아버지 0 b x b' })), shorts: [{ ref: 1, text: '쇼츠' }], thumbs: [{ ref: 2, text: '가 / 나' }], thumbEn: 'Old man', thumbChars: ['사공'], description: '설명 #야담', tags: Array.from({ length: 30 }, (_, i) => '태그' + i), own: [{ where: 'w', what: 'x' }] }); }
    if (sc.scenes) { scenePrompts.push(t); const nos = [...t.matchAll(/"no":(\d+)/g)].map(m => +m[1]); return ok({ scenes: nos.map(no => ({ no, en: 'He rows at dawn.', chars: ['사공', '아이'] })) }); }
    if (sc.facts) return ok({ facts: [{ claim: 'c', source: '확인 필요' }] });
    ok({ ideas: ['하나', '둘'] });
  });
  await p.goto('file://' + path.resolve(__dirname, '../docs/index.html')); const snap = async n => shots && p.screenshot({ path: `${shots}/${n}.png` });
  await snap('home');
  await p.click('header >> text=설정'); await p.fill('[data-key=gemini]', 'k'); await p.fill('[data-key=youtube]', 'y'); await p.click('text=완료');
  await p.click('.door >> nth=0'); await p.click('[data-genre=folk]'); await snap('genre'); await p.click('[data-next]');
  for (let i = 1; i <= 6; i++) {
    if (i === 3) { await p.click('[data-q=minutes] [data-v="20"]'); await p.fill('[data-own=scenes] input', '45'); await p.click('[data-own=scenes] button'); await p.click('[data-q=hookSec] [data-v="30"]'); await p.click('[data-q=hookScenes] [data-v="5"]'); await snap('amount'); }
    if (i === 6) { await p.fill('[data-f=channel]', '달빛방'); await p.fill('[data-f=view]', '뒷정리한 사람'); }
    await p.click('[data-random]'); if (i === 1) await snap('material'); await p.click('[data-next]');
  }
  await p.click('#lookup .main'); await p.waitForSelector('.vid'); assert.equal(await p.locator('.vid').count(), 11); assert(!(await p.locator('.vid b b').count()));
  for (let i = 0; i < 3; i++) await p.click(`[data-vid="${i}"]`); await snap('research'); await p.click('[data-next]');
  p.setDefaultTimeout(5000); if (await p.locator('.todo').count()) throw new Error(await p.textContent('.todo'));
  const gt = await p.inputValue('#guideText'); assert(gt.includes('본편 씬 45개') && gt.includes('달빛방') && gt.includes('R3 |') && !/undefined|NaN/.test(gt)); await snap('finish'); if (shots) fs.writeFileSync(shots + '/guide.txt', gt);
  await p.click('[data-save]'); await p.fill('[data-f=topic]', '안개 낀 나루의 늙은 뱃사공'); await p.fill('[data-over=scenes]', '41'); await p.press('[data-over=scenes]', 'Tab'); await snap('studio');
  await p.click('[data-way=chat]'); await p.click('[data-chat]'); assert(await p.locator('.chat li').count() > 5); assert((await p.locator('.chat pre').first().textContent()).includes('본편 이미지 41장'));
  await p.click('[data-way=auto]'); await p.click('[data-start]'); await p.waitForSelector('text=가벼운 모델로 계속'); await snap('limit');
  await p.reload(); await p.click('header >> text=2단계'); await p.click('[data-resume]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 });
  const J = await p.evaluate(() => JSON.parse(localStorage['gm.job'])); assert.equal(J.out.scenes.length, 41); assert.equal(J.out.hook.length, 5); assert(lastMeta.includes('빈 지게를'));
  await p.click('[data-tab=scenes]'); const s = await p.textContent('.result pre'); assert.equal(s.match(/^Scene \d+/gm).length, 41); assert(s.includes('Scene 001 | 00:30~') && /Scene 041 \| \d+:\d+~20:30/.test(s) && s.includes('SHEET-A')); assert(await p.locator('.check .bad').count() === 1); await p.evaluate(() => scrollTo(0, 0)); await snap('result');
  assert((await p.evaluate(() => JSON.parse(localStorage['gm.guides'])[0].history)).length === 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-dljob]')]); console.log(dl.suggestedFilename()); assert((await dl.path()) && dl.suggestedFilename().endsWith('.txt'));
  // 사실 장르, 이미 있는 지침서 붙여넣기
  await p.click('[data-new]'); await p.setInputFiles('#guideFile', { name: 'g.txt', mimeType: 'text/plain', buffer: Buffer.from('역사 지침\n본편: 공백 포함 2,800~3,200자\n[본편 씬 12개]') });
  await p.waitForFunction(() => document.querySelector('[data-over=scenes]')?.value === '12'); await p.fill('[data-f=topic]', '어느 전투'); 
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p.fill('#manual [name=title]', '제목' + i); await p.fill('#manual [name=subs]', '100'); await p.fill('#manual [name=views]', '9000'); await p.click('#manual button'); }
  await p.click('[data-start]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 }); await p.click('[data-tab=facts]'); assert((await p.textContent('.result pre')).includes('실시간 검색 없이'));
  await p.setViewportSize({ width: 390, height: 844 });
  for (const v of ['home', 'wizard', 'studio', 'settings']) { await p.click(`header [data-go=${v}]`); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(o <= 0, v + ' 가로 넘침 ' + o); await snap('m-' + v); }
  assert.deepEqual(errs, []); console.log('e2e ok', log); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
