// src/ 파일을 합쳐 docs/index.html 한 파일로 만듭니다: node build.mjs
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import { createHash } from 'node:crypto';
const src = ['data', 'guide', 'engine', 'short', 'app'].map(f => r(`src/${f}.js`, 'utf8')).join('\n').replaceAll('</script', '<\\/script');
const v = createHash('sha256').update(src + r('src/style.css') + r('build.mjs') + readdirSync('docs/img').map(f => r('docs/img/' + f, 'base64')).join()).digest('hex').slice(0, 8), js = `const VERSION = '${v}';\n${src}`;
w('docs/version.json', JSON.stringify({ v }));
w('docs/index.html', `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>나만의 지침서</title><meta name="theme-color" content="#170b20"><meta name="description" content="질문에 답을 골라 내 채널만의 영상 지침서와 제작 자료를 만듭니다.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23e8173a'/%3E%3Cpath d='M12 9.5v13l11-6.5z' fill='white'/%3E%3C/svg%3E">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<style>${r('src/style.css', 'utf8')}</style></head><body>
<header><button data-go="home"><i aria-hidden="true"></i>나만의 지침서</button><button data-go="hub" class="in"></button><button data-go="wizard" class="in">지침서 제작</button><button data-go="studio" class="in">제작 시나리오</button><button data-go="settings">설정</button></header>
<main id="app"></main><div id="toast" role="status"></div><script>${js}</script></body></html>`);
