// R85: 导航全链走查 — footNav off-by-one 回归 + 页间衔接 + 无自指
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click:{}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
T.app.pExample();
// ① 主流程页(2-8)每页都有 prev(i-1) 和 next(i+1) 的 goto
const flowPages = [1,2,3,4,5,6,7];
let chainOk = true;
for(const i of flowPages){
  T.app.goto(i);
  const gos = [...new Set([...elems['main'].innerHTML.matchAll(/app\.goto\((\d)\)/g)].map(m=>+m[1]))];
  if(!gos.includes(i-1) || !gos.includes(i+1)){ chainOk = false; console.log('  页'+(i+1)+'断链: '+gos.join(',')); }
}
ok(chainOk, '① 页2-8 prev/next 全衔接(设计→控制→实现连续动线)');
// ② 无自指(下一步指向自己)
let selfRef = [];
for(let i=0;i<10;i++){
  T.app.goto(i);
  const gos = [...new Set([...elems['main'].innerHTML.matchAll(/app\.goto\((\d)\)/g)].map(m=>+m[1]))];
  if(gos.includes(i)) selfRef.push('页'+(i+1));
}
ok(selfRef.length===0, '② 无自指按钮'+(selfRef.length?' → '+selfRef.join(','):''));
// ③ 页2(需求)的下一步必须去页3(架构) — 基线以来 off-by-one 的核心症状
T.app.goto(1);
const p2 = elems['main'].innerHTML;
ok(p2.includes('app.goto(2)') && p2.includes('下一步'), '③ 需求页"下一步"→架构页(历史off-by-one症状)');
// ④ BOM(页6) 衔接控制架构(页7) — 阶段桥
T.app.goto(5);
ok(elems['main'].innerHTML.includes('app.goto(6)'), '④ BOM→控制架构 阶段桥');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
