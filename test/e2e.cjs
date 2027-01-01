// 가짜 응답으로 전체 흐름을 확인: NODE 환경에 playwright 필요
const { chromium } = require('playwright'), fs = require('fs'), assert = require('assert'), path = require('path');
const shots = process.argv[2], origShort = process.argv[3];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), errs = [], log = { main: 0, lite: 0 };
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const u0 = { short: false }; let quota = true, lastMeta = '', shortPlan = '', scenePrompts = [];
  await p.route(/fonts\.g|ytimg/, r => r.abort());
  await p.route(/googleapis\.com\/youtube/, r => { if (r.request().headers()['x-goog-api-key'] !== 'y') return r.fulfill({ status: 400, json: { error: { message: 'bad key' } } }); const u = r.request().url(); if (u.includes('/search')) u0.short = u.includes('videoDuration=short'); const ids = Array.from({ length: 12 }, (_, i) => `vid${String(i).padStart(8, '0')}`);
    r.fulfill({ json: u.includes('/search') ? { items: ids.map(i => ({ id: { videoId: i } })) } : u.includes('/videos') ? { items: ids.map((i, n) => ({ id: i, snippet: { title: n === 11 ? 'English only' : `빈 지게를 지고 고개를 넘던 아버지 ${n} <b>x</b>`, channelTitle: '채널' + n, channelId: 'c' + n, publishedAt: '2026-11-02T00:00:00Z' }, statistics: { viewCount: String(50000 + n * 9000) }, contentDetails: { duration: u0.short ? (n === 10 ? 'PT9M' : 'PT50S') : 'PT1H2M3S' } })) } : { items: ids.map((_, n) => ({ id: 'c' + n, statistics: { subscriberCount: String(1000 * (n + 1)) } })) } }); });
  await p.route(/generativelanguage/, r => {
    if (r.request().headers()['x-goog-api-key'] !== 'k') return r.fulfill({ status: 400, json: { error: { message: 'API key not valid. Please pass a valid API key.', details: [{ reason: 'API_KEY_INVALID' }] } } });
    if (r.request().method() === 'GET') return r.fulfill({ json: { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } });
    const q = JSON.parse(r.request().postData()), lite = r.request().url().includes('lite'), t = q.contents[0].parts[0].text; log[lite ? 'lite' : 'main']++;
    const ok = x => r.fulfill({ json: { candidates: [{ content: { parts: [{ text: typeof x === 'string' ? x : JSON.stringify(x) }] }, finishReason: 'STOP' }] } });
    if (q.tools) return r.fulfill({ status: 429, json: { error: { message: 'no grounding' } } });
    const sc = q.generationConfig.responseSchema?.properties;
    if (!sc) { if (/2번 구간만/.test(t) && quota) { quota = false; return r.fulfill({ status: 429, json: { error: { message: 'q', details: [{ quotaId: 'GenerateRequestsPerDay' }] } } }); }
      const n = +(t.match(/공백 포함 (\d+)자/)?.[1] || 500); return ok('늙은 뱃사공은 말없이 노를 저었습니다. '.repeat(Math.ceil(n / 22)).slice(0, n)); }
    if (sc.contrast) { shortPlan = t; return ok({ title: '쇼츠 제목 줄', contrast: ['종부', '장수'], characters: [{ key: '연이', name: '연이', ko: '24세 며느리입니다.', sheet: '24-year-old Korean woman Yeoni, SHEET-Y' }], clues: ['누룩 틀'], episodes: Array.from({ length: +t.match(/정확히 (\d+)개\. summary/)[1] }, () => ({ summary: '줄거리', question: '누구였을까요?' })), used: '연이 사용됨' }); }
    if (sc.scenes && sc.scenes.items.properties.blocks) { const n = +t.match(/scenes는 정확히 (\d+)개/)[1], ep = t.match(/지금은 (\d+)화만/)[1]; return ok({ scenes: Array.from({ length: n }, (_, i) => ({ screen: '마당', action: '걷는다', emotion: '놀람', camera: '줌인', blocks: [`${ep}화 ${i + 1}장면에서 며느리는\n낡은 누룩 틀을 끌어안았습니다.`, '아무도 그 까닭을 묻지 않았습니다.'] })) }); }
    if (sc.episodes) return ok({ episodes: Array.from({ length: +t.match(/정확히 (\d+)개 만듭니다/)[1] }, () => ({ titles: [1, 2, 3].map(i => ({ ref: i, text: '대조 제목 ' + i })), thumbs: [1, 2, 3].map(i => ({ ref: i, text: '문구 ' + i })), description: '설명 본문', hashtags: Array.from({ length: 10 }, (_, i) => '#태그' + i), keywords: Array.from({ length: 10 }, (_, i) => '낱말' + i) })) });
    if (sc.outline) return ok({ logline: 'l', coreLine: 'c', secret: 's', objects: ['o'], characters: [{ key: '사공', ko: '주인공', sheet: 'SHEET-A 70-year-old man' }, { key: '아이', ko: '아이', sheet: 'SHEET-B child' }], outline: Array(+t.match(/정확히 (\d+)개 구간/)[1]).fill('줄거리'), used: '사공 사용됨' });
    if (sc.pieces) return ok({ pieces: Array.from({ length: +t.match(/정확히 (\d+)개/)[1] }, () => ({ narration: '노인은 배를 돌리지 않았습니다. 모두가 손가락질했습니다.', source: 's', screen: 's', action: 'a', emotion: 'e', camera: 'c', en: 'The old boatman rows.', chars: ['사공'] })) });
    if (sc.titles) { lastMeta = t; return ok({ titles: Array(10).fill(0).map((_, i) => ({ ref: 1 + i % 3, text: i ? '새 제목 ' + i : '빈 지게를 지고 고개를 넘던 아버지 0 b x b' })), shorts: [{ ref: 1, text: '쇼츠' }], thumbs: [{ ref: 2, text: '가 / 나' }], thumbEn: 'Old man', thumbChars: ['사공'], description: '설명 #야담', tags: Array.from({ length: 30 }, (_, i) => '태그' + i), own: [{ where: 'w', what: 'x' }] }); }
    if (sc.scenes) { scenePrompts.push(t); const nos = [...t.matchAll(/"no":(\d+)/g)].map(m => +m[1]); return ok({ scenes: nos.map(no => ({ no, en: 'He rows at dawn.', chars: t.includes('연이') ? ['연이'] : ['사공', '아이'] })) }); }
    if (sc.facts) return ok({ facts: [{ claim: 'c', source: '확인 필요' }] });
    ok({ ideas: ['하나', '둘'] });
  });
  await p.goto('file://' + path.resolve(__dirname, '../docs/index.html')); const snap = async n => shots && p.screenshot({ path: `${shots}/${n}.png` });
  await snap('home');
  await p.click('header >> text=설정'); await p.fill('[data-key=gemini]', 'k'); await p.fill('[data-key=youtube]', 'y'); await p.click('[data-models]'); await p.waitForSelector('text=글 만들기도 됩니다'); await p.click('text=완료');
  await p.click('[data-fmt=long]'); await snap('hub'); await p.click('.door >> nth=0'); await p.click('[data-genre=folk]'); await snap('genre'); await p.click('[data-next]');
  assert.equal(await p.locator('.steps button').count(), 7); assert(!/이야기 재료|유튜브 조사/.test(await p.textContent('.steps')));
  for (let i = 1; i <= 5; i++) {
    if (i === 1) await p.fill('[data-f=idea]', '주인공은 늘 손으로 일한다');
    if (i === 2) { await p.click('[data-q=minutes] [data-v="20"]'); await p.fill('[data-own=scenes] input', '45'); await p.click('[data-own=scenes] button'); await p.click('[data-q=hookSec] [data-v="30"]'); await p.click('[data-q=hookScenes] [data-v="5"]'); await snap('amount'); }
    if (i === 5) { assert.equal(await p.locator('.page input').count(), 2); await p.fill('[data-f=channel]', '달빛방'); await p.fill('[data-own=outro] input', '{채널}에서 또 만나요'); await p.click('[data-own=outro] button'); await snap('channel'); }
    else await p.click('[data-random]');
    await p.click('[data-next]');
  }
  p.setDefaultTimeout(5000); if (await p.locator('.todo').count()) throw new Error(await p.textContent('.todo'));
  const gt = await p.inputValue('#guideText'); assert(gt.includes('본편 씬 45개') && gt.includes('달빛방') && gt.includes('주인공은 늘 손으로 일한다') && gt.includes('달빛방에서 또 만나요') && !/undefined|NaN/.test(gt)); await snap('finish'); if (shots) fs.writeFileSync(shots + '/guide.txt', gt);
  await p.click('[data-save]'); await p.click('#lookup .main'); await p.waitForSelector('.vid'); assert.equal(await p.locator('.vid').count(), 11); assert(!(await p.locator('.vid b b').count())); for (let i = 0; i < 3; i++) await p.click(`[data-vid="${i}"]`);
  await p.fill('[data-f=topic]', '안개 낀 나루의 늙은 뱃사공'); await p.fill('[data-over=scenes]', '41'); await p.press('[data-over=scenes]', 'Tab'); await snap('studio');
  await p.click('[data-way=chat]'); await p.click('[data-chat]'); assert(await p.locator('.chat li').count() > 5); assert((await p.locator('.chat pre').first().textContent()).includes('본편 이미지 41장'));
  await p.click('[data-way=auto]'); await p.click('[data-start]'); await p.waitForSelector('text=가벼운 모델로 계속'); await snap('limit');
  await p.reload(); await p.click('[data-fmt=long]'); await p.click('header >> text=제작 시나리오'); await p.click('[data-resume]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 });
  const J = await p.evaluate(() => JSON.parse(localStorage['gm.job.long'])); assert.equal(J.out.scenes.length, 41); assert.equal(J.out.hook.length, 5); assert(lastMeta.includes('빈 지게를'));
  await p.click('[data-tab=scenes]'); const s = await p.textContent('.result pre'); assert.equal(s.match(/^Scene \d+/gm).length, 41); assert(s.includes('Scene 001 | 00:30~') && /Scene 041 \| \d+:\d+~20:30/.test(s) && s.includes('SHEET-A')); assert(await p.locator('.check .bad').count() === 1); await p.evaluate(() => scrollTo(0, 0)); await snap('result');
  assert((await p.evaluate(() => JSON.parse(localStorage['gm.guides'])[0].history)).length === 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-dljob]')]); console.log(dl.suggestedFilename()); assert((await dl.path()) && dl.suggestedFilename().endsWith('.txt'));
  // 사실 장르, 이미 있는 지침서 붙여넣기
  await p.click('[data-new]'); await p.setInputFiles('#guideFile', { name: 'g.txt', mimeType: 'text/plain', buffer: Buffer.from('역사 지침\n본편: 공백 포함 2,800~3,200자\n[본편 씬 12개]') });
  await p.waitForFunction(() => document.querySelector('[data-over=scenes]')?.value === '12'); await p.fill('[data-f=topic]', '어느 전투'); 
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await p.fill('#manual [name=title]', '제목' + i); await p.fill('#manual [name=subs]', '100'); await p.fill('#manual [name=views]', '9000'); await p.click('#manual button'); }
  await p.click('[data-start]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 }); await p.click('[data-tab=facts]'); assert((await p.textContent('.result pre')).includes('실시간 검색 없이'));
  // 숏폼: 지침서 제작부터 참고 영상 자동 선택, TXT까지
  const text = async d => fs.readFileSync(await d.path(), 'utf8');
  await p.click('header [data-go=home]'); await p.click('[data-fmt=short]'); await p.click('.door >> nth=0'); await p.click('[data-genre=folk]'); await p.click('[data-next]');
  for (let i = 1; i <= 5; i++) { if (i === 5) await p.fill('[data-f=channel]', '별빛방'); await p.click('[data-random]'); await snap('s' + i); await p.click('[data-next]'); }
  const sg = await p.inputValue('#guideText'); assert(sg.includes('50초 쇼츠 3부작') && sg.includes('Scene 3 | 18~30초') && !/undefined|NaN/.test(sg)); if (shots) fs.writeFileSync(shots + '/guide-short.txt', sg);
  await p.click('[data-save]'); await p.fill('[data-f=topic]', '쫓겨난 종부'); await snap('s-studio');
  await p.click('[data-way=chat]'); await p.click('[data-chat]'); const [dc] = await Promise.all([p.waitForEvent('download'), p.click('[data-dlchat]')]); assert((await text(dc)).includes('쫓겨난 종부')); await p.click('[data-way=auto]');
  await p.click('[data-start]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 }); await snap('s-result');
  const K = await p.evaluate(() => JSON.parse(localStorage['gm.job.short'])); assert.equal(K.refs.length, 10); assert(K.refs.every(r => r.sec <= 180)); assert.equal(K.out.imgs.length, 15);
  const [ds] = await Promise.all([p.waitForEvent('download'), p.click('[data-dljob]')]), T = await text(ds); if (shots) fs.writeFileSync(shots + '/short.txt', T);
  assert(T.startsWith('쇼츠 제목 줄\n\n쇼츠 콘텐츠\n대조 키워드:')); assert.equal(T.match(/^Shorts Image \d+$/gm).length, 15); assert.equal(T.match(/^Scene \d \| /gm).length, 15); assert(T.includes('1~3화 통합 낭독 대본') && T.includes('#태그0 #태그1') && !/undefined/.test(T));
  assert.equal(T.split('구독과 좋아요를 누르시면 다음 이야기가 계속 됩니다').length - 1, 6); assert.equal(T.match(/SHEET-Y/g).length, 16);
  // 롱폼 작업이 그대로 남아 있고, 숏폼 지침서를 롱폼 화면에 넣으면 숏폼으로 옮겨짐
  await p.click('header [data-go=home]'); await snap('home2'); await p.click('[data-fmt=long]'); await p.click('header [data-go=studio]'); assert((await p.textContent('h2')).includes('어느 전투'));
  if (origShort) { await p.click('[data-new]'); await p.setInputFiles('#guideFile', origShort); await p.waitForFunction(() => document.querySelector('[data-over=eps]')?.value === '3'); assert((await p.textContent('h2')).includes('숏폼')); assert.equal(await p.inputValue('[data-over=cuts]'), '5'); await p.fill('[data-f=topic]', '나루터의 아이'); await p.click('[data-start]'); await p.waitForSelector('text=모두 만들었습니다', { timeout: 20000 }); await p.click('[data-tab=script]'); assert((await p.textContent('.result pre')).endsWith('구독과 좋아요를 누르시면 집안이 평안해 지실겁니다')); await p.click('[data-new]'); }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const v of ['hub', 'wizard', 'studio', 'settings', 'home']) { await p.click(`header [data-go=${v}]`); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(o <= 0, v + ' 가로 넘침 ' + o); await snap('m-' + v); }
  assert.deepEqual(errs, []); console.log('e2e ok', log); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
