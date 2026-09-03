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
src += '\nglobal.__t = {state, app, homeChecks, pCls, findP, genSlots};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 默认项目（零用户表达 + 默认预填槽位）：不再"假完成"——需求与选型都不能亮
let cs = T.homeChecks();
ok(cs.length===6, '6 项检查');
ok(!cs[0].ok && !cs[1].ok, '默认状态不显示"需求已填写/器件选型完成"');
ok(cs.find(c=>!c.ok).step===1, '默认项目下一步=需求页(新导航)');
// 表达功能需求后: 需求检查亮, 选型仍因"仅默认预填未确认"拦截
T.state.req.funcs = ['th'];
cs = T.homeChecks();
ok(cs[0].ok, '功能已表达 → 需求已填写');
ok(!cs[1].ok && cs.find(c=>!c.ok).step===3, '选型未确认 → 下一步=选型页');
try { T.app.goto(0); ok(true, '总览页渲染(空项目)'); } catch(e){ ok(false, '渲染异常: '+e.message); }
ok(elems['main'].innerHTML.includes('下一步'), '含下一步指引');
ok(elems['main'].innerHTML.includes('一键加载演示外设'), '空外设时显示演示按钮');

// 预算与功耗健康：默认（无目标+市电）通过
ok(cs[2].ok && cs[2].good.includes('市电供电'), '默认预算功耗通过');
T.state.req.cost = '1';
cs = T.homeChecks();
ok(!cs[2].ok && cs[2].bad.includes('超目标'), '成本超目标拦截');
T.state.req.cost = '';
T.state.req.power = 'battery'; T.state.power.batteryMah = 100;
T.state.slots = T.genSlots(T.state.req);
cs = T.homeChecks();
ok(!cs[2].ok && cs[2].bad.includes('< 7 天'), '小电池短续航拦截, bad='+cs[2].bad);
T.state.req.power = 'usb'; T.state.power.batteryMah = 2000;
T.state.slots = T.genSlots(T.state.req);

// 清空选型 → 卡点前移到选型页
const origSel = T.state.slots.map(s=>s.selected);
T.state.slots.forEach(s=>{ s.selected=''; });
cs = T.homeChecks();
ok(!cs[1].ok && cs.find(c=>!c.ok).step===3, '清空选型后下一步=选型页');
T.state.slots.forEach((s,i)=>{ s.selected = origSel[i]; });
cs = T.homeChecks();
ok(!cs[1].ok, '恢复默认预填仍不算完成(缺用户确认)');
T.state.slots.find(s=>!s.skip).picked = true;   // 用户在第 4 步确认过一个槽位
cs = T.homeChecks();
ok(cs[1].ok, '确认选型后完成');

// 加载示例外设 → 检查 3/4/5 全过
T.app.pExample();
cs = T.homeChecks();
ok(cs[3].ok && cs[4].ok, '外设已定义且分级完成');
ok(cs[5].ok, 'C 类有互锁声明（示例自带）');
ok(cs.every(c=>c.ok), '全部检查通过');

// 总览页显示"全部通过"与指标
T.app.goto(0);
ok(elems['main'].innerHTML.includes('全部检查通过'), '全部通过提示');
ok(elems['main'].innerHTML.includes('C 类 1'), 'A/B/C 统计');
ok(elems['main'].innerHTML.includes('¥'), 'BOM 成本显示');
ok(!elems['main'].innerHTML.includes('一键加载演示外设'), '有外设后隐藏演示按钮');

// C 类删互锁 → 检查 5 失败
const chg = T.findP('charger_ic');
chg.interlocks = [];
cs = T.homeChecks();
ok(!cs[5].ok, 'C 类无互锁 → 拦截');
ok(cs[5].bad.includes('锂电池充电'), '失败详情含外设名');
chg.interlocks = ['充电 IC 硬件 JEITA（L0）'];

// 外设待评估 → 检查 4 失败、代码锁定
T.state.agent.peripherals.push({id:'x1', name:'未评估外设', override:'', answers:{}, states:[], params:[], procedures:[], constraints:[], interlocks:[], telemetry:[]});
T.app.goto(0);
ok(elems['main'].innerHTML.includes('待「控制架构」完成后解锁'), '代码实现锁定提示');
ok(elems['main'].innerHTML.includes('待评估 1'), '待评估计数');
T.state.agent.peripherals.pop();

// homeDemo 一键演示
T.state.agent.peripherals = [];
T.app.homeDemo();
ok(T.state.agent.peripherals.length===3, 'homeDemo 加载 3 外设');

// 快捷操作存在
T.app.goto(0);
ok(elems['main'].innerHTML.includes('exportCSV'), 'BOM 导出入口');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
