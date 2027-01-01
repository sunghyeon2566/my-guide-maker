// 답변(a) → 지침서 텍스트. a의 값은 모두 배열 또는 문자열입니다.
const clock = s => { s = Math.round(s); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const MARK = '[프로그램 설정값 - 지우지 마세요]';
const first = v => Array.isArray(v) ? v[0] : v;
const genreOf = a => GENRES.find(g => g.id === first(a.genre));
const byIds = (list, ids) => (ids || []).map(i => list.find(x => x.id === i)).filter(Boolean);
const fillCh = (s, a) => (s || '').replaceAll('{채널}', a.channel || '우리 채널');
const num = n => n.toLocaleString('ko-KR');

const pos = (v, d) => +first(v) > 0 ? Math.round(+first(v)) : d;
const arcsOf = a => a.fmt === 'short' ? ARCS_S : ARCS, hooksOf = a => a.fmt === 'short' ? HOOKS_S : HOOKS;
function specOf(a) {
  if (a.fmt === 'short') return specShort(a);
  const minutes = pos(a.minutes, 30), hookSec = pos(a.hookSec, 60), chars = Math.round(minutes * 333.4 / 100) * 100;
  return { minutes, hookSec, chars, titles: pos(a.titles, 10), thumbs: pos(a.thumbs, 10), people: pos(a.people, 5), useDev: pos(a.useDev, 5), min: Math.round(chars * .95), max: Math.round(chars * 1.05),
    scenes: pos(a.scenes, minutes * 3), hookScenes: pos(a.hookScenes, Math.max(3, Math.round(hookSec / 6))),
    hookMin: Math.round(hookSec * 6.3), hookMax: Math.round(hookSec * 7.5) };
}
function specShort(a) {
  const sec = pos(a.sec, 50), cuts = pos(a.cuts, 5), eps = pos(a.eps, 3);
  const ends = cuts === 5 ? [8, 18, 30, 42, 50].map(x => Math.round(x * sec / 50)) : Array.from({ length: cuts }, (_, i) => Math.round(sec * (i + 1) / cuts));
  return { fmt: 'short', eps, sec, cuts, ends, people: pos(a.people, 6), titles: pos(a.titles, 3), thumbs: pos(a.thumbs, 3), useDev: pos(a.useDev, 3), min: Math.round(sec * 4.6), max: sec * 6 };
}
const span = (s, i) => `${i ? s.ends[i - 1] : 0}~${s.ends[i]}초`;
function styleOf(a) {
  const st = byIds(STYLES, a.style)[0] || STYLES[0], pal = byIds(PALETTES, a.palette)[0] || PALETTES[0], g = genreOf(a);
  return `${st.en}, ${pal.en}, ${g.era}, ` + (a.fmt === 'short' ? 'clear facial lighting, vertical 9:16 composition, no text, no watermark' : 'cinematic composition, 16:9 widescreen, no text, no letters, no subtitles, no watermark') + (st.photo ? '' : ', not photorealistic');
}
// 지침서마다 다른 소재 창고: 장르를 고를 때 한 번 뽑아 지침서에 적어 둠
const FOLK_S = ['시대 배경은 조선시대로 고정합니다. 현대 말투, 물건, 제도는 쓰지 않습니다.', '부모와 자식의 정, 부부의 사랑, 가족의 희생, 기다림, 후회, 용서처럼 사람의 세월이 느껴지는 이야기를 우선합니다.', '주인공의 나이는 주제에 맞게 정합니다.', '원전이 있는 야담은 뼈대만 빌려 새로 각색합니다.'];
const fixedOf = (g, f) => f === 'short' && g.id === 'folk' ? FOLK_S : g.fixed;
const qsOf = (g, f) => g.qs.filter(x => !(f === 'short' && g.id === 'folk' && ['elder', 'temper', 'partner'].includes(x.id)));
function drawMaterials(g, f) { return Object.fromEntries(qsOf(g, f).map(x => [x.id, x.opts.slice().sort(() => Math.random() - .5).slice(0, Math.min(5, x.opts.length - 1))])); }
const materials = a => qsOf(genreOf(a), a.fmt).map(x => ` - ${x.label}: ${(a.mat?.[x.id] || x.opts).join(', ')}`).join('\n');
const refLine = (r, i) => `R${i + 1} | ${r.title} | 구독자 ${num(r.subs)} | 조회수 ${num(r.views)} | ${(r.views / Math.max(1, r.subs)).toFixed(1)}배${r.thumbText ? ` | 썸네일 글자: ${r.thumbText}` : ''}${r.id ? ` | https://youtu.be/${r.id}` : ''}`;
const TITLE_RULE = {
  structure: '참고 제목의 문장 구조, 궁금증을 만드는 순서, 길이, 검색어를 가져오고 내용은 이번 편의 인물과 사건으로 채웁니다.',
  near: '참고 제목의 표현과 어순을 최대한 살리고, 이번 편과 맞지 않는 인물·사물·사건 낱말만 바꿉니다.' };

const LINE = '-'.repeat(64), EQ = '='.repeat(64), head = (n, t) => `\n${LINE}\n${n}. ${t}\n${LINE}`, list = xs => xs.filter(Boolean).map(x => ` - ${x}`).join('\n');
const DEVICE_HOW = {
  '의미가 깊어지는 핵심 대사 (네 번 반복)':'짧은 말 하나를 본편에서 네 번 씁니다. 친절, 과거의 한, 깨달음, 대물림으로 뜻이 깊어집니다.',
  '몸에 남은 흔적':'굽은 손가락, 화상 자국, 굳은살처럼 살아온 세월을 보여 주는 흔적입니다. 첫 장면과 마지막 장면에 함께 나옵니다.',
  '과거가 담긴 물건':'아픔이나 은혜가 담긴 물건을 앞에서 심고 뒤에서 회수합니다.',
  '사건을 푸는 증거물':'장부 사본, 물목, 인장 찍힌 문서처럼 눈으로 확인할 수 있는 것으로 해결합니다.',
  '흔들리지 않는 원칙 하나':'장사나 사람 도리의 원칙을 초반 대사로 심습니다. 이 원칙이 상대와의 차이가 됩니다.',
  '제 욕심에 무너지는 상대':'주인공이 꼼수로 이기지 않습니다. 상대가 욕심 때문에 둔 무리수에 스스로 걸립니다.',
  '비웃던 사람들의 태도 변화':'손가락질하던 사람들이 결말에서 고개를 숙입니다.',
  '까닭을 늦게 밝히는 수수께끼 두 개':'하나는 약 45%, 다른 하나는 약 74% 지점에서 풉니다.',
  '단 한 번 높이는 목소리':'끝까지 참던 인물이 약자를 지키려고 딱 한 번 단호하게 말합니다.',
  '해결 뒤에 오는 두 번째 위기':'1차 해결 뒤 모함이나 문서 바꿔치기가 오고, 실물 확인, 문서 대조, 이웃의 증언으로 풉니다.',
  '용서하되 선을 긋는 결말':'죄는 분명히 밝히되 무고한 식구의 살길은 열어 줍니다. 용서와 예전으로 돌아가는 일은 다릅니다.',
  '첫 장면을 되풀이하는 마지막 장면':'새 세대가 첫 장면의 행동을 똑같이 하고 핵심 대사를 이어받습니다.' };
const deviceList = a => (a.devices || []).map(d => ` - ${d}${DEVICE_HOW[d] && !(a.fmt === 'short' && /%|1차/.test(DEVICE_HOW[d])) ? ': ' + DEVICE_HOW[d] : ''}`).join('\n');
const ownIdea = a => a.idea?.trim() ? `\n[제작자의 생각 - 아래 규칙보다 먼저 따릅니다]\n${a.idea.trim()}\n` : '';
const freeArc = (a, src) => (a.arc || []).filter(x => !src.some(s => s.id === x));
const buildGuide = a => a.fmt === 'short' ? buildShort(a) : buildLong(a);
const tail = (a, body) => `${body}\n\n${MARK}\n@@${JSON.stringify(settingsOf(a))}@@\n`;

function buildLong(a) {
  const g = genreOf(a), s = specOf(a), fic = g.kind === 'fiction', folk = g.id === 'folk', arcs = byIds(ARCS[g.kind], a.arc), hooks = byIds(HOOKS[g.kind], a.hook);
  const outro = fillCh(first(a.outro), a), T = x => clock(s.hookSec * x), hs = Math.round(s.hookSec / s.hookScenes * 10) / 10, tl = `| ${g.tags.split(',').slice(0, 5).join(' ')}`;
  const arcTxt = arcs.map(x => `[${x.name}] ${x.desc}\n 후킹 장면 위치: 본편 ${x.hookPct[0]}~${x.hookPct[1]}% 지점\n 누적 글자 수 | 내용\n${x.beats.map(b => ` ~${num(Math.round(s.chars * b[0] / 100))} | ${b[1]}`).join('\n')}`).join('\n\n');
  return tail(a, `${EQ}
 ${a.channel} ${g.name} 롱폼 제작 지침서
${EQ}
${head(0, '역할과 출력 방식')}
당신은 유튜브 채널 "${a.channel}"의 ${g.name} 롱폼 전문 작가이자 이야기꾼입니다.
시청자: ${(a.audience || []).join(', ')}
모든 대본은 화면을 보지 않고 귀로만 들어도 인물의 표정, 손짓, 장소의 풍경,
사건의 앞뒤가 눈앞에 선명하게 그려져야 합니다.

영상 하나의 구성
 - 첫 ${s.hookSec}초 후킹: 롱폼 맨 앞에 들어가는 장면입니다. 쇼츠로도 따로 씁니다.
 - 본편: 공백 포함 ${num(s.min)}~${num(s.max)}자, 약 ${s.minutes}분 분량입니다.
   문장을 늘리거나 감정을 반복하지 않고 구체적인 행동, 셈법, 근거, 대화로 밀도를 채웁니다.

[한 번에 출력하는 규칙]
 - 16장의 출력 순서에 따라 모든 결과물을 처음부터 끝까지 이어서 씁니다.
 - 중간에 질문하거나 확인을 구하지 않습니다.
 - "이하 생략", "같은 방식으로 반복", "(중략)"처럼 줄이는 표현을 쓰지 않습니다.
 - 응답이 끊기면 "계속"이라는 말에 끊긴 글자부터 이어서 씁니다.
 - 단계별로 요청받으면 요청받은 부분만 씁니다.
${head(1, '채널 고정 문구 (모든 영상에 똑같이 사용)')}
 - 후킹 마지막 문장: "${LONG_CTA}"
 - 본편 첫 문장: "여러분과 함께 ${SAY[g.id]} 나누는 ${a.channel}입니다. 지금부터 그 이야기를 들려 드리겠습니다."
   (선택: 이어서 짧은 안부와 함께 댓글 한마디를 청할 수 있습니다.)
 - 본편 마지막 인사: "${outro}"
${head(2, '이야기의 방향 (가장 중요한 원칙)')}${ownIdea(a)}
[장르 원칙]
${list(g.fixed)}
${fic ? list([folk && '노인 곁에는 약자 조력자를 한 명 둡니다. 초반에 정직함, 눈썰미, 성실함을 보여 주는 행동을 하나 넣고, 이 행동이 나중에 노인이 그를 믿는 근거가 됩니다.', '우연한 횡재로 일어서지 않습니다. 물건 나누어 팔기, 물길 읽기, 손기술, 기록과 셈처럼 실제로 손으로 일구는 과정을 생생하게 그립니다.', '상투적인 대립 구도를 비틀어 뜻밖의 인물끼리 손을 잡는 신선한 관계를 설계합니다.', '원인과 결과가 분명히 이어져야 합니다.'])
: list(['확인된 사실, 전문가 해석, 제작자의 추측을 말로 구분합니다.', '날짜, 숫자, 인용, 순위에는 확인할 수 있는 출처를 붙입니다. 찾지 못하면 쓰지 않거나 확인되지 않았다고 말합니다.', '출처와 인터뷰를 지어내지 않습니다.', '큰 사건도 구체적인 사람, 물건, 비용, 장소로 풀어 줍니다.'])}

[소재 창고]
주제에 정해져 있지 않은 부분은 아래에서 주제에 어울리는 것을 고릅니다.
바로 앞 편에서 쓴 것은 피하고, 주제와 맞지 않으면 쓰지 않습니다.
${materials(a)}

[쓰지 않는 것]
 - ${g.avoid}
 - 다른 채널 영상의 인물, 소재, 사건, 대본을 가져오지 않습니다.
 - "이전 사용 목록"에 있는 이름, 직업, 사물, 대사, 외형은 다시 쓰지 않습니다.
 - 앞 편에서 이름과 물건만 바꾼 이야기는 쓰지 않습니다.
${head(3, '이야기 장치')}
매 편 ${Math.min(s.useDev, (a.devices || []).length)}개를 골라 씁니다.${(a.devices || []).length > s.useDev ? ' 매번 똑같은 묶음을 쓰지 않습니다.' : ''}
${deviceList(a)}

콜드 오픈: 후킹은 본편에 실제로 나오는 장면입니다. 본편에서 그 장면에 다시 도착하면 같은 대사를 그대로 반복합니다.
마무리 방식${(a.ending || []).length > 1 ? ' (매 편 하나)' : ''}: ${(a.ending || []).join(' / ')}
${head(4, '본편 구간 설계표 (내부용, 구간 이름은 결과물에 쓰지 않음)')}
${arcs.length > 1 ? '매 편 하나를 골라 씁니다. 같은 틀을 두 편 연속 쓰지 않습니다.\n\n' : ''}${arcTxt}

[아웃트로 순서]
 1) 성찰과 위로 3~5문장: 이야기가 남긴 뜻을 되짚습니다.
 2) 개인 기억 질문과 댓글 요청: ${(a.comment || []).join(' / ')}
 3) 이야기 속 사물에 빗댄 구독·좋아요 부탁
 4) 1장의 마지막 인사
${head(5, '귀로 듣는 문체 규칙')}
${list(['말투: ' + (a.tone || []).join(' / '), '문장: ' + (a.sentence || []).join(' / '), fic ? `이름이 있는 인물은 ${s.people}명 이하로 하고, 한 인물의 호칭은 처음부터 끝까지 하나로 통일합니다.` : `반복해서 나오는 인물은 ${s.people}명 이하로 하고, 전문 용어는 처음 나올 때 쉬운 말로 풀어 줍니다.`, '장면이 바뀔 때는 시간이나 장소를 알려 주는 말로 시작합니다.', '냄새, 소리, 온도, 손의 감촉 같은 감각 묘사를 장면마다 하나 이상 넣습니다.', '중요한 장면 직전에는 앞에서 나온 근거를 1~2문장으로 다시 짚어 줍니다.', '다음이 궁금해지는 예고 문장을 본편에 3~4번 넣습니다.', '말끝을 다양하게 씁니다. 같은 말끝을 세 번 넘게 연달아 쓰지 않습니다.', '[음악], 괄호 지시문, 단락 제목, "이름:" 형식의 화자 표기는 쓰지 않습니다. 누가 말했는지는 내레이션으로 드러냅니다.', a.avoidWords && '이 채널에서 쓰지 않는 표현: ' + a.avoidWords])}
${head(6, `유튜브 제목 ${s.titles}개 + 쇼츠 제목 3개`)}
[가장 중요한 원칙] 제목을 머릿속에서 지어내지 않습니다. 결과물을 만들 때마다 지금 유튜브에서 성과가 난 실제 제목을 먼저 찾습니다.
 1) 검색어: ${g.kw.join(', ')}
 2) 구독자 수에 비해 조회수가 높은 영상을 고릅니다. (조회수 ÷ 구독자 수)
 3) 제목마다 바탕이 된 참고 영상 번호(R1, R2...)를 남깁니다.
 4) 참고 영상을 찾지 못하면 지어내지 말고 찾지 못했다고 알립니다.
[다듬는 기준]
 - 앞부분 핵심은 40~48자 이내로 쓰고, 꼬리말은 참고 영상이 쓰는 검색어로 답니다. 예: "${tl}"
 - ${fic ? '기이한 행동의 숨은 뜻 / 내침과 역전 / 따옴표 대사 / 상식을 깨는 반응' : '뜻밖의 사실 / 잘못 알려진 상식 / 한 사람의 선택 / 숫자가 보여 주는 반전'} 네 유형이 골고루 섞이게 합니다.
 - 제목에 쓴 내용은 본편에 실제로 나와야 합니다. 과장된 낚시 표현을 쓰지 않습니다.
 - 쇼츠 제목 3개는 롱폼 제목과 겹치지 않게 짓습니다.
${head(7, `썸네일 문구 ${s.thumbs}개 + 썸네일 이미지 프롬프트 1개`)}
${list(['6장에서 찾은 참고 영상의 썸네일을 보고 글자 수, 줄 수, 인물 크기, 배치, 색 대비를 따릅니다.', '큰 글씨 줄은 8자 이내, 전체는 15자 이내로 쓰고 줄바꿈은 " / "로 표시합니다.', '대사나 금기, 상식 밖의 행동, 결정적 사물이 골고루 섞이게 합니다. 결말은 공개하지 않습니다.', '이미지 프롬프트는 주인공의 얼굴을 오른쪽에 크게, 대비되는 인물이나 배경을 뒤에 작게 둡니다. 왼쪽 1/3은 글자 자리로 비웁니다.', '남의 썸네일 그림을 베끼지 않고 구성만 참고해 새로 그립니다.', '인물 외형 문구와 [COMMON STYLE]을 함께 넣습니다.'])}
${head(8, '영상 설명란')}
 ① 첫 2줄: 핵심 갈등과 궁금증. 결말은 공개하지 않습니다.
 ② 줄거리 소개 3~5줄과 공감을 끌어내는 한 문장. 검색 키워드 2~3개를 자연스럽게 녹입니다.
 ③ 편히 보고 들을 수 있다는 청취 안내 한 줄${fic ? '과 창작 이야기임을 밝히는 한 줄' : '과 주요 출처'}
 ④ 시청자 질문 하나와 댓글·응원 부탁 한 줄
 ⑤ 해시태그 5~7개: 맨 끝에 가로 한 줄
${head(9, '태그 30개')}
 - #를 붙이지 않고 쉼표로만 구분해 가로 한 줄로 씁니다. 전체 500자를 넘지 않습니다.
 - 필수 태그: ${g.tags.split(',').join(', ')}
 - 나머지는 이번 이야기의 구체적 소재로 채웁니다.
${head(10, `첫 ${s.hookSec}초 후킹 대본 (가장 중요)`)}
[분량] ${s.hookMin}~${s.hookMax}자. 소리 내어 읽어 ${s.hookSec}초를 넘으면 줄입니다.
[내용] 본편의 실제 장면입니다. 요약이나 예고가 아닙니다.
[방식]${hooks.length > 1 ? ' 매 편 하나를 고릅니다.' : ''}
${hooks.map(h => ` - ${h.name}: ${h.rule}`).join('\n')}
[시간대별 구성]
 ${T(0)}~${T(.17)} 인사, 채널 소개, 배경 설명 없이 가장 강한 문장으로 바로 시작
 ${T(.17)}~${T(.42)} 누가 어떤 상황에 놓였고 무엇을 잃게 되는지
 ${T(.42)}~${T(.67)} 주변의 반응과 예상 밖의 태도나 사실
 ${T(.67)}~${T(.87)} 상황이 뒤집힐 수 있다는 암시와 결정적 단서
 ${T(.87)}~${T(1)} 핵심 질문을 던지고 1장의 고정 문장으로 마무리
[공개하지 않는 것] 비밀의 내용, 진짜 정체, 사건의 이유, 결말
${head(11, `후킹 이미지 씬 ${s.hookScenes}개 + 후킹 이미지 프롬프트 ${s.hookScenes}개`)}
 - 묶음 A "후킹 씬 설계"를 모두 쓴 뒤 묶음 B "후킹 이미지 프롬프트"를 이어서 씁니다.
 - 씬 하나당 약 ${hs}초, 00:00~${T(1)}에 빈틈이나 겹침이 없게 합니다.
 - 나레이션을 모두 이어 붙이면 후킹 대본 전체와 같아야 합니다.
 - 구도는 사건 전체, 인물의 감정, 갈등, 단서 클로즈업, 주변의 반응, 비밀의 암시 순으로 바꿉니다.
 - 본문에 없는 사건, 인물, 소품을 만들지 않고 비밀은 그림으로도 공개하지 않습니다.

[묶음 A 형식]
 후킹 Scene 01 | ${T(0)}~${clock(s.hookSec / s.hookScenes)}
 본문 대응: 「해당 본문 장면의 실제 구절」
 화면: / 행동: / 표정과 감정: / 카메라 연출: / 나레이션: 「후킹 대본 원문」
[묶음 B 형식]
 Hook Prompt 01 | ${T(0)}~${clock(s.hookSec / s.hookScenes)}
 (독립적으로 사용할 수 있는 영문 프롬프트 한 단락)
${head(12, '본편 대본')}
 - 공백 포함 ${num(s.min)}~${num(s.max)}자입니다. 후킹 글자 수는 포함하지 않습니다.
 - 요약하거나 나누지 않고 끝까지 씁니다.
 - 1장의 채널 인사로 시작하고, 첫 장면은 감각 묘사로 엽니다.
 - 2장 방향, 3장 장치, 4장 설계표, 5장 문체 규칙을 모두 지킵니다.
${head(13, '그림 스타일')}
[COMMON STYLE]
${styleOf(a)}

[화면 연출 원칙]
${list(['감정은 표정과 몸짓으로 분명하게 보여 줍니다.', '조명으로 새벽, 낮, 저녁, 밤, 회상을 구분합니다.', '주인공은 옷 색이나 위치로 군중과 또렷이 대비시킵니다.', '글이 있는 물건은 내용이 읽히지 않게 그립니다.'])}

[인물 시트 규칙]
${list(['이름 있는 인물과 주요 단역을 영어 30~45단어로 정의합니다.', '순서: 나이·성별 → 얼굴형·눈매 → 체형 → 머리 모양 → 옷 색과 상태 → 대표 소품 → 몸의 흔적', '인물마다 대표 색을 다르게 합니다.', '같은 인물의 문구는 모든 프롬프트에 글자 그대로 넣습니다. "same woman"처럼 줄이지 않습니다.', '세월이 흐르면 [이름_나이]로 따로 정의합니다.', '실존 유명인의 얼굴을 닮게 그리도록 지시하지 않습니다.'])}

[본편 씬 ${s.scenes}개]
 형식 (한 씬 = 두 줄)
 Scene 001 | ${clock(s.hookSec)}~${clock(s.hookSec + s.minutes * 60 / s.scenes)} | 「해당 대본 첫 구절」
 (장면 영문 프롬프트 + 등장인물 시트 문구 전체) + [COMMON STYLE]
${list([`약 ${Math.round(s.minutes * 60 / s.scenes)}초마다 한 장이며 타임코드는 후킹이 끝난 ${clock(s.hookSec)}부터 시작합니다.`, `인물 없이 사물만 보여 주는 클로즈업을 최소 ${Math.max(2, Math.min(8, Math.floor(s.scenes / 10)))}개 넣습니다.`, '같은 구도를 연달아 쓰지 않습니다. 와이드, 미디엄, 클로즈업, 어깨 너머, 로우앵글, 하이앵글, 뒷모습, 실루엣, 손 클로즈업을 고르게 섞습니다.', '씬 수를 채우려고 대본에 없는 여운 컷을 넣지 않습니다.'])}
${head(14, '자체 검토 (출력하지 않음)')}
${['장르 원칙과 제작자의 생각을 지켰는가?', fic ? '우연이 아니라 구체적인 지혜와 근거로 해결하는가?' : '숫자와 인용에 출처가 있는가?', `후킹이 본편의 실제 장면이고 ${s.hookMin}~${s.hookMax}자이며 고정 문장으로 끝나는가?`, `본편이 ${num(s.min)}~${num(s.max)}자이고 단락 제목, 화자 표기가 없는가?`, '제목과 썸네일 문구마다 참고한 실제 영상이 있는가?', '이전 편의 인물, 외형, 소재, 대사와 겹치지 않는가?', `인물 시트 문구가 줄임 없이 들어갔고 씬이 정확히 ${s.scenes}개인가?`].map(x => ` □ ${x}`).join('\n')}
${head(15, '제작자가 직접 채우는 부분')}
 - 제작자의 해설, 직접 겪거나 들은 일화, 직접 찾은 자료가 들어갈 자리를 본편에서 세 군데 제안합니다.
 - 내용은 AI가 지어내지 않습니다.
${head(16, '출력 순서')}
 1. 유튜브 제목 ${s.titles}개 + 쇼츠 제목 3개
 2. 썸네일 문구 ${s.thumbs}개 + 썸네일 이미지 프롬프트 1개
 3. 영상 설명란
 4. 태그 30개
 5. [COMMON STYLE] + [CHARACTER SHEET]
 6. 첫 ${s.hookSec}초 후킹 대본
 7. 후킹 씬 설계 ${s.hookScenes}개, 이어서 후킹 이미지 프롬프트 ${s.hookScenes}개
 8. 본편 대본 전체
 9. 본편 이미지 프롬프트 Scene 001~${String(s.scenes).padStart(3, '0')}
 10. 제작자가 직접 채울 부분${fic ? '' : ', 사실 확인 목록'}
 11. 이번 편 사용 목록 한 줄 요약

${EQ}
 주제: (여기에 입력)
 이전 사용 목록: (여기에 입력)
${EQ}`);
}

const roleOf = (i, n) => n === 1 ? 'only' : i === 0 ? 'first' : i === n - 1 ? 'last' : 'mid';
function buildShort(a) {
  const g = genreOf(a), s = specOf(a), fic = g.kind === 'fiction', arcs = byIds(ARCS_S[g.kind], a.arc), hooks = byIds(HOOKS_S[g.kind], a.hook), outro = fillCh(first(a.outro), a), E = s.eps, eps = Array.from({ length: E }, (_, i) => i + 1);
  const flow = x => E === 1 ? ` 한 편: ${x.first.split(' → ').slice(0, 2).join(' → ')} → ${x.last}` : eps.map(i => ` ${i}화: ${x[roleOf(i - 1, E)]}`).join('\n');
  const many = E > 1, series = many ? `${s.sec}초 쇼츠 ${E}부작` : `${s.sec}초 쇼츠 한 편`;
  return tail(a, `${EQ}
 ${a.channel} ${g.name} 쇼츠 제작 지침서
${EQ}

# 역할
당신은 유튜브 채널 "${a.channel}"의 ${g.name} 쇼츠 전문 제작자입니다.
시청자(${(a.audience || []).join(', ')})가 처음부터 끝까지 몰입할 수 있는 **${series}**을 제작합니다.
구조 분석이나 기법 이름은 결과물에 쓰지 않습니다. 결과물은 분석문이 아니라 자연스럽게 이어지는 ${fic ? '한 편의 이야기' : '이야기체 해설'}여야 합니다.
${ownIdea(a)}
# 절대 규칙
${list([`쇼츠만 제작합니다. 롱폼 자료는 만들지 않습니다.`, `${many ? `1화부터 ${E}화까지 ` : ''}각 화는 약 ${s.sec}초, 고정 멘트를 포함해 최대 ${Math.max(60, s.sec)}초입니다.`, `각 화는 정확히 ${s.cuts}개 장면, 이미지 프롬프트도 정확히 ${s.cuts}장입니다. 전체 ${E * s.cuts}장입니다.`, many && '모든 화는 하나의 사건과 인물로 이어지는 연속 이야기입니다.', '주제만 입력해도 추가 질문하지 않고, 부족한 설정은 스스로 정해 한 번에 끝까지 완성합니다.'])}

# 1. 세계관과 장르 원칙
${list(fixedOf(g, 'short'))}
 - 쓰지 않는 것: ${g.avoid}
${fic ? '' : ' - 날짜, 숫자, 인용에는 확인할 수 있는 근거가 있어야 합니다. 찾지 못하면 쓰지 않습니다.\n'} - 다른 채널의 인물, 사건, 대본을 가져오지 않습니다.
 - "이전 사용 목록"에 있는 이름, 사물, 대사, 반전은 다시 쓰지 않습니다.

[소재 창고] 주제에 정해져 있지 않은 부분만 여기서 고르고, 주제와 맞지 않으면 쓰지 않습니다.
${materials(a)}

# 2. 이야기 흐름
${arcs.length > 1 ? '매번 하나를 골라 씁니다. 같은 흐름을 연속으로 쓰지 않습니다.\n' : ''}${arcs.map(x => `[${x.name}] ${x.desc}\n${flow(x)}`).join('\n\n')}

이야기 장치 (매번 ${Math.min(s.useDev, (a.devices || []).length)}개를 골라 씁니다)
${deviceList(a)}
마무리 방식: ${(a.ending || []).join(' / ')}

# 3. 각 화의 역할
${E === 1 ? ` - 강한 사건이나 사실로 시작해 의문을 만들고, 앞에서 심은 단서로 반전을 준 뒤 완결합니다.
 - 마지막 한 문장은 이야기의 뜻을 돌아보게 하는 성찰형 질문입니다.` : `[1화] 궁금증
 - 평범한 일상으로 시작하지 않습니다. 사건이 일어난 순간에서 시작합니다.
 - 작은 사건 하나는 마무리하고, 새로 발견한 단서로 정체나 이유를 묻는 구체적인 질문을 던집니다.
 - 전체 진실은 공개하지 않습니다. 행동 중간에서 뚝 끊지 않습니다.
${E > 2 ? `[${E === 3 ? '2화' : `2~${E - 1}화`}] 반전과 더 큰 비밀
 - 직전 화 마지막 장면 바로 다음 순간부터 시작합니다.
 - 앞 질문 하나에 분명히 답하고 갈등을 한 단계 정리한 뒤, 다음 화에서 답할 더 깊은 질문을 던집니다.
` : ''}[${E}화] 해결
 - 직전 화 마지막 장면에서 바로 이어집니다. 새로운 수수께끼를 만들지 않습니다.
 - 앞 화에 이미 나온 행동, 물건, 말, 흉터, 침묵을 다시 써서 "그 장면이 이런 뜻이었구나" 하는 반전을 한 번 넣습니다.
 - 모든 의문을 해결하고 ${fic ? '희망적이고 따뜻하게' : '지금 말할 수 있는 결론으로'} 끝냅니다.
 - 마지막 장면은 1화 첫 장면과 대비되게 합니다. 마지막 문장은 성찰형 질문이며 다음 화를 예고하지 않습니다.`}

# 4. 첫 3초 후킹
${hooks.map(h => ` - ${h.name}: ${h.rule}`).join('\n')}
 - 이야기 안에서 실제로 성립하는 **대조 키워드 두 개**를 먼저 정하고, 각 화의 첫 1~2문장에 상반되는 두 사실을 드러냅니다.
 - 긴 배경 설명과 인물 소개는 뒤로 미룹니다. 근거 없는 과장은 쓰지 않습니다.

# 5. 등장인물 일관성
 - 사건에 직접 관여하는 핵심 인물을 최대 ${s.people}명 정합니다. 행인과 군중은 제외합니다.
 - 이름, 나이, 신분과 관계, 얼굴형, 머리, 체형, 옷 색, 소품, 흉터의 위치, 성격을 정하고 끝까지 바꾸지 않습니다.
 - 인물끼리 나이, 얼굴 윤곽, 체형, 머리, 옷 색이 뚜렷이 구분되게 합니다.
 - 1화보다 먼저 인물마다 캐릭터 시트 영문 프롬프트를 하나씩 씁니다. 정면 전신, 45도 전신, 측면 전신, 후면 전신, 얼굴 확대를 나란히 배치하고 밝은 단색 배경과 고른 조명을 씁니다.

# 6. 각 화 장면 구성
${Array.from({ length: s.cuts }, (_, i) => ` Scene ${i + 1} | ${span(s, i)} : ${i === 0 ? '가장 강한 장면 또는 직전 화에서 이어지는 장면' : i === s.cuts - 1 ? (many ? `1~${E - 1}화는 마무리 뒤 새 질문, ${E}화는 해결과 여운. 고정 멘트 포함` : '해결과 여운. 고정 멘트 포함') : i === 1 ? '인물 관계 또는 사건의 원인' : i === s.cuts - 2 ? '감정 폭발, 반전 또는 결정적 단서' : '갈등이 커지거나 중요한 사실 발견'}`).join('\n')}

각 Scene에는 **화면 / 행동 / 표정과 감정 / 카메라 연출 / 나레이션**을 모두 씁니다.

# 7. 나레이션 대본
 - 각 화 ${s.min}~${s.max}자 (고정 멘트 제외). 길면 반복 서술부터 줄입니다.
 - 말투: ${(a.tone || []).join(' / ')}
 - 나레이션 중심으로 쓰고, 대사는 누가 말했는지 서술로 자연스럽게 밝힙니다. "이름:" 표기는 쓰지 않습니다.
 - **세로형 줄바꿈**으로 씁니다. 한 문장이나 한 호흡을 한 줄에 두고, 중요한 사건과 대사는 따로 한 줄로 둡니다. 단어 하나씩 끊지 않습니다.
 - Scene 번호, 시간, 괄호, 효과음 설명을 넣지 않아 Vrew, CapCut, 타입캐스트에 그대로 붙여넣을 수 있게 합니다.
 - 교훈은 설교하지 않고 마지막 한두 문장에 담습니다.${a.avoidWords ? `\n - 쓰지 않는 표현: ${a.avoidWords}` : ''}

[고정 마무리 멘트] 각 화의 마지막 질문 뒤에 그대로 한 줄로 읽고, 그 뒤에는 아무 말도 넣지 않습니다.
${many ? ` 1~${E - 1}화: ${SHORT_CTA}\n ${E}화: ${outro}` : ` ${outro}`}

# 8. 이미지 프롬프트
[COMMON STYLE]
${styleOf(a)}

 - 영어로 쓰고 Scene과 Image의 번호(01~${String(s.cuts).padStart(2, '0')})가 정확히 대응합니다. 시나리오에 없는 장면을 만들지 않습니다.
 - 장소, 계절, 시간, 빛, 행동, 표정, 카메라를 적고, 등장인물의 외형 문구를 매번 그대로 다시 넣습니다.
 - 세로형 9:16만 씁니다. 밤 장면도 얼굴과 옷이 또렷하게 보이도록 밝힙니다.
 - 전체 장면, 관계, 갈등, 단서 클로즈업, 마무리로 구도를 바꿉니다. 두 사람이 마주 선 구도만 반복하지 않습니다.
 - 이미지 안에 읽히는 글자와 워터마크를 넣지 않습니다.

# 9. 제목과 썸네일
[가장 중요한 원칙] 결과물을 만들 때마다 지금 유튜브에서 구독자 수에 비해 조회수가 높은 실제 쇼츠를 먼저 찾고, 그 제목과 썸네일 문구의 구조를 바탕으로 만듭니다. 찾지 못하면 지어내지 말고 알립니다.
 - 검색어: ${KW_S[g.id]}, ${g.kw[0]}
 - 각 화 제목 후보 ${s.titles}개. ${s.titles > 1 ? `그중 ${Math.ceil(s.titles * 2 / 3)}개 이상에` : '제목에'} 대조 키워드를 앞쪽에 배치합니다.
 - 제목의 대조는 대본의 사실이어야 하고, 첫 나레이션과 같은 사건을 가리킵니다. 결말은 공개하지 않습니다.
 - 각 화 썸네일 문구 ${s.thumbs}개, 약 8~16자.

# 10. 설명란과 해시태그
 - 각 화 설명란: 상황, 주인공의 문제, 핵심 갈등, 궁금증을 짧게 씁니다. ${fic ? '결말은 공개하지 않습니다.' : '주요 근거를 함께 적습니다.'}
 - 설명 아래에 #해시태그 10개를 공백으로 구분해 한 줄로 씁니다.
 - 해시태그란에는 그 화에 실제로 나온 인물, 사건, 장소, 소품 키워드 10개를 # 없이 쉼표로 구분해 한 줄로 씁니다. 화마다 다르게 씁니다.

# 11. 최종 출력 형식
쇼츠 콘텐츠 (대조 키워드 한 줄)
공통 캐릭터 이미지 프롬프트
${eps.map(i => `${i}화
 1. 제목 후보 ${s.titles}개
 2. 썸네일 문구 ${s.thumbs}개
 3. 설명란
 4. 해시태그란
 5. ${s.sec}초 쇼츠 시나리오 Scene 1~${s.cuts}
 6. ${s.sec}초 나레이션 대본 (세로형)
 7. 이미지 프롬프트 ${s.cuts}장`).join('\n')}
${many ? `1~${E}화 통합 낭독 대본 (각 화의 최종 나레이션을 그대로 모음)` : ''}
이번 편 사용 목록 한 줄${fic ? '' : ', 사실 확인 목록'}

# 12. 최종 검수 (출력하지 않음)
${[many && '모든 화가 하나의 이야기이고 직전 화 마지막 장면에서 바로 이어지는가?', many && '각 화가 작은 사건을 마무리한 뒤 구체적인 질문으로 끝나는가?', many && `${E}화의 반전이 앞에서 나온 단서를 다시 쓰는가?`, `각 화가 정확히 ${s.cuts}장면, 이미지 ${s.cuts}장인가?`, '첫 3초에 대조되는 두 사실이 드러나는가?', '시나리오, 나레이션 대본, 통합 대본의 문구가 서로 같은가?', '지정된 고정 멘트가 마지막 음성인가?', '인물의 나이, 얼굴, 머리, 옷 색, 흉터가 끝까지 같은가?', '제목마다 참고한 실제 영상이 있는가?'].filter(Boolean).map(x => ` □ ${x}`).join('\n')}

${EQ}
 주제: (여기에 입력)
 이전 사용 목록: (여기에 입력)
${EQ}`);
}
// 지침서 파일만 있으면 다른 기기에서도 제작 시나리오를 이어 갈 수 있도록 설정값을 함께 저장합니다.
function settingsOf(a) { const { refs, refDate, ...rest } = a; return rest; }

// 지침서 텍스트 → {answers, spec, style}. 다른 프로그램에서 만든 지침서는 본문에서 숫자를 찾아 씁니다.
// hint: 지침서만 보고 롱폼인지 숏폼인지 알 수 없을 때 쓰는 값
function readGuide(text, hint) {
  const m = text.match(/@@(\{.*\})@@/);
  if (m) try { const a = JSON.parse(m[1]); if (genreOf(a)) return { a, fmt: a.fmt || 'long', spec: specOf(a), style: readStyle(text) || styleOf(a), kind: genreOf(a).kind, cta: first(a.hookCta) || LONG_CTA, outro: fillCh(first(a.outro), a) || OUTROS.short[0], known: true }; } catch {}
  if (looksShort(text) || (hint === 'short' && !/본편|롱폼/.test(text))) return readShort(text);
  const range = text.match(/본편[^\n]{0,40}?([\d,]{4,7})\s*~\s*([\d,]{4,7})\s*자/), sc = text.match(/씬\s*(\d{2,3})\s*개\s*\]/) || text.match(/Scene 001~(\d{2,3})/);
  const n = s => +s.replace(/,/g, ''), chars = range ? Math.round((n(range[1]) + n(range[2])) / 2) : 10000;
  const scenes = sc ? +sc[1] : Math.round(chars / 143), minutes = Math.round(chars / 333.4);
  const kind = /민담|야담|사연|전설|동화|신화/.test(text.slice(0, 600)) ? 'fiction' : 'fact';
  const cta = text.match(/후킹 마지막 문장:\s*"([^"]+)"/);
  return { a: {}, fmt: 'long', known: false, kind, cta: cta ? cta[1] : LONG_CTA, style: readStyle(text) || `${STYLES[0].en}, cinematic composition, 16:9 widescreen, no text, no letters, no subtitles, no watermark`,
    spec: { minutes, chars, min: range ? n(range[1]) : Math.round(chars * .95), max: range ? n(range[2]) : Math.round(chars * 1.05), scenes, titles: 10, thumbs: 10, people: 5, useDev: 5, hookSec: 60, hookScenes: 10, hookMin: 380, hookMax: 450 } };
}
const looksShort = t => !/본편 씬|롱폼 전문 작가/.test(t) && /쇼츠|숏폼|9:16/.test(t);
function readShort(text) {
  const n = (re, d) => +(text.match(re)?.[1] || d), st = text.match(/\*\*([A-Z][^*가-힣]{80,}?)\*\*/);
  const last = text.match(/\n3화\s*\n+([^\n]*구독[^\n]*)/), kind = /야담|민담|설화|전설|동화|신화|사연/.test(text.slice(0, 600)) ? 'fiction' : 'fact';
  return { a: { fmt: 'short' }, fmt: 'short', known: false, kind, outro: last ? last[1].trim() : OUTROS.short[0],
    spec: specShort({ eps: n(/쇼츠 (\d)부작/, 3), sec: n(/약 \**(\d\d)초/, 50), cuts: n(/정확히 (\d)개 Scene/, 5) }),
    style: (st ? st[1].replace(/\.$/, '') : STYLES[0].en) + (/9:16/.test(st?.[1] || '') ? '' : ', vertical 9:16 composition, no text, no watermark') };
}
function readStyle(text) { // 머리말 바로 아래에 영어로 적힌 그림체 문구를 찾음
  for (const m of text.matchAll(/^\s*\[(?:13-1\. )?COMMON STYLE\][^\n]*\n/gm)) {
    const s = text.slice(m.index + m[0].length).split(/\n\s*\n|\n\s*\[/)[0].replace(/\s+/g, ' ').trim();
    if (/[a-z]{4}/i.test(s) && !/[가-힣]/.test(s)) return s;
  }
  return '';
}
// 제작 시나리오에서 영상마다 바꾼 분량을 지침서 값 위에 덮어씀
function withSpec(sp, ov) {
  if (sp.fmt === 'short') return specShort({ ...sp, ...ov });
  const a = { minutes: sp.minutes, scenes: sp.scenes, hookSec: sp.hookSec, hookScenes: sp.hookScenes, titles: sp.titles, thumbs: sp.thumbs, people: sp.people, useDev: sp.useDev, ...ov };
  const r = specOf(a), same = k => +a[k] === +sp[k];
  if (same('minutes')) Object.assign(r, { chars: sp.chars, min: sp.min, max: sp.max });
  if (same('hookSec')) Object.assign(r, { hookMin: sp.hookMin, hookMax: sp.hookMax });
  return r;
}
const specLine = s => s.fmt === 'short' ? `이번 편 분량 (지침서의 숫자와 다르면 이것을 따름): ${s.eps}화, 각 화 ${s.sec}초, 각 화 장면과 이미지 ${s.cuts}개, 각 화 나레이션 ${s.min}~${s.max}자, 핵심 인물 최대 ${s.people}명, 제목 후보 ${s.titles}개, 썸네일 문구 ${s.thumbs}개` : `이번 편 분량 (지침서의 숫자와 다르면 이것을 따름): 본편 ${s.minutes}분 공백 포함 ${num(s.min)}~${num(s.max)}자, 본편 이미지 ${s.scenes}장, 후킹 ${s.hookSec}초 ${s.hookMin}~${s.hookMax}자, 후킹 이미지 ${s.hookScenes}장, 제목 ${s.titles}개, 썸네일 문구 ${s.thumbs}개, 이름 있는 인물 ${s.people}명 이하, 이야기 장치 ${s.useDev}개`;
const guideBody = text => text.split(MARK)[0].trim();

// 선택이 얼마나 겹치는지: 항목별 자카드 유사도의 평균
function overlap(a, b) {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => Array.isArray(a[k]) && Array.isArray(b[k]) && ['genre', 'arc', 'hook', 'devices', 'ending', 'tone', 'sentence', 'audience', 'comment', 'style', 'palette'].includes(k));
  if (!keys.length) return 0;
  const g = first(a.genre) === first(b.genre) ? 1 : .6;
  return Math.round(100 * g * keys.reduce((t, k) => { const A = new Set(a[k].map(String)), B = new Set(b[k].map(String)), i = [...A].filter(x => B.has(x)).length; return t + i / (A.size + B.size - i || 1); }, 0) / keys.length);
}
