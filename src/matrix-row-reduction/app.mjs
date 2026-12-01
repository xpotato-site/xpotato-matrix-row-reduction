import {solve,fmt,opName,expression,variable,traceTeX} from './model.mjs';
const $=id=>document.getElementById(id);
const examples={unique:'2  1 | 5\n1 -1 | 1',fraction:'2  1 | 1\n1 -1 | 0',infinite:'1  2 -1 | 3\n2  4 -2 | 6',none:'1  1 | 2\n2  2 | 5',swap:'0  1 | 4\n1  2 | 11'};
let state=null,pos=0;
const el=(name,txt)=>{const e=document.createElement(name);if(txt!==undefined)e.textContent=txt;return e};
function announce(text,error=false){$('notice').textContent=text;$('notice').classList.toggle('error',error);$('system').setAttribute('aria-invalid',String(error));}
function reset(){state=null;pos=0;$('result').hidden=true;$('work').hidden=true;$('tex').value='';$('copy-state').textContent='';$('export').open=false;}
function paintStep(){
 const r=state,s=r.steps[pos-1],before=pos>1?r.steps[pos-2].matrix:r.initial,mat=s?.matrix||r.initial;
 const t=$('table'),head=el('thead'),headrow=el('tr');
 for(const txt of ['行',...Array.from({length:r.n},(_,i)=>variable(i)),'右辺']){const th=el('th',txt);th.scope='col';headrow.append(th)}
 head.append(headrow);const body=el('tbody');
 mat.forEach((row,i)=>{const tr=el('tr'),th=el('th','R'+(i+1));th.scope='row';tr.append(th);let changed=false;
  row.forEach((x,j)=>{const td=el('td',fmt(x));if(s&&fmt(x)!==fmt(before[i][j])){td.classList.add('changed');td.setAttribute('aria-label',fmt(before[i][j])+'から'+fmt(x)+'に変更');changed=true}tr.append(td)});if(changed)tr.classList.add('changed');body.append(tr);
 });t.replaceChildren(head,body);$('counter').textContent=pos+' / '+r.steps.length;$('previous').disabled=pos===0;$('next').disabled=pos===r.steps.length;
 $('operation').textContent=s?opName(s.op):'はじめの行列';
 $('reason').textContent=!s?(r.steps.length?'縦線の右が右辺です。次へ進むと、値が変わった欄に下線が付きます。':'行を変形せずに解を読み取れます。'):s.op.type==='swap'?(s.op.i+1)+'行目と'+(s.op.k+1)+'行目を交換し、基準の係数を0以外にします。':s.op.type==='scale'?(s.op.i+1)+'行目を'+fmt(s.op.factor)+'倍し、'+variable(s.op.col)+'の係数を1にします。':(s.op.i+1)+'行目から'+variable(s.op.col)+'の項を消します。';
}
function run(){
 try{const r=solve($('system').value);state=r;pos=0;$('result').hidden=false;$('work').hidden=false;$('export').open=false;$('ranks').open=false;$('copy-state').textContent='';
 $('kind').textContent={unique:'解は1組',infinite:'解は無数',none:'解なし'}[r.kind];
 $('solutions').replaceChildren(...r.solutions.map((s,i)=>el('li',variable(i)+' = '+expression(s,r.free))));
 $('why').textContent=r.kind==='none'?'変形後の'+(r.contradiction+1)+'行目は 0 = '+fmt(r.final[r.contradiction][r.n])+' となり、矛盾します。':r.kind==='infinite'?(r.free.length===1?'t₁ は任意の実数です。':'t₁ から t'+String(r.free.length).replace(/[0-9]/g,d=>'₀₁₂₃₄₅₆₇₈₉'[+d])+' は、それぞれ独立に選べる実数です。'):'';
 $('rank-content').textContent='係数行列の階数 '+r.rank+' ／ 拡大係数行列の階数 '+r.rankAug+' ／ 変数 '+r.n+'個';
 $('tex').value=traceTeX(r);paintStep();announce('計算しました。');
 }catch(e){reset();announce(e.message,true);$('system').focus()}
}
$('system').value=examples.unique;$('form').addEventListener('submit',e=>{e.preventDefault();run()});
$('system').addEventListener('input',()=>{reset();$('example').value='';announce('入力を変更しました。計算し直してください。')});
$('system').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}});
$('example').addEventListener('change',()=>{const s=examples[$('example').value];if(s){$('system').value=s;run()}});
$('previous').addEventListener('click',()=>{if(state&&pos>0){pos--;paintStep()}});
$('next').addEventListener('click',()=>{if(state&&pos<state.steps.length){pos++;paintStep()}});
$('copy').addEventListener('click',async()=>{if(!state)return;try{await navigator.clipboard.writeText($('tex').value);$('copy-state').textContent='コピーしました。'}catch{$('tex').focus();$('tex').select();$('copy-state').textContent='選択した数式をコピーしてください。'}});
run();announce('');
