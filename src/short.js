// ---------- 숏폼 제작 ----------
const spoken = x => x.blocks.join(' ').replace(/\s+/g, ' ').trim();
const sheetPrompt = (job, c) => `Character reference sheet, the same character shown side by side in five views: front full body, 45-degree full body, side profile full body, back full body, and face close-up. ${c.sheet.trim().replace(/\.$/, '')}. Identical face, body, hair, clothing, marks and props in all views. ${job.style.replace(/,?\s*vertical 9:16 composition/, '')}. Bright plain solid light background, even soft lighting, clean line art, no text, no watermark.`;

async function shortStep(job, step, n, { base, call, refs, onWait }) {
  const o = job.out, sp = job.spec, E = sp.eps, role = i => roleOf(i, E), fic = job.kind === 'fiction';
  const design = () => `전체 설계:\n${JSON.stringify(o.plan)}`;
  if (step === 'plan') {
    const flow = job.arc ? `이번 이야기 흐름: ${job.arc.name}\n${Array.from({ length: E }, (_, i) => `${i + 1}화: ${E === 1 ? job.arc.first + ' → ' + job.arc.last : job.arc[role(i)]}`).join('\n')}\n마무리 방식: ${job.ending || '자유'}` : '지침서의 흐름을 따릅니다.';
    const ask = `${base}\n${flow}\n\n쇼츠 ${E}화의 설계를 만듭니다.\n- title: 결과물 제목 한 줄\n- contrast: 이야기에서 실제로 성립하는 대조 키워드 정확히 2개\n- characters: 핵심 인물(또는 대상) 최대 ${sp.people}명. key는 이름(옷이나 나이가 바뀌면 이름_때), name은 이름, ko는 나이·신분·관계·외형·흉터 위치·성격을 담은 한국어 소개 4~6문장, sheet는 이름과 정확한 나이로 시작해 얼굴형, 피부, 머리, 체형, 옷 색과 소재, 신발, 소품, 흉터 위치를 담은 영어 45~70단어\n- clues: 앞에서 심고 마지막에 회수할 단서 2~3개\n- episodes: 정확히 ${E}개. summary는 그 화의 사건 4~6문장, question은 그 화 마지막 질문\n- ${E > 1 ? '뒤 화는 앞 화 마지막 장면 바로 다음 순간에서 시작하고, 앞 화 질문은 다음 화에서 답합니다.' : '한 편 안에서 완결합니다.'}\n- used: 다음 편에서 겹치지 않도록 적는 이번 편 사용 목록 한 줄`;
    const sch = obj({ title: str, contrast: arr(str), characters: arr(obj({ key: str, name: str, ko: str, sheet: str })), clues: arr(str), episodes: arr(obj({ summary: str, question: str })), used: str });
    let d = (await call(ask, sch)).data;
    if (d.episodes.length !== E) { onWait?.('화 수를 다시 맞춥니다'); d = (await call(`${ask}\n\nepisodes는 반드시 ${E}개여야 합니다.`, sch)).data; }
    if (d.episodes.length !== E) throw new Error(`${E}화로 나뉘지 않았습니다. "이어서 만들기"를 눌러 주세요.`);
    d.characters = d.characters.slice(0, sp.people + 3); o.plan = d;
  } else if (step.startsWith('eps')) {
    const before = o.eps.slice(0, n).map((_, i) => `${i + 1}화 대본:\n${epScript(job, i)}`).join('\n\n'), last = n === E - 1;
    const ask = `${base}\n${design()}\n\n${before ? before + '\n\n' : ''}지금은 ${n + 1}화만 씁니다.\n줄거리: ${o.plan.episodes[n].summary}\n${n === 0 && job.hook ? `첫 장면 방식: ${job.hook.name} - ${job.hook.rule}\n` : ''}- scenes는 정확히 ${sp.cuts}개입니다. 시간은 ${Array.from({ length: sp.cuts }, (_, i) => `${i + 1}번 ${span(sp, i)}`).join(', ')}이며 나레이션 길이도 이 시간에 맞춥니다.\n- blocks: 그 장면의 나레이션. 한 호흡 묶음이 항목 하나이고, 묶음 안에서 자연스럽게 끊기는 곳은 줄바꿈 문자로 나눕니다. 대사는 누가 말했는지 서술로 밝힙니다.\n- ${n + 1}화 전체 나레이션은 공백 포함 ${sp.min}~${sp.max}자입니다.\n- screen, action, emotion, camera: 한국어 씬 설명. 나레이션과 정확히 맞아야 합니다.\n- ${n ? '직전 화 마지막 장면 바로 다음 순간부터 시작하고 첫 1~2문장에 새로운 대조를 보여 줍니다.' : '첫 1~2문장에 대조되는 두 사실을 드러냅니다.'}\n- 마지막 장면의 마지막 묶음은 ${last ? '모든 의문을 해결한 뒤의 성찰형 질문' : `작은 사건을 마무리한 뒤 던지는 구체적인 질문(${o.plan.episodes[n].question})`}입니다.\n- 구독 안내 멘트는 프로그램이 붙이므로 쓰지 않습니다.`;
    const sch = obj({ scenes: arr(obj({ screen: str, action: str, emotion: str, camera: str, blocks: arr(str) })) }), size = d => d.scenes.reduce((a, x) => a + spoken(x).length + 1, 0), ok = d => d.scenes.length === sp.cuts && d.scenes.every(x => x.blocks.length);
    let d = (await call(ask, sch)).data;
    if (!ok(d) || size(d) < sp.min * .85 || size(d) > sp.max * 1.15) { onWait?.('길이를 다시 맞춥니다'); const r = (await call(`${ask}\n\n앞선 답은 장면 ${d.scenes.length}개, ${size(d)}자였습니다. 반드시 장면 ${sp.cuts}개, ${sp.min}~${sp.max}자로 맞춰 주세요.`, sch)).data; if (ok(r)) d = r; }
    if (!ok(d)) throw new Error(`${n + 1}화 장면이 ${sp.cuts}개로 나오지 않았습니다. "이어서 만들기"를 눌러 주세요.`);
    o.eps[n] = d;
  } else if (step === 'metaS') {
    const thumbs = []; if (MODE.server) for (const [i, r] of job.refs.slice(0, 6).entries()) if (r.id) { const p = await thumbPart(r.id).catch(() => null); if (p) thumbs.push({ text: `R${i + 1}의 실제 썸네일:` }, p); }
    const item = arr(obj({ ref: { type: 'INTEGER' }, text: str }));
    const ask = `대조 키워드: ${o.plan.contrast.join(' / ')}\n${o.eps.map((_, i) => `${i + 1}화 대본:\n${epScript(job, i)}`).join('\n\n')}\n\n지금 유튜브에서 구독자 대비 조회수가 높은 실제 쇼츠:\n${refs}\n\nepisodes를 정확히 ${E}개 만듭니다.\n- titles: 각 화 ${sp.titles}개. 제목을 새로 지어내지 말고 반드시 위 실제 제목을 바탕으로 만듭니다. ${TITLE_RULE[job.titleMode]} ref에는 바탕이 된 번호(숫자만)를 적습니다. 지침서의 대조 키워드 규칙을 지키고 그 화의 사실만 씁니다.\n- thumbs: 각 화 ${sp.thumbs}개, 8~16자. ${thumbs.length ? '첨부한 실제 썸네일의 글자 수와 말의 구조를 따릅니다.' : '참고 영상의 썸네일 글자나 제목 핵심 구절의 구조를 따릅니다.'} ref를 적습니다.\n- description: 그 화 설명 본문 3~5문장. 해시태그는 쓰지 않습니다.\n- hashtags: 그 화에 맞는 10개. #와 공백 없이\n- keywords: 그 화에 실제로 나온 인물, 사건, 장소, 소품 10개\n- 결말은 공개하지 않습니다.`;
    const r = await call(ask, obj({ episodes: arr(obj({ titles: item, thumbs: item, description: str, hashtags: arr(str), keywords: arr(str) })) }), { parts: thumbs });
    if (r.data.episodes.length < E) throw new Error('일부 화의 제목이 빠졌습니다. "이어서 만들기"를 눌러 주세요.');
    o.meta = r.data;
  } else if (step.startsWith('img')) {
    const all = o.eps.flatMap((e, i) => e.scenes.map((x, k) => ({ no: i * sp.cuts + k + 1, screen: x.screen, action: x.action, emotion: x.emotion, camera: x.camera }))), part = all.slice(n * 20, n * 20 + 20), got = {};
    const ask = `인물: ${JSON.stringify(o.plan.characters.map(c => [c.key, c.ko]))}\n\n아래 장면마다 세로 이미지 장면을 영어로 만듭니다.\n${JSON.stringify(part)}\n\n- 장면마다 하나씩, 정확히 ${part.length}개. no를 그대로 씁니다.\n- en: 장소, 계절, 시간, 빛, 인물의 행동과 표정, 사물, 카메라 구도를 영어 3~4문장으로 자세히. 인물은 영어 이름으로 부르고 외형은 프로그램이 붙이므로 쓰지 않습니다.\n- chars: 나오는 인물의 key. 옷이나 나이가 바뀐 때에 맞는 key를 고릅니다.\n- 이름 없는 단역은 나이와 옷을 en에 짧게 적습니다.\n- 읽히는 글자를 넣지 않고, 밤 장면도 얼굴이 또렷하게 보이게 합니다.`;
    for (let t = 0; t < 2; t++) { const r = await call(ask + (t ? `\n\n빠진 번호: ${part.filter(x => !got[x.no]).map(x => x.no).join(', ')}` : ''), obj({ scenes: arr(obj({ no: { type: 'INTEGER' }, en: str, chars: arr(str) })) }), { light: true, noGuide: true }); for (const x of r.data.scenes) if (x.en) got[x.no] ||= x; if (part.every(x => got[x.no])) break; onWait?.('빠진 장면을 채웁니다'); }
    if (!part.every(x => got[x.no])) throw new Error('일부 이미지가 빠졌습니다. "이어서 만들기"를 눌러 주세요.');
    part.forEach(x => { o.imgs[x.no - 1] = { en: got[x.no].en, chars: got[x.no].chars }; });
  }
}

