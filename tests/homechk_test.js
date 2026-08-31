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
src += '\nglobal.__t = {get state(){return state;}, app, homeChecks:homeChecks};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 毒外设名 → 首页渲染
T.state.agent.peripherals = [{id:'x', name:'<img onerror=9>', override:'', answers:{}, interlocks:[], rules:[], params:[], procedures:[]}];
let crashed='';
try { T.app.goto(0); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '① 首页毒外设名渲染'+(crashed?' 崩→ '+crashed:' OK'));
ok(!/<img onerror/.test(elems['main'].innerHTML), '① 首页无未转义注入');
// ② 空 slots
T.state.slots = [];
crashed='';
try { T.homeChecks(); T.app.goto(0); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '② 空 slots OK');
// ③ battery + slots null
T.state.req = {power:'battery', funcs:['th']};
T.state.slots = null;
crashed='';
try { T.homeChecks(); T.app.goto(0); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '③ battery+空槽 OK');
// ④ 快照毒名 页6
T.state.snapshots = [{name:'<u onmouseover=8>s', ts:1, metrics:{cost:1,avgMa:1,watts:1,lifeH:1,mcu:'m'}, slots:{}}];
T.app.goto(5);
ok(!/<u onmouseover/.test(elems['main'].innerHTML), '④ 快照名页6无注入');
// ⑤ 毒 bomCustom 名 页5/6
T.state.bomCustom = [{name:'<b onclick=7>x', spec:'', pkg:'', price:1, qty:1}];
T.app.goto(4); T.app.goto(5);
ok(!/<b onclick/.test(elems['main'].innerHTML), '⑤ bomCustom 页5/6无注入');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
