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
src += '\nglobal.__t = {state, app, genSlots, powerRows, buildManifestDoc, buildReportMd};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 无执行器 → 无预填
T.state.req.motors = []; T.state.power.actOv = {};
T.state.slots = T.genSlots(T.state.req);
ok(T.state.power.actOv.m_dc==null, '无执行器不预填');
const baseAvg = T.powerRows().reduce((a,r)=>a+r.avg,0);

// 加直流电机+步进 → 预填典型负载
T.state.req.motors = ['dc','step'];
T.state.slots = T.genSlots(T.state.req);
ok(T.state.power.actOv.m_dc===800, '直流电机预填 800mA');
ok(T.state.power.actOv.m_step===1200, '步进预填 1200mA');
ok(T.state.power.actOv.m_servo==null, '舵机不预填（SG90 act 已含电机）');

// 功耗行：m_dc 行 act=800，总电流显著上升
const rows = T.powerRows();
const dcRow = rows.find(r=>r.s.key==='m_dc');
ok(dcRow && dcRow.act===800, 'm_dc 行用典型负载');
const newAvg = rows.reduce((a,r)=>a+r.avg,0);
ok(newAvg > baseAvg + 100, '总平均电流上升, +'+((newAvg-baseAvg).toFixed(0))+'mA');

// 用户改值不被覆盖
T.state.power.actOv.m_dc = 1500;
T.state.slots = T.genSlots(T.state.req);
ok(T.state.power.actOv.m_dc===1500, '用户修改保留');

// 页面标注
T.app.goto(4);
const html = elems['main'].innerHTML;
ok(html.includes('（含典型负载）'), '页面典型负载标注');
ok(html.includes('执行器含典型负载估算'), '合计标签更新');
ok(!html.includes('不含电机/外接负载'), '旧排除文案移除');

// 报告文案
const rep = T.buildReportMd(T.buildManifestDoc());
ok(rep.includes('执行器含典型负载估算'), '报告文案更新');

// 快照指标含负载
T.app.snapSave();
const m = T.state.snapshots[T.state.snapshots.length-1].metrics;
ok(m.avgMa > baseAvg, '快照电流含负载');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
