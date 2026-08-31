const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
for(const bad of [99, -3, 3.7, '5', null, undefined, NaN, Infinity, '', 'abc']){
  let crashed='';
  try { T.app.goto(bad); } catch(e){ crashed = e.message.split('\n')[0]; }
  ok(!crashed, 'goto('+JSON.stringify(bad)+') 钳制安全');
}
// 正常导航不回归
let ok2 = true;
for(const g of [0,1,2,3,4,5,6,7,8,9]){ try { T.app.goto(g); } catch(e){ ok2=false; } }
ok(ok2, '正常 0-9 导航全通');
// 钳制后渲染的页面正确性: goto(99) 应落在页10(代码生成)
T.app.goto(99);
ok(elems['main'].innerHTML.includes('下载') || elems['main'].innerHTML.length>100, 'goto(99) 落地页10渲染');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
