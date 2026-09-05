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
fs.mkdirSync('/tmp/e2e_lb', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, buildManifestDoc, buildKernelPy, buildMcpPy, buildLoopbackPy, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// kernel flush 修复
T.app.pExample();
const doc = T.buildManifestDoc();
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('sys.stdout.flush()'), 'kernel 输出带 flush（管道模式不挂起）');
ok(kernel.includes('def out(obj):'), 'out 辅助函数');

// loopback 生成
const lb = T.buildLoopbackPy(doc);
ok(lb.includes('import mcp_server as bridge'), '真实 import MCP 桥接');
ok(lb.includes('subprocess.Popen'), '固件子进程拉起');
ok(lb.includes('sys.modules["serial"]'), '假 serial 注入');
ok(lb.includes('sys.modules["mcp.server.fastmcp"]'), '假 mcp 注入');
ok(lb.includes('charger_ic 清单外写过程(经MCP桥) → UNKNOWN(白名单)'), 'C类确定性校验');   // 示例外设 C 类无清单内写过程 → 白名单 UNKNOWN（有写过程时为 READONLY）
ok(lb.includes('pwm_ch1.freq_hz 越界上限(经MCP桥) → RANGE'), 'RANGE 确定性校验');
ok(lb.includes('bridge.mcp.tools[_t]()'), 'MCP 工具真实调用');
ok(lb.includes('demo('), '示范序列');

// 6 个产物
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '9 个产物(含README)');
ok(arts.loopback.file==='loopback_demo.py', 'loopback 产物');

// 导出三件套+演练到目录
fs.writeFileSync('/tmp/e2e_lb/safety_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_lb/mcp_server.py', arts.mcp.text);
fs.writeFileSync('/tmp/e2e_lb/loopback_demo.py', lb);
fs.writeFileSync('/tmp/e2e_lb/test_injection.py', arts.test.text);

// 页面
T.app.goto(8);
ok(elems['main'].innerHTML.includes('无硬件全栈演练'), '页面含 loopback tab');
ok(elems['main'].innerHTML.includes('9 个文件'), '下载全部计数');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
