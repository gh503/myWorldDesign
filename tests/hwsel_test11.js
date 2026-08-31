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
src += '\nglobal.__t = {state, app, buildSnapshotCard};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 空快照：提示文案
T.app.goto(5);
ok(elems['main'].innerHTML.includes('还没有快照'), '空快照提示');

// 保存方案A（默认 esp32s3）
T.app.snapSave();
ok(T.state.snapshots.length===1, '快照A 已存');
const A = T.state.snapshots[0];
ok(A.name==='方案A' && A.metrics.cost>0 && A.metrics.avgMa>0, '指标计算（成本/电流）');
ok(A.metrics.lifeH===null, '市电方案无续航指标');
ok(A.metrics.mcu.includes('ESP32-S3'), '主控记录');
ok(A.slots.mcu==='esp32s3', '槽位选择记录');

// 换主控存方案B
T.state.slots.find(s=>s.key==='mcu').selected = 'stm32f103';
T.app.snapSave();
ok(T.state.snapshots.length===2, '快照B 已存');
const B = T.state.snapshots[1];
ok(B.metrics.mcu.includes('STM32F103'), '方案B 主控');
ok(B.metrics.cost!==A.metrics.cost, '两方案成本不同');

// 对比表：差异高亮
T.app.goto(5);
const html = elems['main'].innerHTML;
ok(html.includes('方案快照'), '快照卡片');
ok(html.includes('器件差异'), '差异表');
ok(html.includes('background:var(--warn-bg)'), '差异高亮');
const mcuRow = html.split('器件差异')[1].split('主控')[1];
ok(mcuRow.includes('ESP32-S3') && mcuRow.includes('STM32F103'), '主控差异行');

// 载入方案A → 恢复 esp32s3
T.app.snapLoad(0);
ok(T.state.slots.find(s=>s.key==='mcu').selected==='esp32s3', '载入恢复选择');

// 跳过状态往返
T.state.slots.find(s=>s.key==='dbg').skip = true;
T.app.snapSave();
const C = T.state.snapshots[2];
ok(C.slots.dbg==='(跳过)', '跳过状态记录');
T.state.slots.find(s=>s.key==='dbg').skip = false;
T.app.snapLoad(2);
ok(T.state.slots.find(s=>s.key==='dbg').skip===true, '载入恢复跳过');

// 删除
T.app.snapDel(2); T.app.snapDel(1);
ok(T.state.snapshots.length===1, '删除快照');

// 持久化字段存在
ok(JSON.parse(global.localStorage.getItem('hwsel-v1')).snapshots.length===1, '快照持久化');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
