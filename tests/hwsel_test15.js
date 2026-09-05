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
fs.mkdirSync('/tmp/e2e_mtx', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, procLimits, buildManifestDoc, buildMcpPy, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// procLimits 单测
T.app.pExample();
const pwm = T.findP('pwm_ch1');
ok(T.procLimits(pwm, 'set_freq')===' | 限制: 仅状态[idle]可调', 'state_guard 提示');
ok(T.procLimits(pwm, 'set_duty')===' | 限制: 调用间隔≥50ms；与「fault」互斥(须先回idle)', 'rate_limit+mutex 提示');
ok(T.procLimits(pwm, 'start')==='', '无规则过程无提示');

// 含电机（互斥+值守护）
T.state.req.motors=['dc']; T.state.slots=null; T.app.goto(3); // 重新生成槽位
T.app.actTemplate('m_dc');
const motor = T.findP('motor1');
ok(T.procLimits(motor, 'forward').includes('与「reverse」互斥(须先回idle)'), '互斥提示');
ok(T.procLimits(motor, 'set_speed').includes('调用间隔≥50ms') && T.procLimits(motor, 'set_speed').includes('当speed_pct > 90时须处于fwd'), '值守护+速率提示');

// MCP 文本注入
const doc = T.buildManifestDoc();
const mcp = T.buildMcpPy(doc, {port:'/dev/x', baud:115200});
ok(mcp.includes('set_freq · freq_hz ∈ [1, 1000000] Hz | 限制: 仅状态[idle]可调'), '工具描述含量程+状态门');
ok(mcp.includes('与「reverse」互斥'), '工具描述含互斥');
ok(!/set_freq2?.*限制.*限制/.test(mcp), '无重复注入');
fs.writeFileSync('/tmp/e2e_mtx/mcp_server.py', mcp);

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
