// node test/unit.mjs
import { readFileSync as r, readdirSync } from 'node:fs'; import assert from 'node:assert';
const M = new Function(['data','guide','engine'].map(f => r(`src/${f}.js`,'utf8')).join('\n') + ';return {GENRES,ARCS,HOOKS,DEVICES,ENDINGS,ORIGINAL,buildGuide,readGuide,withSpec,splitScript,planComps,likeness,overlap,specOf,clock}')();
for (const g of M.GENRES) for (const n of [0,1]) {
  const k=g.kind,a={genre:[g.id],channel:'채널',view:'시선',arc:M.ARCS[k].slice(0,n+1).map(x=>x.id),hook:[M.HOOKS[k][0].id],devices:M.DEVICES[k].slice(0,6),ending:[M.ENDINGS[k][0]],minutes:['12'],scenes:['37'],hookSec:['45'],hookScenes:['8'],titles:['5'],thumbs:['3'],people:['4'],useDev:['3'],tone:['a'],sentence:['b'],audience:['c'],comment:['d'],style:['ink'],palette:['blue'],own:['e'],intro:['안녕 {채널}'],outro:['끝 {채널}'],hookCta:['이제']};
  g.qs.forEach(x=>a[x.id]=x.opts.slice(0,x.max));
  const t=M.buildGuide(a); assert(!/undefined|NaN|\[object|\{채널\}/.test(t.split('@@')[0]), t.match(/.{40}(undefined|NaN|\[object)/)?.[0]);
  const s=M.readGuide(t); assert(s.known&&s.spec.scenes===37&&s.spec.hookScenes===8&&s.spec.titles===5&&s.style.includes('ink wash'));
  assert(t.includes('00:45부터'));
}
for (const n of [1,20,37,140,400]) { const t=Array.from({length:300},(_,i)=>`${'가나다 '.repeat(3+i%15)}문장입니다.`).join(' '); const c=M.splitScript(t,n); assert.equal(c.length,n); assert(c.every(x=>x.length)); assert.equal(c.join('').replace(/\s/g,''),t.replace(/\s/g,'')); }
for (const n of [8,37,140]) { const c=M.planComps(n); assert(c.every((x,i)=>x!==c[i-1])); }
assert(M.likeness('늙은 의원이 품은 비밀','늙은 의원이 품은 비밀 | 야담')===1 && M.likeness('늙은 의원','젊은 과학자')<.3);
assert.equal(M.overlap(M.ORIGINAL.a,M.ORIGINAL.a),100); assert.equal(M.clock(59.6),'01:00');
const old=process.argv[2]; if (old) { const g=M.readGuide(r(old,'utf8')); console.log(g); assert(g.spec.scenes===140&&g.spec.min===19000&&g.kind==='fiction'); }
console.log('unit ok');
