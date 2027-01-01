// node test/unit.mjs [롱폼 지침서] [숏폼 지침서]
import { readFileSync as r, readdirSync } from 'node:fs'; import assert from 'node:assert';
const M = new Function(['data','guide','engine','short'].map(f => r(`src/${f}.js`,'utf8')).join('\n') + ';return {GENRES,ARCS,HOOKS,DEVICES,ENDINGS,ORIGINALS,ARCS_S,HOOKS_S,ENDINGS_S,OUTROS,drawMaterials,newJob,chatPrompts,buildGuide,readGuide,withSpec,splitScript,planComps,likeness,overlap,specOf,clock}')();
for (const g of M.GENRES) for (const n of [0,1]) {
  const k=g.kind,a={genre:[g.id],channel:'채널',idea:'내생각',mat:M.drawMaterials(g),arc:M.ARCS[k].slice(0,n+1).map(x=>x.id),hook:[M.HOOKS[k][0].id],devices:M.DEVICES[k].slice(0,6),ending:[M.ENDINGS[k][0]],minutes:['12'],scenes:['37'],hookSec:['45'],hookScenes:['8'],titles:['5'],thumbs:['3'],people:['4'],useDev:['3'],tone:['a'],sentence:['b'],audience:['c'],comment:['d'],style:['ink'],palette:['blue'],outro:['끝 {채널}']};
  const t=M.buildGuide(a); assert(!/undefined|NaN|\[object|\{채널\}/.test(t.split('@@')[0]), t.match(/.{40}(undefined|NaN|\[object)/)?.[0]);
  const s=M.readGuide(t); assert(s.known&&s.spec.scenes===37&&s.spec.hookScenes===8&&s.spec.titles===5&&s.style.includes('ink wash'));
  assert(t.includes('00:45부터')&&t.includes('내생각')&&t.includes('끝 채널'));
  // 숏폼
  for (const eps of [1,2,3,5]) { const b={fmt:'short',genre:[g.id],channel:'채널',idea:'내생각',mat:M.drawMaterials(g,'short'),arc:M.ARCS_S[k].slice(0,n+1).map(x=>x.id),hook:[M.HOOKS_S[k][n].id],devices:M.DEVICES[k].slice(0,6),ending:[M.ENDINGS_S[k][0]],eps:[String(eps)],sec:['40'],cuts:['4'],titles:['3'],thumbs:['3'],people:['4'],useDev:['3'],tone:['a'],audience:['c'],style:['fairy'],palette:['warm'],outro:['끝 {채널}']};
    const w=M.buildGuide(b); assert(!/undefined|NaN|\[object|\{채널\}/.test(w.split('@@')[0]), w.match(/.{40}(undefined|NaN|\[object)/)?.[0]);
    assert(g.id!=='folk'||!w.includes('60세 이상')); const q=M.readGuide(w); assert(q.known&&q.fmt==='short'&&q.spec.eps===eps&&q.spec.cuts===4&&q.outro==='끝 채널'&&q.style.includes('9:16')&&!q.style.includes('16:9 '));
    const j=M.newJob({guide:w,topic:'t',refs:[],over:{}}); assert.equal(j.steps.filter(x=>x.startsWith('eps')).length,eps); assert(j.arc&&j.hook); }
}
for (const n of [1,20,37,140,400]) { const t=Array.from({length:300},(_,i)=>`${'가나다 '.repeat(3+i%15)}문장입니다.`).join(' '); const c=M.splitScript(t,n); assert.equal(c.length,n); assert(c.every(x=>x.length)); assert.equal(c.join('').replace(/\s/g,''),t.replace(/\s/g,'')); }
for (const n of [8,37,140]) { const c=M.planComps(n); assert(c.every((x,i)=>x!==c[i-1])); }
assert(M.likeness('늙은 의원이 품은 비밀','늙은 의원이 품은 비밀 | 야담')===1 && M.likeness('늙은 의원','젊은 과학자')<.3);
for (const f of ['long','short']) assert.equal(M.overlap(M.ORIGINALS[f].a,M.ORIGINALS[f].a),100); assert.equal(M.clock(59.6),'01:00');
const old=process.argv[2]; if (old) { const g=M.readGuide(r(old,'utf8')); assert(g.fmt==='long'&&g.spec.scenes===140&&g.spec.min===19000&&g.kind==='fiction'); }
const os=process.argv[3]; if (os) { const g=M.readGuide(r(os,'utf8')); console.log(g); assert(g.fmt==='short'&&g.kind==='fiction'&&g.spec.eps===3&&g.spec.sec===50&&g.spec.cuts===5&&g.spec.ends.join()==='8,18,30,42,50'&&g.outro==='구독과 좋아요를 누르시면 집안이 평안해 지실겁니다'&&/^Traditional Korean Joseon/.test(g.style)); }
console.log('unit ok');
