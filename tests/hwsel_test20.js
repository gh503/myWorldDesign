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
fs.mkdirSync('/tmp/e2e_dog2', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, genSlots, dutyOf, findActTpls, findP, pCls, homeChecks, buildManifestDoc, buildReportMd, buildKernelPy, buildTestPy, buildLoopbackPy, buildMcpPy};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 低功耗占空比默认
T.state.req.lowpower = true;
const mcuSlot = {key:'mcu', cat:'主控'};
ok(T.dutyOf(mcuSlot)===5, '低功耗主控占空比 5%');
ok(T.dutyOf({key:'wireless', cat:'通信'})===5, '低功耗通信占空比 5%');
T.state.req.lowpower = false;
ok(T.dutyOf(mcuSlot)===100, '常规主控占空比 100%');
T.state.power.duty = {mcu:42};
T.state.req.lowpower = true;
ok(T.dutyOf(mcuSlot)===42, '用户占空比优先');
T.state.power.duty = {};

// 电池项目：charger C 类 + batt A 类模板
T.state.req = {arch:'sensor_node', power:'battery', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.slots = T.genSlots(T.state.req);
T.state.agent.peripherals = [];
const acts = T.findActTpls();
ok(acts.some(a=>a.key==='charger'), '检测到充电管理模板');
ok(acts.some(a=>a.key==='batt'), '检测到电池监测模板');
T.app.actTemplate('charger');
const chg = T.findP('charger_ic');
ok(chg && T.pCls(chg)==='C', '充电管理为 C 类');
ok(chg.procedures.join()=== 'get_status', '只暴露只读过程');
ok(chg.interlocks[0].includes('TP4056') && chg.interlocks[0].includes('L0'), '互锁含器件与 L0');
ok(T.homeChecks()[5].ok, 'C 类互锁检查通过');
T.app.actTemplate('batt');
const bm = T.findP('battery_mon');
ok(bm && T.pCls(bm)==='A', '电池监测为 A 类');

// 报告条件文案
const rep = T.buildReportMd(T.buildManifestDoc());
ok(rep.includes('无电机类执行器负载'), '无执行器项目文案');
T.state.req.motors=['dc']; T.state.slots = T.genSlots(T.state.req);
const rep2 = T.buildReportMd(T.buildManifestDoc());
ok(rep2.includes('执行器含典型负载估算'), '有执行器项目文案');

// 生成链路
const doc = T.buildManifestDoc();
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('class ChargerIc(ReadOnlyPeripheral)'), '充电管理只读类');
fs.writeFileSync('/tmp/e2e_dog2/safety_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_dog2/test_injection.py', T.buildTestPy(doc));
fs.writeFileSync('/tmp/e2e_dog2/loopback_demo.py', T.buildLoopbackPy(doc));
fs.writeFileSync('/tmp/e2e_dog2/mcp_server.py', T.buildMcpPy(doc, {port:'/dev/x', baud:115200}));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