function shortSections(job) {
  const o = job.out, sp = job.spec, out = [], add = (id, title, text) => out.push({ id, title, text }), nums = xs => xs.map((x, i) => `${i + 1}. ${x}`).join('\n');
  if (o.plan) add('chars', '캐릭터', `쇼츠 콘텐츠\n대조 키워드: ${o.plan.contrast.map(x => `'${x}'`).join(' vs ')}\n\n공통 캐릭터 이미지 프롬프트\n\n${o.plan.characters.map((c, i) => `${i + 1}. ${c.key.includes('_') ? c.key.replace('_', ' · ') : c.name}\n${c.ko}\n\n${sheetPrompt(job, c)}`).join('\n\n')}`);
  o.eps.forEach((e, i) => {
    const m = o.meta?.episodes[i], k = i + 1, img = o.imgs.slice(i * sp.cuts, k * sp.cuts).filter(Boolean), tag = m && [...new Set(m.hashtags.map(x => x.replace(/[#\s,]/g, '')).filter(Boolean))].slice(0, 10), kw = m && [...new Set(m.keywords.map(x => x.replace(/[#,]/g, '').trim()).filter(Boolean))].slice(0, 10);
    add('ep' + i, `${k}화`, `${k}화\n\n${m ? `1. ${k}화 제목 후보\n${nums(m.titles.map(x => x.text))}\n\n2. ${k}화 썸네일 문구\n${nums(m.thumbs.map(x => x.text))}\n\n3. ${k}화 설명란\n${m.description.trim()}\n\n${tag.map(x => '#' + x).join(' ')}\n\n4. ${k}화 해시태그란 (검색 키워드)\n${kw.join(', ')}\n\n` : ''}5. ${k}화 ${sp.sec}초 쇼츠 시나리오\n\n${e.scenes.map((x, j) => `Scene ${j + 1} | ${span(sp, j)}\n화면: ${x.screen}\n\n행동: ${x.action}\n\n표정과 감정: ${x.emotion}\n\n카메라 연출: ${x.camera}\n\n나레이션: ${spoken(x)}${j === sp.cuts - 1 ? ' ' + lastCta(job, i) : ''}`).join('\n\n')}\n\n6. ${k}화 ${sp.sec}초 나레이션 대본\n\n${epScript(job, i)}${img.length === sp.cuts ? `\n\n7. ${k}화 이미지 프롬프트 ${sp.cuts}장\n\n${img.map((x, j) => `Shorts Image ${String(j + 1).padStart(2, '0')}\n${fullPrompt(job, x.en, x.chars)}`).join('\n\n')}` : ''}`);
  });
  if (o.eps.length === sp.eps) add('script', '통합 낭독 대본', `${sp.eps > 1 ? `1~${sp.eps}화 ` : ''}통합 낭독 대본\n\n${o.eps.map((_, i) => `${i + 1}화\n\n${epScript(job, i)}`).join('\n\n\n')}`);
  if (o.meta) add('refs', '참고 영상', refSection(job, o.meta.episodes.slice(0, sp.eps).flatMap((m, i) => [[`${i + 1}화 제목`, m.titles], [`${i + 1}화 썸네일`, m.thumbs]])));
  if (o.facts) add('facts', '사실 확인', factText(o));
  if (o.plan) add('used', '사용 목록', `이번 편 사용 목록: ${job.arc ? `흐름: ${job.arc.name} / 첫 장면: ${job.hook?.name} / 마무리: ${job.ending} / ` : ''}${o.plan.used}`);
  return out;
}
