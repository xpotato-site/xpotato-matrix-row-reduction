import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solve,parseMatrix,parseRat,fmt,expression,traceTeX,opName,rat} from '../src/matrix-row-reduction/model.mjs';
const sols=r=>r.solutions.map(s=>expression(s,r.free));
test('decimal/fraction normalization and international input',()=>{
 for(const [inp,want] of [['−０．５','-1/2'],['+.20','1/5'],['3/-12','-1/4'],['-0.','0'],['-12/-18','2/3']])assert.equal(fmt(parseRat(inp)),want);
 assert.deepEqual(parseMatrix('１， ２｜３\n４\t５ ６').map(row=>row.map(fmt)),[['1','2','3'],['4','5','6']]);
});
test('reject irregular rows, ambiguity, oversized input, decimal denominator, zero division',()=>{
 for(const v of ['','2 1 5\n1 2','1,,2','3 | 1 4','3 | 1 | 2','1 /2 | 8','1 1/0 | 2','NaN | 2','1e20 | 0','3.5/2 | 0','0. | .','1|2\n\n1|1',Array(10).fill('1').join(' '),'1'.repeat(25)+'|1',Array(9).fill('1|1').join('\n')])assert.throws(()=>solve(v),undefined,v);
});
test('rectangular, consistent extra row, zero coefficients, inconsistent and free variables',()=>{
 const a=solve('1 1 | 3\n 2 2 | 6\n1 -1 | 1');assert.deepEqual(sols(a),['2','1']);assert.equal(a.rank,2);
 const b=solve('0 1 2 | 5\n0 0 0 | 0');assert.deepEqual(sols(b),['t₁','5 − 2t₂','t₂']);assert.equal(b.rankAug,1);
 const c=solve('0 0 | 1\n0 0 | -3');assert.deepEqual([c.kind,c.rank,c.rankAug,c.steps.length],['none',0,1,0]);
 const d=solve('0 0 | 0');assert.deepEqual(sols(d),['t₁','t₂']);
});
test('exact beyond IEEE safe integer and terminating decimals',()=>{
 assert.deepEqual(sols(solve('9007199254740993 | 9007199254740992')),['9007199254740992/9007199254740993']);
 assert.deepEqual(sols(solve('0.1 0.2 | 1.2\n0.2 -0.1 | 0.4')),['4','4']);
});
test('every emitted step is exactly its labeled row operation; start is immutable',()=>{
 const t='0 3 5 | -2\n-1/7 2 1 | 1/5\n2 0 4 | 0',r=solve(t);let p=r.initial;
 assert.deepEqual(p,parseMatrix(t));
 const sumMul=([u,v],[a,b],[c,d])=>rat(u*b*d+v*a*c,v*b*d);
 for(const {op:o,matrix} of r.steps){
   const verifier=p.map(row=>row.slice());
   if(o.type==='swap')[verifier[o.i],verifier[o.k]]=[verifier[o.k],verifier[o.i]];
   if(o.type==='scale')verifier[o.i]=p[o.i].map(([a,b])=>rat(a*o.factor[0],b*o.factor[1]));
   if(o.type==='add')verifier[o.i]=p[o.i].map((q,j)=>sumMul(q,o.factor,p[o.k][j]));
   assert.deepEqual(verifier,matrix);p=matrix;
 }
 assert.deepEqual(p,r.final);
 assert.deepEqual(r.initial,parseMatrix(t));
});
test('729 integer 2x2 systems agree with independent determinant classification and Cramer solution',()=>{
 let n=0;const W=[-1,0,1];
 for(const a of W)for(const b of W)for(const c of W)for(const d of W)for(const e of W)for(const f of W){
   const det=a*d-b*c,u=e*d-b*f,v=a*f-e*c;
   const kind=det?'unique':(u||v||(!a&&!b&&e)||(!c&&!d&&f))?'none':'infinite';
   const r=solve(a+' '+b+'|'+e+'\n'+c+' '+d+'|'+f);assert.equal(r.kind,kind);
   if(det)assert.deepEqual(r.solutions.map(s=>s.constant),[rat(BigInt(u),BigInt(det)),rat(BigInt(v),BigInt(det))]);n++;
 }
 assert.equal(n,729);
});
test('free parameter expressions satisfy every source equation at multiple exact values',()=>{
 const r=solve('2 1 -3 0 | 2\n4 2 -6 0 | 4\n0 1 0 1 | 1');
 const plus=([n,d],[p,q])=>rat(n*q+d*p,d*q),times=([n,d],[p,q])=>rat(n*p,d*q);
 for(const f of [[rat(-5n),rat(2n,3n)],[rat(1n,4n),rat(-1n)],[rat(0n),rat(0n)]]){
  const x=r.solutions.map(s=>s.terms.reduce((v,t)=>plus(v,times(t.coef,f[r.free.indexOf(t.free)])),s.constant));
  for(const row of r.initial)assert.deepEqual(x.reduce((v,h,j)=>plus(v,times(h,row[j])),rat(0n)),row[r.n]);
 }
});
test('step export uses fractions, TeX arrays, operations and solution; no division by zero',()=>{
 const r=solve('0 2 | 1\n1 1 | 0');assert.equal(opName(r.steps[0].op),'R₁ ↔ R₂');const t=traceTeX(r);assert.match(t,/\\frac\{1\}\{2\}/);assert.match(t,/\\leftrightarrow/);
 assert.ok(t.startsWith('\\[')&&t.endsWith('\\]'));assert.match(traceTeX(solve('0 | 1')),/\\varnothing/);
});
