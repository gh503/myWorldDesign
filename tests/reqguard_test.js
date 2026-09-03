const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
let alerts = [];
global.alert = m => { alerts.push(String(m)); };

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(){return null;}, setItem(){}, removeItem(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 数组字段被字符串赋值 → 拒绝+告警
T.state.req.funcs = ['th'];
T.app.req('funcs','th');
ok(Array.isArray(T.state.req.funcs) && T.state.req.funcs.length===1 && alerts.length===1, '① req(funcs,字符串) 被拒+告警');
// ② 正常标量字段不受影响
T.app.req('power','usb');
ok(T.state.req.power==='usb' && alerts.length===1, '② 标量字段正常');
// ③ motors 同守卫
T.app.req('motors','dc');
ok(Array.isArray(T.state.req.motors) && alerts.length===2, '③ req(motors,字符串) 被拒');
// ④ toggle 正常路径
T.app.toggle('funcs','th');
ok(JSON.stringify(T.state.req.funcs)==='[]', '④ toggle 正常开关');
// ⑤ 全流程冒烟(req 误用后页面不崩)
T.app.goto(2);
ok(true, '⑤ 需求→选型页正常');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
