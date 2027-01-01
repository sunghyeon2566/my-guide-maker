// 답변(a) → 지침서 텍스트. a의 값은 모두 배열 또는 문자열입니다.
const clock = s => { s = Math.round(s); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const MARK = '[프로그램 설정값 - 지우지 마세요]';
const first = v => Array.isArray(v) ? v[0] : v;
const genreOf = a => GENRES.find(g => g.id === first(a.genre));
const byIds = (list, ids) => (ids || []).map(i => list.find(x => x.id === i)).filter(Boolean);
const fillCh = (s, a) => (s || '').replaceAll('{채널}', a.channel || '우리 채널');
const num = n => n.toLocaleString('ko-KR');

function specOf(a) {
  const pos = (v, d) => +first(v) > 0 ? Math.round(+first(v)) : d;
  const minutes = pos(a.minutes, 30), hookSec = pos(a.hookSec, 60), chars = Math.round(minutes * 333.4 / 100) * 100;
  return { minutes, hookSec, chars, titles: pos(a.titles, 10), thumbs: pos(a.thumbs, 10), people: pos(a.people, 5), useDev: pos(a.useDev, 5), min: Math.round(chars * .95), max: Math.round(chars * 1.05),
    scenes: pos(a.scenes, minutes * 3), hookScenes: pos(a.hookScenes, Math.max(3, Math.round(hookSec / 6))),
    hookMin: Math.round(hookSec * 6.3), hookMax: Math.round(hookSec * 7.5) };
}
function styleOf(a) {
  const st = byIds(STYLES, a.style)[0] || STYLES[0], pal = byIds(PALETTES, a.palette)[0] || PALETTES[0], g = genreOf(a);
  return `${st.en}, ${pal.en}, ${g.era}, cinematic composition, 16:9 widescreen, no text, no letters, no subtitles, no watermark` + (st.photo ? '' : ', not photorealistic');
}
function pool(label, vals) {
  if (!vals || !vals.length) return `${label}: 주제에 맞게 정합니다.`;
  return vals.length === 1 ? `${label}: ${vals[0]}` : `${label} (매 편 하나를 고르고, 바로 앞 편과 다른 것을 씁니다)\n` + vals.map(v => `   · ${v}`).join('\n');
}
const refLine = (r, i) => `R${i + 1} | ${r.title} | 구독자 ${num(r.subs)} | 조회수 ${num(r.views)} | ${(r.views / Math.max(1, r.subs)).toFixed(1)}배${r.thumbText ? ` | 썸네일 글자: ${r.thumbText}` : ''}${r.id ? ` | https://youtu.be/${r.id}` : ''}`;
const TITLE_RULE = {
  structure: '참고 제목의 문장 구조, 궁금증을 만드는 순서, 길이, 검색어를 가져오고 내용은 이번 편의 인물과 사건으로 채웁니다.',
  near: '참고 제목의 표현과 어순을 최대한 살리고, 이번 편과 맞지 않는 인물·사물·사건 낱말만 바꿉니다.' };

function buildGuide(a) {
  const g = genreOf(a), s = specOf(a), fic = g.kind === 'fiction', arcs = byIds(ARCS[g.kind], a.arc), hooks = byIds(HOOKS[g.kind], a.hook);
  const L = '-'.repeat(64), H = (n, t) => `\n${L}\n${n}. ${t}\n${L}`, li = xs => xs.filter(Boolean).map(x => ` - ${x}`).join('\n');
  const refs = a.refs || [], kw = (a.keywords || '').split(',').map(x => x.trim()).filter(Boolean);
  const cta = fillCh(first(a.hookCta), a), intro = fillCh(first(a.intro), a), outro = fillCh(first(a.outro), a);
  const arcTxt = arcs.map(x => {
    const rows = x.beats.map((b, i) => ` ~${num(Math.round(s.chars * b[0] / 100))}자 | ${b[1]}`).join('\n');
    return `[${x.name}] ${x.desc}\n 후킹 장면 위치: 본편 ${x.hookPct[0]}~${x.hookPct[1]}% 지점\n${rows}`;
  }).join('\n\n');
  return `${'='.repeat(64)}
 ${a.channel} 롱폼 제작 지침서 - ${g.name}
${'='.repeat(64)}
${H(0, '역할과 출력 방식')}
당신은 유튜브 채널 "${a.channel}"의 ${g.name} 전문 작가입니다.
채널 소개: ${a.about || g.desc}
이 채널만의 시선: ${a.view || '주제마다 제작자의 해석을 분명히 드러냅니다.'}
시청자: ${(a.audience || []).join(', ')}

영상 하나의 구성
 - 후킹: 맨 앞 ${s.hookSec}초
 - 본편: 공백 포함 ${num(s.min)}~${num(s.max)}자, 약 ${s.minutes}분
   문장을 늘리거나 감정을 반복해서 분량을 채우지 않습니다.

[출력 규칙]
 - 16장의 순서대로 끝까지 씁니다. "이하 생략", "(중략)", "같은 방식으로"를 쓰지 않습니다.
 - 단계별로 요청하면 요청한 부분만 씁니다.
 - 응답이 끊기면 "계속"이라는 말에 끊긴 글자부터 이어 씁니다.
${H(1, '채널 고정 문구')}
 - 후킹 마지막 문장: "${cta}"
 - 본편 첫 문장: ${intro.startsWith('인사 없이') ? '인사 없이 바로 이야기로 시작합니다.' : `"${intro}"`}
 - 본편 마지막 인사: "${outro}"
${H(2, '이야기의 방향 (가장 중요)')}
[장르 고정 원칙]
${li(g.fixed)}

[내 채널의 재료]
${g.qs.map(x => ' - ' + pool(x.label, a[x.id])).join('\n')}

[쓰지 않는 것]
 - ${g.avoid}
 - 다른 채널 영상의 인물, 사건, 대사, 대본, 그림을 가져오지 않습니다.
 - "이전 사용 목록"에 있는 이름, 직업, 사물, 대사, 외형, 사건 전개는 다시 쓰지 않습니다.

[편마다 달라져야 하는 것]
 - 이야기 틀, 후킹 방식, 결말, 무대, 중심 인물 또는 대상 가운데 최소 세 가지를 앞 편과 다르게 합니다.
 - 앞 편에서 이름과 물건만 바꾼 이야기는 쓰지 않습니다.${fic ? '' : `

[사실 확인]
 - 날짜, 숫자, 인용, 순위에는 확인할 수 있는 출처를 붙입니다. 찾지 못하면 쓰지 않거나 "확인되지 않았다"고 말합니다.
 - 출처를 지어내지 않습니다. 결과물 끝에 사실 확인 목록을 붙입니다.`}
${H(3, '이야기 장치')}
아래 장치는 이 채널의 도구입니다. 매 편 ${Math.min(s.useDev, (a.devices || []).length)}개를 골라 씁니다.${(a.devices || []).length > s.useDev ? ' 매번 똑같은 묶음을 쓰지 않습니다.' : ''}
${li(a.devices || [])}
결말 방식:
${li(a.ending || [])}
${H(4, '본편 설계표 (내부용, 구간 이름은 결과물에 쓰지 않음)')}
${arcs.length > 1 ? '매 편 하나를 골라 씁니다. 같은 틀을 두 편 연속 쓰지 않습니다.\n\n' : ''}${arcTxt}
${H(5, '문체 규칙')}
${li(['말투: ' + (a.tone || []).join(' / '), '문장: ' + (a.sentence || []).join(' / '), '화면을 보지 않아도 누가 어디서 무엇을 하는지 알 수 있게 씁니다.', '장면이 바뀌면 시간이나 장소를 알려 주는 말로 시작합니다.', '같은 말끝을 세 번 넘게 연달아 쓰지 않습니다.', '[음악], 괄호 지시문, 단락 제목, "이름:" 형식의 화자 표기는 쓰지 않습니다.', fic ? `이름 있는 인물은 ${s.people}명 이하로 하고 호칭을 끝까지 통일합니다.` : '전문 용어는 처음 나올 때 쉬운 말로 풀어 줍니다.', a.avoidWords ? '이 채널에서 쓰지 않는 표현: ' + a.avoidWords : ''])}
${H(6, `유튜브 제목 ${s.titles}개 + 쇼츠 제목 3개`)}
[가장 중요한 원칙] 제목을 머릿속에서 지어내지 않습니다. 반드시 지금 유튜브에서 성과가 난 실제 제목을 먼저 찾습니다.
 1) 검색어: ${(kw.length ? kw : g.kw).join(', ')}
 2) 최근 영상 가운데 구독자 수에 비해 조회수가 높은 순서로 고릅니다. (조회수 ÷ 구독자 수)
 3) 제목마다 바탕이 된 참고 영상 번호(R1, R2...)를 적습니다.
 4) 적용 방식: ${TITLE_RULE[a.titleMode || 'structure']}
 5) 제목에 쓴 내용은 본편에 실제로 나와야 합니다. 제목이 모두 같은 참고 영상에 몰리지 않게 합니다.
 6) 참고 영상을 찾지 못하면 제목을 지어내지 말고 찾지 못했다고 알립니다.
${refs.length ? `\n[지침서를 만들 때 조사한 참고 영상 - ${a.refDate || ''}]\n${refs.map(refLine).join('\n')}\n새 영상을 만들 때는 다시 조사한 목록을 우선합니다.` : ''}
${H(7, `썸네일 문구 ${s.thumbs}개 + 썸네일 이미지 프롬프트 1개`)}
${li(['6장에서 찾은 참고 영상의 썸네일을 보고 글자 수, 줄 수, 인물 크기, 배치, 색 대비를 따릅니다.', '문구마다 참고 영상 번호를 적습니다. 문구 내용은 이번 편의 것으로 씁니다.', '남의 썸네일 그림이나 얼굴을 그대로 쓰지 않습니다. 배치와 구성만 참고해 새로 그립니다.', '결말은 공개하지 않습니다.', '이미지 프롬프트에는 인물 외형 문구와 [COMMON STYLE]을 함께 넣고 글자가 들어갈 자리를 비웁니다.'])}
${H(8, '영상 설명란')}
${li(['첫 2줄: 가장 궁금한 지점. 결말은 공개하지 않습니다.', '소개 3~5줄: 검색어 2~3개를 문맥에 맞게 넣습니다.', fic ? '창작 이야기 또는 각색임을 한 줄로 밝힙니다.' : '주요 출처를 적습니다.', `댓글 요청: ${(a.comment || []).join(' / ')}`, '해시태그 5~7개를 가로 한 줄로 씁니다.'])}
${H(9, '태그 30개')}
${li(['쉼표로만 구분해 가로 한 줄, 전체 500자 이내로 씁니다.', `기본 태그: ${g.tags.split(',').join(', ')}`, '나머지는 이번 편의 소재와 참고 영상의 검색어로 채웁니다.'])}
${H(10, `첫 ${s.hookSec}초 후킹 대본`)}
 - 분량: ${s.hookMin}~${s.hookMax}자
 - 본편에 실제로 나오는 장면이나 사실만 씁니다. 요약이나 예고가 아닙니다.
 - 후킹 방식${hooks.length > 1 ? ' (매 편 하나를 고르고 연속으로 쓰지 않습니다)' : ''}
${hooks.map(h => `   · ${h.name}: ${h.rule}`).join('\n')}
 - 인사와 채널 소개 없이 시작하고, 1장의 고정 문장으로 끝냅니다.
 - 비밀의 내용과 결말은 공개하지 않습니다.
${H(11, `후킹 이미지 씬 ${s.hookScenes}개 + 프롬프트 ${s.hookScenes}개`)}
 - 씬 하나당 약 ${Math.round(s.hookSec / s.hookScenes * 10) / 10}초, 00:00부터 빈틈 없이 이어집니다.
 - 묶음 A: 씬 설계를 한국어로 모두 이어 씁니다. (본문 대응, 화면, 행동, 표정과 감정, 카메라 연출, 나레이션)
 - 묶음 B: 영문 프롬프트를 모두 이어 씁니다. 번호와 시간은 묶음 A와 1:1로 맞춥니다.
 - 나레이션을 모두 이어 붙이면 후킹 대본 전체와 같아야 합니다.
 - 본문에 없는 사건, 인물, 소품을 만들지 않습니다.
${H(12, '본편 대본')}
 - 공백 포함 ${num(s.min)}~${num(s.max)}자를 나누지 않고 끝까지 씁니다.
 - 2장 방향, 3장 장치, 4장 설계표, 5장 문체를 지킵니다.
${H(13, '그림 스타일과 본편 씬')}
[COMMON STYLE]
${styleOf(a)}

[CHARACTER SHEET 규칙]
 - ${fic ? '이름 있는 인물과 주요 단역' : '반복해서 나오는 인물이나 대상'}을 영어 30~45단어로 정의합니다.
 - 순서: 나이·성별 → 얼굴 → 체형 → 머리 → 옷과 색 → 소품 → 특징
 - 인물마다 대표 색을 다르게 하고, 같은 인물의 문구는 모든 씬에 글자 그대로 넣습니다.
 - 나이대가 바뀌면 [이름_나이]로 따로 정의합니다.
 - 실존 유명인의 얼굴을 닮게 그리도록 지시하지 않습니다.

[본편 씬 ${s.scenes}개]
 - 형식: Scene 001 | 시작~끝 | 「대본 첫 구절」 다음 줄에 영문 프롬프트 + 인물 문구 + [COMMON STYLE]
 - 약 ${Math.round(s.minutes * 60 / s.scenes)}초마다 한 장, 후킹이 끝난 ${clock(s.hookSec)}부터 시작합니다.
 - 같은 구도를 연달아 쓰지 않고, 사물만 보여 주는 클로즈업을 고르게 섞습니다.
 - 씬 수를 채우려고 대본에 없는 여운 컷을 넣지 않습니다.
${H(14, '자체 검토 (출력하지 않음)')}
${['장르 고정 원칙을 지켰는가?', '앞 편과 틀, 후킹, 결말, 무대, 인물 가운데 세 가지 이상 다른가?', '모든 제목과 썸네일 문구에 참고 영상 번호가 있는가?', '제목의 약속이 본편에 실제로 나오는가?', `본편이 ${num(s.min)}~${num(s.max)}자이고 씬이 정확히 ${s.scenes}개인가?`, '제작자의 시선이 대본에 드러나는가?', fic ? '창작임을 설명란에 밝혔는가?' : '숫자와 인용에 출처가 있는가?'].map(x => ` □ ${x}`).join('\n')}
${H(15, '제작자가 직접 채우는 부분')}
이 채널이 다른 채널과 달라지는 자리입니다. AI가 대신 지어내지 않고, 넣을 위치와 무엇을 넣을지만 세 군데 제안합니다.
${li(a.own || [])}
${H(16, '출력 순서')}
 1. 유튜브 제목 ${s.titles}개 + 쇼츠 제목 3개 (참고 영상 번호 포함)
 2. 썸네일 문구 ${s.thumbs}개 + 썸네일 이미지 프롬프트 1개
 3. 영상 설명란
 4. 태그 30개
 5. [COMMON STYLE] + [CHARACTER SHEET]
 6. 후킹 대본
 7. 후킹 씬 설계 ${s.hookScenes}개, 이어서 후킹 이미지 프롬프트 ${s.hookScenes}개
 8. 본편 대본 전체
 9. 본편 이미지 프롬프트 Scene 001~${String(s.scenes).padStart(3, '0')}
 10. 제작자가 직접 채울 부분 세 군데${fic ? '' : '\n 11. 사실 확인 목록 (내용, 출처, 확인 필요 여부)'}
 ${fic ? 11 : 12}. 이번 편 사용 목록 한 줄 (이야기 틀, 후킹 방식, 결말, 인물, 외형, 사물, 핵심 대사)

${'='.repeat(64)}
 주제: (여기에 입력)
 이전 사용 목록: (여기에 입력)
${'='.repeat(64)}

${MARK}
@@${JSON.stringify(settingsOf(a))}@@
`;
}
// 지침서 파일만 있으면 다른 기기에서도 2단계를 이어 갈 수 있도록 설정값을 함께 저장합니다.
function settingsOf(a) { const { refs, refDate, ...rest } = a; return rest; }

// 지침서 텍스트 → {answers, spec, style}. 다른 프로그램에서 만든 지침서는 본문에서 숫자를 찾아 씁니다.
function readGuide(text) {
  const m = text.match(/@@(\{.*\})@@/);
  if (m) try { const a = JSON.parse(m[1]); if (genreOf(a)) return { a, spec: specOf(a), style: readStyle(text) || styleOf(a), kind: genreOf(a).kind, cta: fillCh(first(a.hookCta), a), known: true }; } catch {}
  const range = text.match(/본편[^\n]{0,40}?([\d,]{4,7})\s*~\s*([\d,]{4,7})\s*자/), sc = text.match(/씬\s*(\d{2,3})\s*개\s*\]/) || text.match(/Scene 001~(\d{2,3})/);
  const n = s => +s.replace(/,/g, ''), chars = range ? Math.round((n(range[1]) + n(range[2])) / 2) : 10000;
  const scenes = sc ? +sc[1] : Math.round(chars / 143), minutes = Math.round(chars / 333.4);
  const kind = /민담|야담|사연|전설|동화|신화/.test(text.slice(0, 600)) ? 'fiction' : 'fact';
  const cta = text.match(/후킹 마지막 문장:\s*"([^"]+)"/);
  return { a: {}, known: false, kind, cta: cta ? cta[1] : HOOK_CTA[0], style: readStyle(text) || `${STYLES[0].en}, cinematic composition, 16:9 widescreen, no text, no letters, no subtitles, no watermark`,
    spec: { minutes, chars, min: range ? n(range[1]) : Math.round(chars * .95), max: range ? n(range[2]) : Math.round(chars * 1.05), scenes, titles: 10, thumbs: 10, people: 5, useDev: 5, hookSec: 60, hookScenes: 10, hookMin: 380, hookMax: 450 } };
}
function readStyle(text) { // 머리말 바로 아래에 영어로 적힌 그림체 문구를 찾음
  for (const m of text.matchAll(/^\s*\[(?:13-1\. )?COMMON STYLE\][^\n]*\n/gm)) {
    const s = text.slice(m.index + m[0].length).split(/\n\s*\n|\n\s*\[/)[0].replace(/\s+/g, ' ').trim();
    if (/[a-z]{4}/i.test(s) && !/[가-힣]/.test(s)) return s;
  }
  return '';
}
// 2단계에서 영상마다 바꾼 분량을 지침서 값 위에 덮어씀
function withSpec(sp, ov) {
  const a = { minutes: sp.minutes, scenes: sp.scenes, hookSec: sp.hookSec, hookScenes: sp.hookScenes, titles: sp.titles, thumbs: sp.thumbs, people: sp.people, useDev: sp.useDev, ...ov };
  const r = specOf(a), same = k => +a[k] === +sp[k];
  if (same('minutes')) Object.assign(r, { chars: sp.chars, min: sp.min, max: sp.max });
  if (same('hookSec')) Object.assign(r, { hookMin: sp.hookMin, hookMax: sp.hookMax });
  return r;
}
const specLine = s => `이번 편 분량 (지침서의 숫자와 다르면 이것을 따름): 본편 ${s.minutes}분 공백 포함 ${num(s.min)}~${num(s.max)}자, 본편 이미지 ${s.scenes}장, 후킹 ${s.hookSec}초 ${s.hookMin}~${s.hookMax}자, 후킹 이미지 ${s.hookScenes}장, 제목 ${s.titles}개, 썸네일 문구 ${s.thumbs}개, 이름 있는 인물 ${s.people}명 이하, 이야기 장치 ${s.useDev}개`;
const guideBody = text => text.split(MARK)[0].trim();

// 선택이 얼마나 겹치는지: 항목별 자카드 유사도의 평균
function overlap(a, b) {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => Array.isArray(a[k]) && Array.isArray(b[k]) && !['refs', 'own', 'intro', 'outro'].includes(k));
  if (!keys.length) return 0;
  const g = first(a.genre) === first(b.genre) ? 1 : .6;
  return Math.round(100 * g * keys.reduce((t, k) => { const A = new Set(a[k].map(String)), B = new Set(b[k].map(String)), i = [...A].filter(x => B.has(x)).length; return t + i / (A.size + B.size - i || 1); }, 0) / keys.length);
}
