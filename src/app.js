const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('gm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('gm.' + k, JSON.stringify(v)); return true; } catch { toast('브라우저 저장 공간이 부족합니다. 결과를 파일로 받아 두세요.'); return false; } } };
const keys = Object.assign({ gemini: '', youtube: '', model: 'gemini-flash-latest', lite: 'gemini-flash-lite-latest' }, store.get('keys', {}));
let view = 'home', step = 0, draft = store.get('draft', null) || newDraft(), guides = store.get('guides', []), job = store.get('job', null), running = false, tab = '', note = '';
let studio = Object.assign({ guideId: '', text: '', topic: '', material: '', history: '', titleMode: 'structure', refs: [], over: {}, way: 'auto', chat: false }, store.get('studio', {}));
const look = { q: '', months: 6, duration: 'long', minViews: 10000, list: null, msg: '', busy: false };
function newDraft() { return { titleMode: 'structure', refs: [], minutes: [30], scenes: [80], hookSec: [60], hookScenes: [10], titles: [10], thumbs: [10], people: [5], useDev: [5] }; }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const save = () => { store.set('draft', draft); store.set('studio', studio); };

// ---------- 질문 정의 ----------
const STEPS = ['장르', '이야기 재료', '이야기 틀', '분량과 장수', '말투', '그림', '내 채널', '유튜브 조사', '완성'];
const kindOf = () => genreOf(draft)?.kind || 'fiction';
const plain = xs => xs.map(x => ({ v: String(x), name: String(x) })), objs = xs => xs.map(x => ({ v: x.id, name: x.name, desc: x.desc || x.rule || '' })), unit = (xs, u) => xs.map(x => ({ v: String(x), name: x + u }));
function questions(i) {
  const g = genreOf(draft), k = kindOf(), sp = specOf(draft);
  return [
    () => [],
    () => g.qs.map(x => ({ id: x.id, label: x.label, max: x.max, opts: plain(x.opts) })),
    () => [
      { id: 'arc', label: '이야기가 흘러가는 틀', max: 3, opts: objs(ARCS[k]), fixed: true, help: '영상마다 이 가운데 하나를 돌려 씁니다. 둘 이상 고르면 영상끼리 덜 닮습니다.' },
      { id: 'hook', label: '첫 장면으로 붙잡는 방법', max: 3, opts: objs(HOOKS[k]), fixed: true },
      { id: 'devices', label: '이야기에 넣을 장치', max: 12, opts: plain(DEVICES[k]), help: '넉넉히 골라 두고 영상마다 일부만 씁니다.' },
      { id: 'useDev', label: '영상 하나에 쓸 장치 수', max: 1, opts: unit(USEDEV, '개'), num: '개' },
      { id: 'ending', label: '마무리 방식', max: 3, opts: plain(ENDINGS[k]) }],
    () => [
      { id: 'minutes', label: '본편 길이', max: 1, opts: unit(MINUTES, '분'), num: '분', help: `지금 고른 길이는 대본 약 ${num(sp.chars)}자입니다.` },
      { id: 'scenes', label: '본편 이미지 수', max: 1, opts: unit(SCENES, '장'), num: '장', help: `이미지 한 장이 약 ${Math.round(sp.minutes * 60 / sp.scenes)}초 동안 보입니다.` },
      { id: 'hookSec', label: '첫머리 후킹 길이', max: 1, opts: unit(HOOKSEC, '초'), num: '초' },
      { id: 'hookScenes', label: '후킹 이미지 수', max: 1, opts: unit(HOOKSCENES, '장'), num: '장', help: `한 장이 약 ${Math.round(sp.hookSec / sp.hookScenes * 10) / 10}초 동안 보입니다.` },
      { id: 'people', label: k === 'fiction' ? '이름 있는 인물 수' : '반복해서 나오는 인물 수', max: 1, opts: unit(PEOPLE, '명 이하'), num: '명' },
      { id: 'titles', label: '제목 후보 수', max: 1, opts: unit(TITLES, '개'), num: '개' },
      { id: 'thumbs', label: '썸네일 문구 후보 수', max: 1, opts: unit(TITLES, '개'), num: '개' }],
    () => [
      { id: 'audience', label: '누가 듣나요', max: 2, opts: plain(AUDIENCE) }, { id: 'tone', label: '어떤 목소리로 들려줄까요', max: 2, opts: plain(TONES) },
      { id: 'sentence', label: '문장 흐름', max: 1, opts: plain(SENTENCES) }, { id: 'comment', label: '댓글로 무엇을 청할까요', max: 2, opts: plain(COMMENTS) }],
    () => [{ id: 'style', label: '그림체', max: 1, opts: objs(STYLES), fixed: true, help: '채널의 얼굴이 됩니다. 하나만 고르고 오래 쓰는 편이 좋습니다.' }, { id: 'palette', label: '색감', max: 1, opts: objs(PALETTES), fixed: true }],
    () => [
      { id: 'intro', label: '첫인사', max: 1, opts: plain(INTROS), fill: true }, { id: 'hookCta', label: '후킹 마지막 문장', max: 1, opts: plain(HOOK_CTA) }, { id: 'outro', label: '끝인사', max: 1, opts: plain(OUTROS), fill: true },
      { id: 'own', label: '내가 직접 보탤 것', max: 4, opts: plain(OWN), help: '유튜브 수익 심사는 사람이 더한 해석과 제작 과정을 봅니다. 꼭 실천할 수 있는 것을 고르세요.' }],
    () => [], () => []][i]();
}
const answered = id => (draft[id] || []).length > 0;
const missing = i => i === 0 ? (genreOf(draft) ? [] : ['장르']) : [...(genreOf(draft) ? questions(i).filter(x => !answered(x.id)).map(x => x.label) : ['장르']), ...(i === 6 && !draft.channel?.trim() ? ['채널 이름'] : []), ...(i === 6 && !draft.view?.trim() ? ['이 채널만의 시선'] : [])];
function question(x) {
  const val = draft[x.id] || [], known = x.opts.map(o => o.v), extra = val.filter(v => !known.includes(String(v)));
  const show = s => x.fill ? fillCh(s, draft) : s;
  return `<fieldset class="q" data-q="${x.id}" data-max="${x.max}"><legend>${esc(x.label)} <small>${x.max === 1 ? '하나 선택' : `${x.max}개까지`}</small></legend>${x.help ? `<p class="help">${esc(x.help)}</p>` : ''}
  <div class="opts${x.opts.some(o => o.desc) ? ' rich' : ''}">${x.opts.map(o => `<button type="button" class="opt" data-v="${esc(o.v)}" aria-pressed="${val.map(String).includes(o.v)}"><b>${esc(show(o.name))}</b>${o.desc ? `<span>${esc(o.desc)}</span>` : ''}</button>`).join('')}${extra.map(v => `<button type="button" class="opt mine" data-v="${esc(v)}" aria-pressed="true"><b>${esc(show(v))}${x.num || ''}</b></button>`).join('')}</div>
  ${x.fixed ? '' : `<form class="own" data-own="${x.id}"><input ${x.num ? 'type="number" min="1" max="400" inputmode="numeric"' : 'maxlength="120"'} aria-label="${esc(x.label)} 직접 입력" placeholder="${x.num ? '원하는 숫자' : '직접 입력'}"><button class="ghost">추가</button></form>`}</fieldset>`;
}
const field = (id, label, help, v, area) => `<label class="field"><b>${label}</b>${help ? `<span>${help}</span>` : ''}${area ? `<textarea data-f="${id}" rows="${area}">${esc(v)}</textarea>` : `<input data-f="${id}" value="${esc(v)}">`}</label>`;

// ---------- 유튜브 조사 화면 ----------
const scope = () => view === 'wizard' ? draft : studio;
function research_() {
  const s = scope(), sel = s.refs || [], can = MODE.server || keys.youtube;
  const sec = n => n >= 3600 ? `${Math.floor(n / 3600)}시간 ${Math.floor(n % 3600 / 60)}분` : `${Math.floor(n / 60)}분`;
  const pick = (id, xs) => `<select data-look="${id}" aria-label="${id}">${xs.map(([v, t]) => `<option value="${v}" ${String(look[id]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<section class="panel"><h3>지금 유튜브에서 통하는 제목과 썸네일</h3><p class="help">구독자 수에 비해 조회수가 높은 순서로 보여 드립니다. 여기서 고른 영상이 제목과 썸네일의 바탕이 됩니다.</p>
  ${can ? `<form id="lookup" class="row"><input id="lq" value="${esc(look.q)}" placeholder="검색어" aria-label="검색어">${pick('months', [[1, '최근 1개월'], [3, '최근 3개월'], [6, '최근 6개월'], [12, '최근 1년']])}${pick('duration', [['long', '20분 넘는 영상'], ['medium', '4~20분 영상'], ['any', '길이 상관없음']])}${pick('minViews', [[1000, '조회수 1천 이상'], [10000, '조회수 1만 이상'], [100000, '조회수 10만 이상']])}<button class="main" ${look.busy ? 'disabled' : ''}>${look.busy ? '찾는 중' : '찾기'}</button></form>`
    : `<div class="notice">자동으로 찾으려면 무료 유튜브 API 키가 필요합니다. <button class="link" data-go="settings">설정에서 키 넣기</button><br>키가 없어도 <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(look.q)}">유튜브에서 직접 검색</a>한 뒤 아래에 입력할 수 있습니다.</div>`}
  ${look.msg ? `<p class="warn" role="status">${esc(look.msg)}</p>` : ''}
  ${look.list?.length ? `<div class="vids">${look.list.slice(0, 30).map((v, i) => `<button type="button" class="vid" data-vid="${i}" aria-pressed="${sel.some(r => r.id === v.id)}"><img loading="lazy" alt="" src="${thumbUrl(esc(v.id))}"><em>${(v.views / v.subs).toFixed(1)}배</em><b>${esc(v.title)}</b><span>${esc(v.channel)} · 구독 ${num(v.subs)} · 조회 ${num(v.views)} · ${sec(v.sec)} · ${v.date}</span></button>`).join('')}</div>` : ''}
  <details ${can ? '' : 'open'}><summary>직접 입력</summary><form id="manual" class="grid"><input name="title" required placeholder="영상 제목" aria-label="영상 제목"><input name="url" placeholder="영상 주소 (선택)" aria-label="영상 주소"><input name="subs" required type="number" min="1" placeholder="구독자 수" aria-label="구독자 수"><input name="views" required type="number" min="1" placeholder="조회수" aria-label="조회수"><input name="thumbText" placeholder="썸네일에 적힌 글자" aria-label="썸네일에 적힌 글자"><button class="ghost">목록에 추가</button></form></details>
  <h4>고른 참고 영상 ${sel.length}개</h4>${sel.length ? `<ol class="refs">${sel.map((r, i) => `<li>${r.id ? `<img alt="" src="${thumbUrl(esc(r.id))}">` : ''}<div><b>${esc(r.title)}</b><span>구독 ${num(r.subs)} · 조회 ${num(r.views)} · ${(r.views / r.subs).toFixed(1)}배</span><input data-tt="${i}" value="${esc(r.thumbText)}" placeholder="썸네일에 적힌 글자를 옮겨 적으면 더 정확합니다" aria-label="썸네일 글자"></div><button class="link" data-unref="${i}" aria-label="${esc(r.title)} 빼기">빼기</button></li>`).join('')}</ol>` : '<p class="help">아직 고른 영상이 없습니다. 3개 이상, 서로 다른 채널에서 고르는 편이 좋습니다.</p>'}
  <fieldset class="q"><legend>제목에 적용하는 방법</legend><div class="opts rich"><button type="button" class="opt" data-tm="structure" aria-pressed="${s.titleMode !== 'near'}"><b>구조를 가져오기 (권장)</b><span>통하는 말의 순서와 길이는 그대로, 내용은 내 영상의 것으로 씁니다.</span></button><button type="button" class="opt" data-tm="near" aria-pressed="${s.titleMode === 'near'}"><b>표현까지 최대한 살리기</b><span>인물과 사물만 바꿉니다. 원래 제목과 많이 닮으면 표시해 드립니다.</span></button></div></fieldset></section>`;
}

// ---------- 화면 ----------
function home() {
  return `<section class="hero"><h1>내 채널만의<br>영상 지침서를 만듭니다</h1><p>질문에 답을 고르면 지침서가 나오고, 그 지침서로 제목부터 대본, 이미지 프롬프트까지 만들 수 있습니다.</p></section>
  <div class="doors"><button class="door" data-go="wizard"><i>1단계</i><b>지침서 만들기</b><span>${genreOf(draft) ? `만들던 ${esc(genreOf(draft).name)} 지침서가 있습니다. 이어서 합니다.` : '장르 16가지에서 시작합니다. 선택만으로 끝낼 수 있습니다.'}</span></button>
  <button class="door alt" data-go="studio"><i>2단계</i><b>영상 자료 만들기</b><span>${job ? `"${esc(job.topic.slice(0, 24))}" 작업이 저장되어 있습니다.` : '지침서가 이미 있다면 바로 여기로 오세요.'}</span></button></div>
  ${guides.length ? `<section class="panel"><h3>내 지침서</h3><ul class="lib">${guides.map(g => `<li><div><b>${esc(g.name)}</b><span>${esc(g.date)} · 만든 영상 ${(g.history || []).length}편</span></div><button class="ghost" data-use="${g.id}">영상 만들기</button><button class="link" data-dl="${g.id}">파일 받기</button><button class="link" data-del="${g.id}">지우기</button></li>`).join('')}</ul></section>` : ''}`;
}
function wizard() {
  const g = genreOf(draft), miss = missing(step);
  const nav = `<nav class="steps" aria-label="지침서 만드는 순서">${STEPS.map((s, i) => `<button data-step="${i}" ${i === step ? 'aria-current="step"' : ''} class="${i !== step && g && !missing(i).length && i < 7 ? 'ok' : ''}" ${i && !g ? 'disabled' : ''}>${s}</button>`).join('')}</nav>`;
  let body;
  if (step === 0) body = `<h2>어떤 이야기를 하고 싶으세요?</h2><div class="genres">${GENRES.map(x => `<button class="genre" data-genre="${x.id}" aria-pressed="${g?.id === x.id}"><b>${x.name}</b><span>${x.desc}</span></button>`).join('')}</div>${g ? `<div class="notice"><b>${g.name}에서 고정되는 것</b><ul>${g.fixed.map(f => `<li>${f}</li>`).join('')}</ul></div>` : ''}`;
  else if (step === 7) body = `<h2>유튜브 조사</h2>${research_()}`;
  else if (step === 8) body = finish();
  else body = `<h2>${STEPS[step]}</h2>${step === 6 ? `<div class="two">${field('channel', '채널 이름', '', draft.channel)}${field('about', '채널 한 줄 소개', '', draft.about)}</div>${field('view', '이 채널만의 시선', '같은 소재라도 나는 무엇을 중요하게 보는지 적어 주세요. 예: 이긴 사람보다 뒷정리를 한 사람에게 관심이 많다.', draft.view, 3)}` : ''}${questions(step).map(question).join('')}${step === 4 ? field('avoidWords', '이 채널에서 쓰지 않을 표현', '쉼표로 구분합니다. 비워 두어도 됩니다.', draft.avoidWords) : ''}<button class="ghost" data-random>비어 있는 질문 추천으로 채우기</button>`;
  return `${nav}<div class="page">${body}<footer class="foot">${step ? '<button class="ghost" data-prev>이전</button>' : '<span></span>'}${step < 8 ? `<span class="left" role="status">${miss.length ? `남은 질문: ${esc(miss.slice(0, 2).join(', '))}${miss.length > 2 ? ` 외 ${miss.length - 2}개` : ''}` : ''}</span><button class="main" data-next ${step === 0 && !g ? 'disabled' : ''}>다음</button>` : ''}</footer></div>`;
}
function finish() {
  const all = STEPS.slice(0, 7).map((s, i) => [s, missing(i), i]).filter(x => x[1].length);
  if (all.length) return `<h2>아직 답하지 않은 질문이 있습니다</h2><ul class="todo">${all.map(([s, m, i]) => `<li><button class="link" data-step="${i}">${s}</button> ${esc(m.join(', '))}</li>`).join('')}</ul>`;
  const cmp = [ORIGINAL, ...guides.filter(g => g.a && g.id !== draft.savedId)].map(g => ({ name: g.name, p: overlap(draft, g.a) })).sort((a, b) => b.p - a.p).slice(0, 4);
  const text = draft.edited || buildGuide(draft), saved = guides.some(g => g.id === draft.savedId);
  return `<h2>지침서가 완성되었습니다</h2><section class="panel"><h3>다른 지침서와 선택이 겹치는 정도</h3><div class="bars">${cmp.map(c => `<div><span>${esc(c.name)}</span><div class="bar"><i style="width:${c.p}%" class="${c.p >= 50 ? 'hi' : ''}"></i></div><b>${c.p}%</b></div>`).join('')}</div><p class="help">${cmp[0].p >= 50 ? '절반 넘게 겹칩니다. 이야기 틀, 후킹, 그림체를 바꿔 보세요.' : '고른 답이 얼마나 다른지만 비교한 값입니다.'} 수익 승인을 보장하는 점수가 아닙니다.</p></section>
  <label class="field"><b>지침서 내용</b><span>여기서 바로 고칠 수 있습니다.</span><textarea id="guideText" rows="22" spellcheck="false">${esc(text)}</textarea></label>${draft.edited ? '<button class="link" data-regen>고친 내용을 버리고 답변대로 다시 만들기</button>' : ''}
  <div class="acts"><button class="main" data-save>${saved ? '저장하고 영상 만들기' : '저장하고 2단계로'}</button><button class="ghost" data-dlguide>파일로 받기</button><button class="ghost" data-copyguide>복사</button><button class="link" data-fresh>새 지침서 시작</button></div>`;
}
const currentGuide = () => guides.find(g => g.id === studio.guideId)?.text || studio.text;
function studioView() {
  if (job && !studio.newOne) return jobView();
  const text = currentGuide(), g = text ? readGuide(text) : null;
  const sp = g && withSpec(g.spec, studio.over), N = (k, label, max) => `<label>${label}<input type="number" min="1" max="${max}" data-over="${k}" value="${sp[k]}"></label>`;
  return `<div class="page wide"><h2>영상 자료 만들기</h2>
  <section class="panel"><h3>지침서</h3><div class="row">${guides.length ? `<select id="pickGuide" aria-label="저장된 지침서"><option value="">저장된 지침서 고르기</option>${guides.map(x => `<option value="${x.id}" ${x.id === studio.guideId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}<label class="file ghost">지침서 파일 열기<input type="file" id="guideFile" accept=".txt,.md,text/plain"></label></div>
  <details ${text ? '' : 'open'}><summary>${text ? '지침서 내용 보기' : '또는 붙여넣기'}</summary><textarea id="pasteGuide" rows="8" placeholder="지침서 내용을 붙여넣으세요" ${studio.guideId ? 'readonly' : ''}>${esc(text)}</textarea></details>
  ${g && !g.known ? '<p class="help">다른 곳에서 만든 지침서라서 본문에 적힌 숫자를 찾아 읽었습니다. 아래 분량이 맞는지 확인해 주세요.</p>' : ''}</section>
  ${g ? `<section class="panel"><h3>이번 영상의 주제</h3>${field('topic', '주제', '', studio.topic, 2)}<button class="ghost" data-ideas>주제 추천</button><div id="ideas">${(studio.ideas || []).map(t => `<button class="opt" data-idea="${esc(t)}"><b>${esc(t)}</b></button>`).join('')}</div>
  ${g.kind === 'fact' ? field('material', '가지고 있는 자료', '책, 기사, 논문에서 확인한 내용과 출처를 붙여넣으면 가장 먼저 근거로 씁니다.', studio.material, 4) : field('material', '꼭 넣고 싶은 내용', '직접 들은 이야기나 넣고 싶은 장면이 있으면 적어 주세요.', studio.material, 3)}
  ${field('history', '이전 영상에서 쓴 것', '이름, 사물, 대사가 겹치지 않게 합니다. 이 프로그램으로 만든 영상은 자동으로 쌓입니다.', studio.history, 3)}</section>
  <section class="panel"><h3>이번 영상의 분량</h3><div class="nums">${N('minutes', '본편(분)', 120)}${N('scenes', '본편 이미지(장)', 400)}${N('hookSec', '후킹(초)', 120)}${N('hookScenes', '후킹 이미지(장)', 20)}${N('titles', '제목(개)', 20)}${N('thumbs', '썸네일 문구(개)', 20)}${N('people', '인물(명)', 10)}${N('useDev', '이야기 장치(개)', 20)}</div><p class="help" id="specHelp">${specHelp(sp)}</p></section>
  ${research_()}
  <section class="panel"><h3>만드는 방법</h3><div class="opts rich"><button class="opt" data-way="auto" aria-pressed="${studio.way === 'auto'}"><b>여기서 자동으로 만들기</b><span>Gemini API 키를 씁니다. 이미지 수와 시간, 인물 문구를 프로그램이 맞춥니다.</span></button><button class="opt" data-way="chat" aria-pressed="${studio.way === 'chat'}"><b>쓰던 AI에 복사해 넣기</b><span>ChatGPT, Claude, Gemini에 차례로 붙여넣을 문장을 드립니다. 키가 필요 없습니다.</span></button></div>
  ${studio.way === 'auto' ? `<p class="help" id="cost">${costLine()}</p>${keys.gemini ? '' : '<div class="notice">Gemini API 키가 필요합니다. <button class="link" data-go="settings">설정에서 키 넣기</button></div>'}<button class="main" data-start>자료 만들기 시작</button>` : `<button class="main" data-chat>붙여넣을 문장 만들기</button>${studio.chat ? chatList(text) : ''}`}${job ? ' <button class="link" data-back>저장된 작업으로 돌아가기</button>' : ''}</section>` : ''}</div>`;
}
function costLine() { const st = newJob({ ...studio, guide: currentGuide() }).steps, lite = st.filter(s => /^(scn|facts)/.test(s)).length; return `이 영상에는 기본 모델 약 ${st.length - lite}회, 가벼운 모델 약 ${lite}회 요청이 듭니다. 하루 무료 횟수를 넘으면 멈춘 곳부터 다음 날 이어집니다.`; }
const specHelp = sp => `대본 ${num(sp.min)}~${num(sp.max)}자, 본편 이미지 한 장에 약 ${Math.round(sp.minutes * 60 / sp.scenes)}초, 후킹 이미지 한 장에 약 ${Math.round(sp.hookSec / sp.hookScenes * 10) / 10}초입니다.`;
function chatList(text) {
  return `<ol class="chat">${chatPrompts({ ...studio, guide: text }).map(([t, p], i) => `<li><details><summary>${esc(t)}</summary><pre>${esc(p)}</pre></details><button class="ghost" data-cp="${i}">복사</button></li>`).join('')}</ol>`;
}
function jobView() {
  const end = job.done >= job.steps.length, sec = sections(job); if (!sec.some(s => s.id === tab)) tab = sec[0]?.id || '';
  const cur = sec.find(s => s.id === tab), len = script(job).length, sp = job.spec;
  const like = job.out.meta ? [...job.out.meta.titles, ...job.out.meta.shorts].filter(t => job.refs[t.ref - 1] && likeness(t.text, job.refs[t.ref - 1].title) >= .7) : [];
  return `<div class="page wide"><h2>${esc(job.topic)}</h2><div class="prog"><div class="bar"><i style="width:${job.done / job.steps.length * 100}%"></i></div><p role="status">${end ? '모두 만들었습니다.' : running ? `${esc(stepName(job, job.steps[job.done]))} 만드는 중 (${job.done + 1}/${job.steps.length})${note ? ` · ${esc(note)}` : ''}` : `${job.done}/${job.steps.length}단계까지 저장되어 있습니다.`}</p></div>
  ${job.error && !running ? `<div class="warn">${esc(job.error)}</div>` : ''}
  <div class="acts">${end ? '<button class="main" data-dljob>전체 파일로 받기</button>' : running ? '<button class="ghost" data-stop>멈추기</button>' : `<button class="main" data-resume>이어서 만들기</button>${job.limit && keys.model !== keys.lite ? '<button class="ghost" data-lite>가벼운 모델로 계속</button>' : ''}${sec.length ? '<button class="ghost" data-dljob>여기까지 받기</button>' : ''}`}${running ? '' : '<button class="link" data-new>새 영상 만들기</button>'}</div>
  ${end ? `<ul class="check"><li>본편 ${num(len)}자 (목표 ${num(sp.min)}~${num(sp.max)}자)${len < sp.min ? ' - 목표보다 짧습니다.' : len > sp.max ? ' - 목표보다 깁니다.' : ''}</li><li>본편 이미지 ${job.out.scenes.length}장, 후킹 이미지 ${job.out.hook.length}장</li>${like.length ? `<li class="bad">원래 제목과 많이 닮은 제목이 ${like.length}개 있습니다. 올리기 전에 고쳐 주세요: ${like.map(t => esc(t.text)).join(' / ')}</li>` : ''}${job.kind === 'fact' ? '<li class="bad">사실 확인 탭의 항목을 직접 확인한 뒤 올려 주세요.</li>' : ''}<li>"내가 채울 부분"을 넣어야 내 영상이 됩니다.</li><li>실제 장면으로 보일 수 있는 AI 그림이나 음성을 썼다면 유튜브 업로드 화면에서 변경·합성 콘텐츠로 표시해 주세요.</li></ul>` : ''}
  ${cur ? `<div class="tabs" role="tablist">${sec.map(s => `<button role="tab" aria-selected="${s.id === tab}" data-tab="${s.id}">${s.title}</button>`).join('')}</div><section class="result"><button class="ghost" data-copysec>복사</button><pre>${esc(cur.text)}</pre></section>` : ''}</div>`;
}
function settings() {
  return `<div class="page"><h2>설정</h2><p>키는 이 브라우저에만 저장되고 Google에만 보냅니다. 여러 사람이 쓰는 컴퓨터라면 다 쓴 뒤 지워 주세요.</p>
  <section class="panel"><h3>Gemini API 키</h3><p class="help">2단계에서 자동으로 만들 때 씁니다. <a target="_blank" rel="noopener" href="https://aistudio.google.com/apikey">Google AI Studio</a>에서 무료로 받을 수 있습니다. 무료 등급에 넣은 내용은 Google의 제품 개선에 쓰일 수 있으니 개인정보는 적지 마세요.</p><input type="password" data-key="gemini" value="${esc(keys.gemini)}" placeholder="키 붙여넣기" aria-label="Gemini API 키" autocomplete="off">
  <div class="two"><label class="field"><b>기본 모델</b><span>대본, 제목</span><input data-key="model" list="models" value="${esc(keys.model)}"></label><label class="field"><b>가벼운 모델</b><span>이미지 프롬프트</span><input data-key="lite" list="models" value="${esc(keys.lite)}"></label></div><datalist id="models"></datalist><button class="ghost" data-models>키 확인하고 모델 목록 불러오기</button></section>
  <section class="panel"><h3>유튜브 API 키</h3>${MODE.server ? '<p class="help">운영자가 연결해 두어 키가 없어도 됩니다. 공용 횟수가 떨어졌을 때만 내 키를 넣으세요.</p>' : '<p class="help">유튜브 조사를 자동으로 할 때 씁니다. Google Cloud 콘솔에서 <a target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/library/youtube.googleapis.com">YouTube Data API v3</a>를 켜고 사용자 인증 정보에서 API 키를 만드세요. 검색은 하루 100번까지 무료입니다.</p>'}<input type="password" data-key="youtube" value="${esc(keys.youtube)}" placeholder="키 붙여넣기" aria-label="유튜브 API 키" autocomplete="off"></section>
  <div class="acts"><button class="main" data-closeset>완료</button><button class="link" data-clearkeys>이 브라우저에서 키 지우기</button></div></div>`;
}
let prev = 'home';
function render(top) {
  app.innerHTML = { home, wizard, studio: studioView, settings }[view]();
  document.querySelectorAll('header [data-go]').forEach(b => b.toggleAttribute('data-on', b.dataset.go === view));
  if (top) { scrollTo(0, 0); $('.steps [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
}
function go(v) { if (v === 'settings' && view !== 'settings') prev = view; view = v; look.msg = ''; if (v === 'studio') syncStudio(); if (!look.q || v !== 'settings') setQuery(); render(true); }
function setQuery() { const g = view === 'wizard' ? genreOf(draft) : genreOf(readGuide(currentGuide() || '').a); if (g && look.g !== g.id) { look.g = g.id; look.q = g.kw[0]; look.list = null; } else if (!look.q) look.q = '옛날이야기'; }
function syncStudio() { if (studio.guideId && !guides.some(g => g.id === studio.guideId)) studio.guideId = ''; }
function useGuide(id) { const g = guides.find(x => x.id === id); Object.assign(studio, { guideId: id, text: '', over: {}, ideas: [], chat: false, history: (g?.history || []).join('\n'), titleMode: g?.a?.titleMode || 'structure', refs: (g?.refs || []).slice(), newOne: true }); save(); }
function download(name, text) { const u = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60) + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
async function copy(t) { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast('복사했습니다.'); }

async function run() {
  if (running) return; if (!keys.gemini) { go('settings'); return toast('Gemini API 키를 먼저 넣어 주세요.'); }
  running = true; job.error = ''; job.limit = false; note = ''; const me = job; let stop = false; run.stop = () => { stop = true; note = '이 단계까지만 하고 멈춥니다'; paint(); };
  const paint = () => { if (view === 'studio' && job === me) { const y = scrollY; render(); scrollTo(0, y); } };
  paint();
  try {
    while (me.done < me.steps.length && !stop) {
      note = ''; await runStep(me, { ...keys, model: me.useLite ? keys.lite : keys.model }, t => { note = t; paint(); });
      store.set('job', me); paint();
    }
    if (me.done >= me.steps.length && !me.logged) { me.logged = true; const g = guides.find(x => x.id === me.guideId); if (g) { (g.history ||= []).push(sections(me).find(s => s.id === 'used').text); studio.history = g.history.join('\n'); store.set('guides', guides); } store.set('job', me); save(); }
  } catch (e) { me.error = e.message + (e instanceof Limit ? ' 무료 횟수는 한국 시간으로 오후 4~5시쯤 다시 채워집니다.' : ''); me.limit = e instanceof Limit; store.set('job', me); }
  running = false; paint();
}
async function ideas() {
  const text = currentGuide(), g = readGuide(text), hist = studio.history;
  if (keys.gemini) try {
    toast('주제를 생각하고 있습니다.');
    const r = await gemini({ key: keys.gemini, model: keys.lite, system: guideBody(text), parts: [{ text: `이 채널의 다음 영상 주제 8개를 한 문장씩 제안합니다. 서로 무대, 인물, 사건이 겹치지 않아야 합니다. ${g.kind === 'fact' ? '실제로 있었던 일만 제안합니다.' : ''}\n${hist ? '이미 쓴 것:\n' + hist : ''}${studio.refs.length ? '\n요즘 반응이 좋은 영상 (소재를 그대로 가져오지 말 것):\n' + studio.refs.map(refLine).join('\n') : ''}` }], schema: obj({ ideas: arr(str) }) });
    studio.ideas = r.data.ideas.slice(0, 8);
  } catch (e) { return toast(e.message); }
  else {
    const gn = genreOf(g.a); if (!gn) return toast('이 지침서는 Gemini 키를 넣어야 주제를 추천할 수 있습니다.');
    const any = id => { const q = gn.qs.find(x => x.id === id), xs = g.a[id]?.length ? g.a[id] : q.opts; return xs[Math.floor(Math.random() * xs.length)]; }, ids = gn.qs.filter(x => !['mood', 'season', 'temper', 'evidence', 'source', 'observe'].includes(x.id)).slice(0, 4).map(x => x.id);
    studio.ideas = [...new Set(Array.from({ length: 6 }, () => ids.map(any).join(', ')))];
  }
  save(); render();
}

// ---------- 동작 ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, s = scope();
  const keep = () => { const y = scrollY; save(); render(); scrollTo(0, y); };
  if (d.go) return go(d.go);
  if (d.genre) { if (genreOf(draft)?.id !== d.genre) { const k = kindOf(), had = genreOf(draft), ng = GENRES.find(g => g.id === d.genre); had?.qs.forEach(x => delete draft[x.id]); if (had && k !== ng.kind) ['arc', 'hook', 'devices', 'ending'].forEach(x => delete draft[x]); draft.genre = [d.genre]; draft.edited = ''; look.g = ''; setQuery(); } return keep(); }
  if (d.step) { step = +d.step; setQuery(); return render(true); }
  if ('next' in d) { step++; save(); return render(true); }
  if ('prev' in d) { step--; return render(true); }
  if (b.classList.contains('opt') && b.closest('[data-q]')) { const f = b.closest('[data-q]'), id = f.dataset.q, max = +f.dataset.max; let v = (draft[id] || []).map(String); if (v.includes(d.v)) v = v.filter(x => x !== d.v); else if (max === 1) v = [d.v]; else if (v.length >= max) return toast(`${max}개까지 고를 수 있습니다.`); else v.push(d.v); draft[id] = v; draft.edited = ''; keep(); return $(`[data-q="${id}"] [data-v="${CSS.escape(d.v)}"]`)?.focus({ preventScroll: true }); }
  if ('random' in d) { for (const x of questions(step)) if (!answered(x.id)) { const n = x.max === 1 ? 1 : x.id === 'devices' ? 8 : Math.min(x.max, 2), pool = x.opts.map(o => o.v).filter(v => !(ORIGINAL.a[x.id] || []).includes(v) || x.id === 'devices').sort(() => Math.random() - .5); draft[x.id] = pool.slice(0, n); } draft.edited = ''; return keep(); }
  if (d.vid) { const v = look.list[+d.vid], i = s.refs.findIndex(r => r.id === v.id); if (i >= 0) s.refs.splice(i, 1); else if (s.refs.length >= 15) return toast('15개까지 고를 수 있습니다.'); else s.refs.push({ ...v }); s.refDate = new Date().toLocaleDateString('ko-KR'); if (s === draft) draft.edited = ''; return keep(); }
  if (d.unref) { s.refs.splice(+d.unref, 1); if (s === draft) draft.edited = ''; return keep(); }
  if (d.tm) { s.titleMode = d.tm; if (s === draft) draft.edited = ''; return keep(); }
  if ('save' in d) {
    const text = $('#guideText').value; let g = guides.find(x => x.id === draft.savedId);
    if (!g) { g = { id: String(Date.now()), history: [] }; guides.unshift(g); draft.savedId = g.id; }
    Object.assign(g, { name: `${draft.channel} - ${genreOf(draft).name}`, date: new Date().toLocaleDateString('ko-KR'), text, a: settingsOf(draft), refs: draft.refs });
    store.set('guides', guides); useGuide(g.id); return go('studio');
  }
  if ('dlguide' in d) return download(`${draft.channel} 지침서`, $('#guideText').value);
  if ('copyguide' in d) return copy($('#guideText').value);
  if ('regen' in d) { draft.edited = ''; return keep(); }
  if ('fresh' in d) { if (!guides.some(g => g.id === draft.savedId) && !confirm('지금 답변은 저장되지 않았습니다. 새로 시작할까요?')) return; draft = newDraft(); step = 0; save(); return render(true); }
  if (d.use) { useGuide(d.use); return go('studio'); }
  if (d.dl) { const g = guides.find(x => x.id === d.dl); return download(g.name + ' 지침서', g.text); }
  if (d.del) { if (confirm('이 지침서를 지울까요? 되돌릴 수 없습니다.')) { guides = guides.filter(x => x.id !== d.del); store.set('guides', guides); render(); } return; }
  if (d.way) { studio.way = d.way; return keep(); }
  if ('ideas' in d) return ideas();
  if (d.idea) { studio.topic = d.idea; return keep(); }
  if ('chat' in d) { if (!studio.topic.trim()) return toast('주제를 먼저 적어 주세요.'); studio.chat = true; return keep(); }
  if (d.cp) return copy(chatPrompts({ ...studio, guide: currentGuide() })[+d.cp][1]);
  if ('start' in d) {
    if (!studio.topic.trim()) return toast('주제를 먼저 적어 주세요.');
    if (studio.refs.length < 3) return toast('제목과 썸네일의 바탕이 될 참고 영상을 3개 이상 골라 주세요.');
    if (!keys.gemini) return go('settings');
    if (running) return toast('앞 작업이 아직 진행 중입니다.');
    if (job && job.done < job.steps.length && !confirm('끝나지 않은 작업이 있습니다. 지우고 새로 시작할까요?')) return;
    const text = currentGuide(); job = newJob({ ...studio, guide: text }); studio.newOne = false; tab = ''; store.set('job', job); save(); render(true); return run();
  }
  if ('resume' in d) return run();
  if ('lite' in d) { job.useLite = true; return run(); }
  if ('stop' in d) return run.stop?.();
  if ('new' in d) { studio.newOne = true; studio.topic = ''; studio.material = ''; studio.ideas = []; studio.chat = false; save(); return render(true); }
  if ('back' in d) { studio.newOne = false; save(); return render(true); }
  if (d.tab) { tab = d.tab; return keep(); }
  if ('copysec' in d) return copy(sections(job).find(x => x.id === tab).text);
  if ('dljob' in d) return download(job.topic, `${job.topic}\n\n` + sections(job).map(x => `${'='.repeat(60)}\n${x.title}\n${'='.repeat(60)}\n\n${x.text}`).join('\n\n\n'));
  if ('closeset' in d) return go(prev);
  if ('clearkeys' in d) { keys.gemini = keys.youtube = ''; store.set('keys', keys); toast('키를 지웠습니다.'); return render(); }
  if ('models' in d) {
    try { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': keys.gemini } }), j = await r.json(); if (!r.ok) throw 0; const ms = j.models.filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', '')); $('#models').innerHTML = ms.map(m => `<option value="${esc(m)}">`).join(''); toast(`키가 맞습니다. 모델 ${ms.length}개를 불러왔습니다.`); } catch { toast('키를 확인할 수 없습니다. 다시 붙여넣어 주세요.'); }
  }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, s = scope();
  if (f.dataset.own) { const id = f.dataset.own, v = f.querySelector('input').value.trim(), max = +f.closest('[data-q]').dataset.max; if (!v) return; const cur = draft[id] || []; if (max > 1 && cur.length >= max) return toast(`${max}개까지 고를 수 있습니다.`); draft[id] = max === 1 ? [v] : [...new Set([...cur, v])]; draft.edited = ''; const y = scrollY; save(); render(); return scrollTo(0, y); }
  if (f.id === 'lookup') { look.q = $('#lq').value.trim(); if (!look.q) return; look.busy = true; look.msg = ''; const y = scrollY; render(); scrollTo(0, y); try { look.list = await research(look, keys.youtube); look.msg = look.list.length ? '' : '조건에 맞는 영상이 없습니다. 기간을 늘리거나 조회수 기준을 낮춰 보세요.'; } catch (x) { look.msg = x.message; } look.busy = false; render(); return scrollTo(0, y); }
  if (f.id === 'manual') { const v = Object.fromEntries(new FormData(f)), id = (v.url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1] || ''; s.refs.push({ id, title: v.title.trim(), subs: +v.subs, views: +v.views, thumbText: v.thumbText.trim() }); s.refDate = new Date().toLocaleDateString('ko-KR'); if (s === draft) draft.edited = ''; const y = scrollY; save(); render(); scrollTo(0, y); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.f) { scope()[d.f] = t.value; if (view === 'wizard') draft.edited = ''; save(); }
  else if (d.key) { keys[d.key] = t.value.trim(); store.set('keys', keys); }
  else if (d.look) look[d.look] = d.look === 'duration' ? t.value : +t.value;
  else if (d.tt) { scope().refs[+d.tt].thumbText = t.value; if (view === 'wizard') draft.edited = ''; save(); }
  else if (d.over) { if (+t.value > 0) studio.over[d.over] = Math.min(+t.max, +t.value); else delete studio.over[d.over]; save(); $('#specHelp').textContent = specHelp(withSpec(readGuide(currentGuide()).spec, studio.over)); }
  else if (t.id === 'guideText') { draft.edited = t.value; save(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'pickGuide') { useGuide(t.value); setQuery(); render(); }
  else if (t.id === 'guideFile' && t.files[0] || t.id === 'pasteGuide') { const text = t.files ? await t.files[0].text() : t.value; Object.assign(studio, { guideId: '', text, over: {}, chat: false, ideas: [], history: '', refs: studio.guideId ? [] : studio.refs }); setQuery(); save(); render(); }
  // 입력 칸을 옮기는 순간이므로 화면 전체를 다시 그리지 않고 해당 부분만 바꿈
  else if (view === 'studio' && (t.dataset.over || t.dataset.f || t.dataset.tt)) { const c = $('.chat'), n = $('#cost'); if (c) c.outerHTML = chatList(currentGuide()); if (n) n.textContent = costLine(); }
  else if (t.dataset.f === 'channel') document.querySelectorAll('[data-q=intro] .opt, [data-q=outro] .opt').forEach(b => { b.firstChild.textContent = fillCh(b.dataset.v, draft); });
});
addEventListener('beforeunload', e => { if (running) e.preventDefault(); });
if (job && !studio.newOne) tab = '';
if (location.protocol.startsWith('http')) fetch('/api/config').then(r => r.ok && /json/.test(r.headers.get('content-type')) ? r.json() : null).then(c => { if (c?.youtube) { MODE.server = true; if (view !== 'home') render(); } }).catch(() => {});
render();
