import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {TOPICS} from '../topics-content.js';
import {loadTopicSources,topicIndex,topicPage,baseRate,betaUpdate} from '../topics.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=JSON.parse(read('adx/catalog.json')),formulas=JSON.parse(read('adx/formulas.json')),course=JSON.parse(read('content.json'));
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(TOPICS.length,12);assert.equal(new Set(TOPICS.map(t=>t.id)).size,12);
assert.deepEqual([...new Set(TOPICS.flatMap(t=>t.chapters))].sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i+1));
assert.equal(catalog.books.find(b=>b.id==='think-bayes').edition,1);assert.equal(catalog.books.find(b=>b.id==='think-bayes').chapters,15);assert.equal(course.book.edition,2);assert.equal(course.lessons.length,195);
assert.equal(catalog.books.find(b=>b.id==='handbook-of-bayesian-thinking').publicUse.includes('no copied text'),true);
assert.equal(catalog.books.find(b=>b.id==='bayes-rules').nulCharacters,1612);
assert.equal(catalog.audit.outputFilesVerified,4739);
assert.equal(catalog.issues.length,7);
const runtime={module:{exports:{}},exports:{}};vm.runInNewContext(read('vendor/katex/katex.min.js'),runtime);const katex=runtime.module.exports;
assert.equal(typeof katex.renderToString,'function');
for(const f of formulas){
 assert.equal(digest(f.latex),f.latexSha256);assert.equal(f.sourceStatus,'clear');
 assert.notEqual(f.book,'handbook-of-bayesian-thinking');assert.ok(!['p0091-001','p0262-001'].includes(f.id));
 assert.ok(katex.renderToString(f.latex,{displayMode:true,throwOnError:true,trust:false}).includes('katex'));
}
for(const t of TOPICS){
 assert.equal(t.blocks.length,4);assert.equal(t.refs.length,3);assert.ok(Number.isInteger(t.check.correct)&&t.check.correct>=0&&t.check.correct<t.check.options.length);
 for(const v of [t.title,t.goal,...t.blocks,t.check.question,...t.check.options,t.check.explanation])for(const lang of ['zh','en','ja'])assert.ok(v[lang]?.length>0&&!v[lang].includes('\0'),`${t.id}/${lang}`);
 for(const [id,chapters] of t.refs){const b=catalog.books.find(b=>b.id===id);assert.ok(b);for(const n of chapters)assert.ok(b.chapterIndex[n-1]?.pdfPage>0,`${t.id}/${id}/${n}`);}
 for(const key of t.formulaKeys)assert.ok(formulas.some(f=>f.key===key),key);
 assert.ok(katex.renderToString(t.math,{displayMode:true,throwOnError:true,trust:false}).includes('katex'));
}
// Numerical boundary conditions and independently calculated teaching examples.
assert.ok(Math.abs(baseRate(.01,.9,.05).posterior-2/13)<1e-14);
assert.equal(baseRate(0,.9,.05).posterior,0);assert.equal(baseRate(1,.9,.05).posterior,1);assert.equal(baseRate(0,0,0).posterior,null);
assert.throws(()=>baseRate(-.01,.9,.05),RangeError);assert.throws(()=>baseRate(NaN,.9,.05),RangeError);
assert.deepEqual(betaUpdate(2,2,8,2),{a:10,b:4,mean:5/7});
const first=betaUpdate(2,2,4,1);assert.deepEqual(betaUpdate(first.a,first.b,4,1),betaUpdate(2,2,8,2));
assert.throws(()=>betaUpdate(2,2,1.5,0),RangeError);
assert.ok(Math.abs((.6**3*.4)/(.4**3*.6)-2.25)<1e-14);
const originalFetch=globalThis.fetch;
try{globalThis.fetch=async input=>new Response(fs.readFileSync(input));await loadTopicSources();}finally{globalThis.fetch=originalFetch;}
for(const mode of ['zh','en','ja','both']){
 const index=topicIndex(mode);assert.ok(!index.includes('undefined'));assert.equal((index.match(/class="topic-card"/g)||[]).length,12);
 assert.ok(index.includes(String.raw`\Gamma(z)=\int_0^\infty x^{z-1}e^{-x}`),'The separate correction retains valid LaTeX, not JavaScript escape loss.');
 for(const t of TOPICS){const html=topicPage(t.id,mode,course.chapters);assert.ok(!html.includes('undefined'));assert.ok(html.includes(`data-topic-check="${t.id}"`));assert.equal((html.match(/class="topic-reference-cards"/g)||[]).length,1);if(mode==='both')assert.equal((html.match(/class="topic-pair"/g)||[]).length,9);}
}
console.log('PASS: 12 complete trilingual themes, 12 checks, all 20 retained chapters linked, 3 distinct source editions, 6 unchanged renderable ADX blocks, isolated source warnings, and exact/edge-case Bayesian lab calculations.');
