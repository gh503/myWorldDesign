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
fs.mkdirSync('/tmp/e2e', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, classify, pCls, buildManifestDoc, buildKernelPy, buildMcpPy, buildTestPy, buildPromptMd, buildArtifacts, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

T.app.pExample();
const doc = T.buildManifestDoc();

// 结构化规则进入 manifest
const pwm = doc.peripherals.find(p=>p.id==='pwm_ch1');
ok(pwm.rules && pwm.rules.length===3, 'manifest 含结构化规则(3条)');
ok(pwm.rules[0].type==='state_guard' && pwm.rules[1].type==='rate_limit' && pwm.rules[2].type==='mutex', '规则类型正确(含mutex)');

// guard 自动生成
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('if proc == "set_freq" and self.state not in ("idle",):'), '状态守卫代码生成');
ok(kernel.includes('time.ticks_diff(time.ticks_ms(), _last) < 50'), '速率守卫代码生成');
ok(kernel.includes('ERR_RATE'), 'RATE 拒绝');
ok(kernel.includes('if __name__ == "__main__":'), 'main 守卫(可导入)');
fs.writeFileSync('/tmp/e2e/safety_kernel.py', kernel, 'utf-8');

// 注入测试生成
const test = T.buildTestPy(doc);
ok(test.includes('import safety_kernel as k'), '测试导入 kernel');
ok(test.includes('"RANGE"') && test.includes('"STATE"') && test.includes('"RATE"'), '三类注入用例');
ok(test.includes('"UNKNOWN"') && test.includes('__not_in_manifest__'), '白名单外过程 → UNKNOWN 用例');   // 示例外设 C 类无清单内写过程, READONLY 用例按条件生成, 这里的红线断言是 UNKNOWN
ok(test.includes('pwm_ch1.set_freq @状态 running'), '状态注入用例');
ok((test.match(/check\(/g)||[]).length >= 15, '用例数量>=15');
fs.writeFileSync('/tmp/e2e/test_injection.py', test, 'utf-8');

// 产物变为 5 个
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '9 个产物(含README)');
fs.writeFileSync('/tmp/e2e/mcp_server.py', arts.mcp.text, 'utf-8');
fs.writeFileSync('/tmp/e2e/manifest.json', arts.manifest.text, 'utf-8');
fs.writeFileSync('/tmp/e2e/firmware_prompt.md', arts.prompt.text, 'utf-8');

// 规则 UI 操作
ok(T.findP('ntc_temp').rules.length===1 && T.findP('ntc_temp').rules[0].type==='value_guard', 'ntc 预置 value_guard');
T.app.pRuleAdd('ntc_temp');
const nt = T.findP('ntc_temp');
ok(nt.rules.length===2 && nt.rules[1].type==='state_guard', '加规则');
T.app.pRuleField('ntc_temp',1,'type','rate_limit');
ok(nt.rules[1].type==='rate_limit' && nt.rules[1].min_ms===50, '切类型带默认间隔');
T.app.pRuleField('ntc_temp',1,'type','state_guard');
T.app.pRuleState('ntc_temp',1,encodeURIComponent('streaming'));
ok(nt.rules[1].allowed.includes('streaming') && nt.rules[1].allowed.includes('ready'), '勾选状态');
T.app.pRuleState('ntc_temp',1,encodeURIComponent('streaming'));
ok(!nt.rules[1].allowed.includes('streaming'), '取消勾选');
global.confirm=()=>true;
T.app.pRuleDel('ntc_temp',1);
ok(nt.rules.length===1, '删规则(预置 value_guard 保留)');

// 页面渲染
try { T.app.goto(7); T.app.goto(8); ok(true, '第8/9页渲染无异常'); } catch(e){ ok(false, '渲染异常: '+e.message); }
ok(elems['main'].innerHTML.includes('test_injection.py'), '页面含测试产物');
ok(elems['main'].innerHTML.includes('9 个文件'), '下载全部按钮计数更新');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
