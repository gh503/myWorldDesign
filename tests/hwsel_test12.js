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
src += '\nglobal.__t = {state, app, buildManifestDoc, buildReportMd, buildArtifacts, ruleText};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 规则可读文本
ok(T.ruleText({type:'state_guard', proc:'set_freq', allowed:['idle']})==='「set_freq」仅允许在状态 [idle] 执行（否则 STATE 拒绝）', 'state_guard 文本');
ok(T.ruleText({type:'mutex', proc:'forward', blocked_by:['reverse'], reset_state:'idle'}).includes('互斥'), 'mutex 文本');
ok(T.ruleText({type:'value_guard', proc:'set_speed', param:'speed_pct', op:'>', limit:90, requires_state:'fwd'}).includes('speed_pct > 90'), 'value_guard 文本');

// 报告生成（示例外设 + 默认需求）
T.app.pExample();
const doc = T.buildManifestDoc();
const rep = T.buildReportMd(doc);
ok(rep.startsWith('# '), 'markdown 标题');
['需求摘要','器件选型与 BOM','功耗与降额','控制架构','安全规则清单','验证清单','产物清单'].forEach(s=>{
  ok(rep.includes('## '+s.split(' ')[0]) || rep.includes(s), '章节: '+s);
});
ok(rep.includes('USB 5V 常供'), '需求中文标签');
ok(rep.includes('传感器节点'), '产品形态标签');
ok(rep.includes('ESP32-S3-WROOM-1'), '主控入 BOM 表');
ok(rep.includes('¥'), '成本金额');
ok(rep.includes('| 锂电池充电管理 | `charger_ic` | **C** |'), 'C 类入行');
ok(rep.includes('**红线外设（C 类，AI 只读）**：锂电池充电管理'), '红线清单');
ok(rep.includes('「set_freq」仅允许在状态 [idle] 执行'), '安全规则可读文本');
ok(rep.includes('过流比较器'), '互锁声明');
ok(rep.includes('| 参数越界 |'), '验证用例统计表');
ok(rep.includes('loopback_demo.py'), '验证阶梯');

// 7 个产物
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '9 个产物(含README)');
ok(/^[A-Za-z0-9._-]+_design_report\.md$/.test(arts.report.file), '报告产物命名(ASCII)');
fs.writeFileSync('/tmp/e2e/design_report.md', rep);

// 页面 tab
T.app.goto(8);
ok(elems['main'].innerHTML.includes('设计报告'), '页面含报告 tab');

// 电池方案的续航行
T.state.req.power = 'battery';
T.state.power.batteryMah = 2000;
const rep2 = T.buildReportMd(T.buildManifestDoc());
ok(rep2.includes('小时**续航'), '电池方案续航估算');
ok(rep2.includes('锂电池（可充电）'), '供电标签切换');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
