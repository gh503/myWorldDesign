const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
fs.mkdirSync('/tmp/e2e_bind', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, procParams, buildManifestDoc, buildKernelPy, buildMcpPy, buildTestPy, buildLoopbackPy, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

T.app.pExample();
const pwm = T.findP('pwm_ch1');
ok(T.procParams(pwm,'set_freq').map(x=>x.name).join()=== 'freq_hz', '显式绑定优先');
ok(T.procParams(pwm,'start').length===0, '无参过程无绑定');

// 步进模板：move 绑定双参数
T.state.req.motors=['step']; T.state.slots=null; T.app.goto(3);
T.app.actTemplate('m_step');
const st = T.findP('stepper1');
ok(T.procParams(st,'move').map(x=>x.name).join()=== 'steps,speed_sps', 'move 双参绑定');

const doc = T.buildManifestDoc();
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('REQUIRED = {"set_freq":["freq_hz"],"set_duty":["duty_pct"]}'), '内核 REQUIRED');
ok(kernel.includes('REQUIRED = {"move":["steps","speed_sps"]}'), '多参 REQUIRED');
ok(kernel.includes('缺少必传参数'), '缺参拒绝逻辑');

const mcp = T.buildMcpPy(doc, {port:'/dev/x', baud:115200});
ok(mcp.includes('def pwm_ch1_set_freq(freq_hz: int):'), '单参签名');
ok(mcp.includes('def stepper1_move(steps: int, speed_sps: int):'), '多参签名（原 bug: 无参工具）');
ok(mcp.includes('"args": {"steps": steps, "speed_sps": speed_sps}'), '多参传递');

ok(/@_tool\(read_only=True\)\ndef ntc_temp_read_once/.test(mcp), '读过程 readOnly 注解（按过程判定）');
ok(/@_tool\(destructive=True\)\ndef pwm_ch1_set_duty/.test(mcp), '写过程 destructive 注解');
const test = T.buildTestPy(doc);
ok(test.includes('缺必传参数 → RANGE'), 'MISSING 注入用例');

fs.writeFileSync('/tmp/e2e_bind/safety_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_bind/mcp_server.py', mcp);
fs.writeFileSync('/tmp/e2e_bind/test_injection.py', test);
fs.writeFileSync('/tmp/e2e_bind/loopback_demo.py', T.buildLoopbackPy(doc));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
