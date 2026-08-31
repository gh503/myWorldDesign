const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(){return null;}, setItem(){}, removeItem(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 毁损数组自愈 + toggle 不崩
T.state.req.funcs = 'th';
let crashed='';
try { T.app.toggle('funcs','th'); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && Array.isArray(T.state.req.funcs), '① 毒字段自愈为数组'+(crashed?' 崩→ '+crashed:''));
// ② 语义: 旧值'th'被理解为已选, toggle=取消
ok(JSON.stringify(T.state.req.funcs)==='[]', '② 旧值按已选理解→再点取消');
// ③ 未知 group → 空数组起用
crashed='';
try { T.app.toggle('nosuch','x'); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && Array.isArray(T.state.req.nosuch) && T.state.req.nosuch.includes('x'), '③ 未知组自建数组');
// ④ 全方法非DOM面 fuzz
const domOnly = ['importJSON','dbFilter','dbCat','cgCopy','closeModal'];
const fuzz = [null, undefined, 0, -1, '', 'x', {}, []];
let crashes = [];
const methodNames = Object.keys(T.app).filter(k=>typeof T.app[k]==='function' && !domOnly.includes(k));
for(let mi=0; mi<methodNames.length; mi++){
  const mn = methodNames[mi];
  for(const args of [[], [fuzz[0]], [fuzz[0],fuzz[1]]]){
    try { T.app[mn](...args); } catch(e){ crashes.push(mn+'('+args.length+')'); }
  }
}
ok(crashes.length===0, '④ 全方法 fuzz 零崩溃'+(crashes.length?': '+crashes.join(','):''));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
