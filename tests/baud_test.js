const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc:buildManifestDoc, buildArtifacts:buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 标准档位直接接受
T.app.cgSet('baud', '9600');
ok(T.state.agent.codegen.baud===9600 && alerts.length===0, '① 标准档 9600 接受');
T.app.cgSet('baud', '921600');
ok(T.state.agent.codegen.baud===921600 && alerts.length===0, '① 边界档 921600 接受');
// ② 非标值回退+告警
T.app.cgSet('baud', '-9600');
ok(T.state.agent.codegen.baud===115200 && alerts.length===1 && alerts[0].includes('标准值'), '② 负数回退+告警');
T.app.cgSet('baud', '3000001');
ok(T.state.agent.codegen.baud===115200 && alerts.length===2, '② 超界值回退+告警');
T.app.cgSet('baud', 'abc');
ok(T.state.agent.codegen.baud===115200 && alerts.length===2, '② 垃圾输入静默回退默认(NaN→115200 合法档零告警)');
// ③ 0 回退(parseInt||)
T.app.cgSet('baud', '0');
ok(T.state.agent.codegen.baud===115200, '③ 0 回退默认');
// ④ 生成链路: baud 真实进入 mcp_server.py
T.app.pExample();
T.state.agent.codegen = {port:'/dev/cu.usbserial-X', baud:57600};
const arts = T.buildArtifacts(T.buildManifestDoc(), T.state.agent.codegen);
const mcp = Object.values(arts).find(a=>a.file.includes('mcp_server'));
ok(mcp.text.includes('57600') && mcp.text.includes('/dev/cu.usbserial-X'), '④ 生成链路注入如实');
// ⑤ 产物生成全部用合法 baud
ok(/^BAUD = 57600$/m.test(mcp.text), '④ BAUD 声明整行形态正确');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
