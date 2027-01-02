# 나만의 지침서

롱폼과 숏폼으로 나누어, 질문에 답을 골라 지침서를 만들고(지침서 제작) 그 지침서와 주제로 제목·썸네일·대본·이미지 프롬프트를 TXT로 만드는(제작 시나리오) 웹 프로그램입니다. 로그인이 없고, 만든 내용은 각자의 브라우저에만 저장됩니다.

## 바로 써 보기
`docs/index.html`을 크롬에서 엽니다. 설정에 API 키를 넣으면 모든 기능이 됩니다.

## 수강생에게 주소로 나눠 주기

### 방법 A. 파일 하나만 올리기
GitHub Pages로 배포합니다: 저장소 Settings → Pages → Deploy from a branch → `main`, `/docs`. 다른 무료 정적 호스팅에 `docs/index.html`을 올려도 됩니다. 수강생마다 유튜브 키와 Gemini 키를 각자 넣습니다.

### 방법 B. Cloudflare Worker (권장)
운영자의 유튜브 키 하나를 서버에 숨겨 두어 수강생은 유튜브 키가 필요 없습니다. 실제 썸네일 그림도 AI가 직접 보고 구성을 참고합니다.

```bash
npx wrangler login
```
```bash
npx wrangler deploy
```
```bash
npx wrangler secret put YOUTUBE_API_KEY
```

같은 검색은 하루 동안 저장해 다시 쓰므로 유튜브 검색 횟수를 아낍니다.

## 비용
| 항목 | 무료 범위 | 넘을 때 |
|---|---|---|
| 호스팅 | Cloudflare 무료 요금제 | 보통 넘지 않음 |
| 유튜브 조사 | 키 하나에 검색 하루 100회 | 수강생이 자기 키 사용 |
| 지침서 만들기 | 무제한 (AI를 쓰지 않음) | - |
| 자료 만들기: 복사 방식 | 쓰던 AI 그대로 | - |
| 자료 만들기: 자동 방식 | Gemini 무료 등급. 2026년 말 기준 기본 모델 하루 20회 안팎으로 알려짐 | 다음 날 이어서, 또는 유료 전환 |

유료로 쓰면 60분 영상 한 편의 글 자료는 약 1달러 안팎으로 추정합니다(Flash 입력 100만 토큰당 1.5달러, 출력 7.5달러 기준. 실측값이 아님). 이미지와 음성 제작 비용은 들어 있지 않습니다. 무료 한도와 요금은 자주 바뀌므로 Google AI Studio에서 확인하세요.

## 고치기
- 질문과 선택지: `src/data.js`에서 `|새 선택지`를 덧붙입니다.
- 화면 디자인: `src/style.css`, 3D 그림은 `docs/img/` (직접 렌더링함. `docs/index.html`과 함께 올려야 그림이 보임)
- 지침서 문장: `src/guide.js` (롱폼 `buildLong`, 숏폼 `buildShort`)
- 숏폼 제작 과정과 TXT 모양: `src/short.js`
- 고친 뒤 `node build.mjs`를 실행하면 `docs/index.html`이 새로 만들어집니다.
- 확인: `node test/unit.mjs`, `node test/worker.mjs`, `node test/e2e.cjs`(Playwright 필요)
