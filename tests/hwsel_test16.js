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
fs.mkdirSync('/tmp/e2e_ann', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, buildManifestDoc, buildMcpPy, buildKernelPy, buildTestPy, buildLoopbackPy};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

T.app.pExample(); // ntc(A) + pwm(B) + charger(C)
const doc = T.buildManifestDoc();
const mcp = T.buildMcpPy(doc, {port:'/dev/x', baud:115200});

ok(mcp.includes('def _tool(read_only=False, destructive=False):'), '注解助手生成');
ok(mcp.includes('"readOnlyHint"') && mcp.includes('"destructiveHint"'), 'MCP 规范字段名');
ok(mcp.includes('except TypeError'), '旧版 SDK 降级');

// 注解分布：A 类写过程 @_tool()，B 类 destructive，C 类过程+遥测 read_only
const ntcSec = mcp.split('ntc_temp:')[1].split('# --')[0];
ok(ntcSec.includes('@_tool()\ndef ntc_temp_start_stream'), 'A 类写过程无注解');
const pwmSec = mcp.split('pwm_ch1:')[1].split('# --')[0];
ok((pwmSec.match(/@_tool\(destructive=True\)/g)||[]).length===4, 'B 类 4 过程标危险');
const chgSec = mcp.split('charger_ic:')[1];
ok(chgSec.includes('@_tool(read_only=True)\ndef charger_ic_get_status'), 'C 类过程只读注解');
ok((mcp.match(/@_tool\(read_only=True\)/g)||[]).length===5, '3 遥测 + 1 C类 + 1 read_once = 5 只读（按过程判定）');
ok(!mcp.includes('@mcp.tool()'), '不再裸用 mcp.tool');

// 导出供 python 双 SDK 验证
fs.writeFileSync('/tmp/e2e_ann/mcp_server.py', mcp);
fs.writeFileSync('/tmp/e2e_ann/safety_kernel.py', T.buildKernelPy(doc));
fs.writeFileSync('/tmp/e2e_ann/loopback_demo.py', T.buildLoopbackPy(doc));
fs.writeFileSync('/tmp/e2e_ann/test_injection.py', T.buildTestPy(doc));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
