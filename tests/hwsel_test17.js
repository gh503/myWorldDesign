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
fs.mkdirSync('/tmp/e2e_sim', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, buildManifestDoc, buildKernelPy, buildTestPy, buildLoopbackPy, buildMcpPy};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

T.app.pExample();
const doc = T.buildManifestDoc();
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('self.last_args = {}'), 'last_args 字段');
ok(kernel.includes('p.last_args[proc] = args'), 'handle 记录参数');
ok(kernel.includes('"last_call_ms_ago"'), '智能遥测字段');
ok(kernel.includes('"sim": True'), 'sim 标记');
ok(kernel.includes('t = super().read_telemetry()'), '子类叠加模式');
ok(kernel.includes("t['temp_c'] = ..."), '遥测字段 TODO 示例');
fs.writeFileSync('/tmp/e2e_sim/safety_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_sim/test_injection.py', T.buildTestPy(doc));
fs.writeFileSync('/tmp/e2e_sim/loopback_demo.py', T.buildLoopbackPy(doc));
fs.writeFileSync('/tmp/e2e_sim/mcp_server.py', T.buildMcpPy(doc, {port:'/dev/x', baud:115200}));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
