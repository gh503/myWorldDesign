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
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, classify, pCls, buildManifestDoc, buildKernelPy, buildMcpPy, buildPromptMd, buildArtifacts, procParam, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 准备：加载示例外设
T.app.pExample();
const doc = T.buildManifestDoc();
ok(doc.peripherals.length===3, 'manifest 3 外设');
ok(doc.peripherals.find(p=>p.id==='charger_ic').class==='C', 'charger 为 C 类');

// proc→param 启发式
const pwm = doc.peripherals.find(p=>p.id==='pwm_ch1');
ok(T.procParam(pwm,'set_freq').name==='freq_hz', 'set_freq→freq_hz');
ok(T.procParam(pwm,'set_duty').name==='duty_pct', 'set_duty→duty_pct');
ok(T.procParam(pwm,'start')===null, 'start 无参数');

// Safety Kernel 生成
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('class PwmCh1(Peripheral)'), 'B类生成普通外设类');
ok(kernel.includes('class ChargerIc(ReadOnlyPeripheral)'), 'C类生成只读类');
ok(kernel.includes('"freq_hz":[1,1000000]'), '参数范围已嵌入');
ok(kernel.includes('过流比较器'), '互锁注释嵌入');
ok(kernel.includes('ERR_READONLY'), '只读拒绝逻辑');
ok((kernel.match(/TODO\(L1\)/g)||[]).length>=6, 'L1 TODO 标记(基类2+每子类2)');
fs.writeFileSync('/tmp/gen_kernel.py', kernel);

// MCP 生成
const mcp = T.buildMcpPy(doc, {port:'/dev/cu.usbserial-1', baud:115200});
ok(mcp.includes('def pwm_ch1_set_duty(duty_pct: float):'), 'MCP set_duty 带类型参数');
ok(mcp.includes('def pwm_ch1_set_freq(freq_hz: int):'), 'MCP set_freq u32→int');
ok(mcp.includes('def pwm_ch1_telemetry():'), 'MCP 遥测工具');
ok(mcp.includes('def charger_ic_get_status():'), 'C类只读工具保留 get_status');
ok(!/def charger_ic_(start|set_)/.test(mcp), 'C类无执行工具');
ok(mcp.includes('/dev/cu.usbserial-1'), '串口配置注入');
const toolCount = (mcp.match(/@_tool/g)||[]).length;
ok(toolCount===11, 'MCP 工具数=pwm5+ntc4+charger2=11, 实际='+toolCount);
fs.writeFileSync('/tmp/gen_mcp.py', mcp);

// Prompt 生成
const prompt = T.buildPromptMd(doc);
ok(prompt.includes('"schema": "pmanifest/0.1"'), 'prompt 嵌入 manifest');
ok(prompt.includes('`pwm_ch1.freq_hz` | 发送 `0` 和 `1000001`'), '自动生成范围注入用例');
ok(prompt.includes('`charger_ic`（C 类） | 发送任意清单外过程') && prompt.includes('`UNKNOWN` 拒绝（PROCS 白名单外一律拒绝）'), 'C类注入用例(清单外→UNKNOWN)');
ok(prompt.includes('100% 被拦截'), '验收标准');

// 页面渲染与下载
try { T.app.goto(8); ok(true, '第9页渲染无异常'); } catch(e){ ok(false, '渲染异常: '+e.message); }
T.app.cgTabSet('mcp');
ok(elems['main'].innerHTML.includes('FastMCP'), '切换tab更新预览');
T.app.cgTabSet('kernel');
T.app.cgDownload(); T.app.cgDownloadAll(); T.app.cgCopy();
ok(true, '复制/下载执行无异常');

// 空外设边界
T.state.agent.peripherals = [];
const doc2 = T.buildManifestDoc();
try { T.buildKernelPy(doc2); T.buildMcpPy(doc2,{}); T.buildPromptMd(doc2); T.app.goto(8); ok(true, '空外设不崩溃'); } catch(e){ ok(false, '空外设异常: '+e.message); }

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
