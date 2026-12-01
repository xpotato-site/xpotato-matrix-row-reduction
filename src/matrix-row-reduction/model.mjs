const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a};
export function rat(n,d=1n){if(d===0n)throw new Error('分母には0以外の整数を入れてください。');if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]}
const add=(a,b)=>rat(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const mul=(a,b)=>rat(a[0]*b[0],a[1]*b[1]);
const neg=([n,d])=>[-n,d];const nz=a=>a[0]!==0n;
export const fmt=([n,d])=>d===1n?n.toString():n+'/'+d;
export function parseRat(raw){
 let s=raw.normalize('NFKC').replaceAll('−','-').trim();
 if((s.match(/\d/g)||[]).length>24)throw Error('数値は1項につき24桁以内です。');
 let m=s.match(/^([+-]?\d+)\/([+-]?\d+)$/);if(m)return rat(BigInt(m[1]),BigInt(m[2]));
 m=s.match(/^([+-]?)(\d*)(?:\.(\d*))?$/);if(!m||!(m[2]||m[3]))throw Error('整数、小数または分数（例：-3/4）で入力してください。');
 const places=m[3]||'';return rat((m[1]==='-'?-1n:1n)*BigInt((m[2]||'0')+places),10n**BigInt(places.length));
}
const tokenize=s=>s.includes(',')?s.split(',').map(t=>t.trim()):s.trim().split(/\s+/);
export function parseMatrix(text){
 if(typeof text!=='string'||text.length>6000)throw Error('入力が長すぎます。');
 const raw=text.trim().normalize('NFKC');if(!raw)throw Error('係数と右辺を1行ずつ入力してください。');
 const lines=raw.split(/\r?\n/);if(lines.length>8)throw Error('式は8本までです。');
 let expected;return lines.map((line,i)=>{
  let t;if(line.includes('|')){
   const parts=line.split('|');if(parts.length!==2||!parts[0].trim()||!parts[1].trim()||tokenize(parts[1]).length!==1)throw Error((i+1)+'行目：縦線の右側に、右辺を1個入れてください。');
   t=[...tokenize(parts[0]),parts[1].trim()];
  }else t=tokenize(line);
  if(t.length<2||t.length>9)throw Error((i+1)+'行目：係数を1〜8個と、右辺を1個入れてください。');
  if(expected&&t.length!==expected)throw Error((i+1)+'行目：係数の個数が1行目と違います。');expected=t.length;
  return t.map((v,j)=>{try{return parseRat(v)}catch(e){throw Error((i+1)+'行'+(j+1)+'列：'+e.message)}});
 });
}
const copy=a=>a.map(row=>row.slice());
export function solve(text){
 const matrix=parseMatrix(text),a=copy(matrix),m=a.length,n=a[0].length-1,steps=[],pivots=[];
 const emit=(op)=>steps.push({op,matrix:copy(a)});
 for(let j=0,i=0;j<n&&i<m;j++){
  let p=i;while(p<m&&!nz(a[p][j]))p++;if(p===m)continue;
  if(p!==i){[a[i],a[p]]=[a[p],a[i]];emit({type:'swap',i,k:p,col:j});}
  let v=a[i][j];if(fmt(v)!=='1'){const factor=rat(v[1],v[0]);a[i]=a[i].map(x=>mul(x,factor));emit({type:'scale',i,factor,col:j});}
  for(let k=0;k<m;k++)if(k!==i&&nz(a[k][j])){
   const factor=neg(a[k][j]);a[k]=a[k].map((x,t)=>add(x,mul(factor,a[i][t])));emit({type:'add',i:k,k:i,factor,col:j});
  }
  pivots.push(j);i++;
 }
 const contradiction=a.findIndex(row=>row.slice(0,n).every(v=>!nz(v))&&nz(row[n]));
 const free=Array.from({length:n},(_,i)=>i).filter(i=>!pivots.includes(i));
 const solutions=contradiction!==-1?[]:Array.from({length:n},(_,i)=>{
   const k=pivots.indexOf(i);
   if(k===-1)return {constant:rat(0n),terms:[{free:i,coef:rat(1n)}]};
   return {constant:a[k][n],terms:free.filter(f=>nz(a[k][f])).map(f=>({free:f,coef:neg(a[k][f])}))};
 });
 return {initial:matrix,final:a,steps,n,m,pivots,free,rank:pivots.length,rankAug:pivots.length+(contradiction>=0?1:0),kind:contradiction>=0?'none':free.length?'infinite':'unique',contradiction,solutions};
}
const idx=(n,latex)=>latex?'_{'+(n+1)+'}':String(n+1).replace(/[0-9]/g,d=>'₀₁₂₃₄₅₆₇₈₉'[+d]);
const num=(q,tex)=>tex&&q[1]!==1n?(q[0]<0n?'-':'')+'\\frac{'+(q[0]<0n?-q[0]:q[0])+'}{'+q[1]+'}':fmt(q);
export const variable=(j,tex=false)=>'x'+idx(j,tex);
export function expression(sol,free,tex=false){
 let out=nz(sol.constant)?num(sol.constant,tex):'';
 for(const term of sol.terms){
  const a=term.coef,minus=a[0]<0n,mag=minus?neg(a):a;
  const op=minus?(out?' − ':'−'):(out?' + ':'');
  out+=op+(fmt(mag)==='1'?'':num(mag,tex))+'t'+idx(free.indexOf(term.free),tex);
 }
 return (out||'0').replaceAll('−',tex?'-':'−');
}
export function opName(op,tex=false){
 const r=n=>'R'+idx(n,tex),left=tex?' \\leftarrow ':' ← ',swap=tex?' \\leftrightarrow ':' ↔ ';
 if(op.type==='swap')return r(op.i)+swap+r(op.k);
 if(op.type==='scale')return r(op.i)+left+num(op.factor,tex)+r(op.i);
 const f=op.factor,mag=f[0]<0n?neg(f):f;
 return r(op.i)+left+r(op.i)+(f[0]<0n?(tex?' - ':' − '):' + ')+(fmt(mag)==='1'?'':num(mag,tex))+r(op.k);
}
export function matrixTeX(a){
 const n=a[0].length-1;
 return '\\left[\\begin{array}{'+'r'.repeat(n)+'|r}'+a.map(row=>row.map(q=>num(q,true)).join(' & ')).join(' \\\\ ')+'\\end{array}\\right]';
}
export function equationTex(r){if(r.kind==='none')return '\\varnothing';return '\\begin{aligned}'+r.solutions.map((s,i)=>variable(i,true)+' &= '+expression(s,r.free,true)).join(' \\\\ ')+'\\end{aligned}'+(r.free.length?'\\quad (t\\in\\mathbb{R}^{'+r.free.length+'})':'');}
export function traceTeX(r){return '\\[\n\\begin{gathered}\n'+[matrixTeX(r.initial),...r.steps.map(s=>'\\xrightarrow{'+opName(s.op,true)+'} '+matrixTeX(s.matrix)),equationTex(r)].join(' \\\\\n')+'\n\\end{gathered}\n\\]';}
