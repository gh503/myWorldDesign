const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, classify, pCls, examplePeriphs, PERM, QUIZ, findP, getDB:()=>DB};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// ===== 分类器三问法则 =====
ok(T.classify({reversible:'yes',timescale:'s',observable:'full'}).cls==='A', '全宽松 → A');
ok(T.classify({reversible:'partial',timescale:'ms',observable:'full'}).cls==='B', '中间 → B');
ok(T.classify({reversible:'no',timescale:'s',observable:'full'}).cls==='C', '不可逆 → C');
ok(T.classify({reversible:'yes',timescale:'us',observable:'full'}).cls==='C', 'µs级 → C');
ok(T.classify({reversible:'yes',timescale:'s',observable:'none'}).cls==='C', '不可观察 → C');
ok(T.classify({reversible:'',timescale:'',observable:''}).cls==='', '未答完 → 待评估');
ok(T.classify({reversible:'no',timescale:'us',observable:'partial'}).reasons.length===2, 'C类理由包含两条');

// ===== 示例加载 =====
T.app.pExample();
ok(T.state.agent.peripherals.length===3, '加载3个示例');
const pwm = T.findP('pwm_ch1');
ok(T.pCls(pwm)==='B', 'PWM电机 → B类');
const chg = T.findP('charger_ic');
ok(T.pCls(chg)==='C', '充电管理 → C类');
ok(chg.procedures.length===1 && chg.procedures[0]==='get_status', 'C类只暴露只读原语');
const ntc = T.findP('ntc_temp');
ok(T.pCls(ntc)==='A', '温度采集 → A类');
T.app.pExample();
ok(T.state.agent.peripherals.length===3, '示例重复加载去重');

// ===== 编辑操作 =====
T.app.pAnswer('ntc_temp','observable','partial');
ok(T.pCls(T.findP('ntc_temp'))==='B', '改答案→重新分类 A→B');
ok(T.findP('ntc_temp').override==='', '改答案清除手动覆盖');
T.app.pOverride('ntc_temp','A');
ok(T.pCls(T.findP('ntc_temp'))==='A', '手动覆盖生效');
T.app.pOverride('ntc_temp','');
T.app.pAnswer('ntc_temp','observable','full'); // 还原A

T.app.pParamAdd('pwm_ch1');
const pm = T.findP('pwm_ch1').params;
ok(pm.length===3, '加参数');
T.app.pParamField('pwm_ch1', 2, 'max', 500);
ok(pm[2].max===500, '改参数max');
T.app.pParamDel('pwm_ch1', 2);
ok(T.findP('pwm_ch1').params.length===2, '删参数');

T.app.pList('pwm_ch1','constraints','新约束1\n新约束2\n');
ok(T.findP('pwm_ch1').constraints.length===2 && T.findP('pwm_ch1').constraints[0]==='新约束1', '列表字段编辑');

T.app.pField('pwm_ch1','name','PWM通道1（改名）');
ok(T.findP('pwm_ch1').name.includes('改名'), '改名');

// id 冲突拒绝
T.app.pField('pwm_ch1','id','charger_ic');
ok(!!T.findP('pwm_ch1'), 'id冲突拒绝修改');

// ===== 渲染与导出 =====
try { T.app.goto(6); T.app.goto(7); ok(true, '第7/8页渲染无异常'); } catch(e){ ok(false, '渲染异常: '+e.message); }
T.app.exportManifest();
T.app.toggleRoad(0);
ok(T.state.agent.roadmap[0]===true, '路线图勾选');
T.app.archLayer('L0');
T.app.goto(6);

// ===== 状态持久化与迁移 =====
const saved = JSON.parse(global.localStorage.getItem('hwsel-v1'));
ok(saved.agent && Array.isArray(saved.agent.peripherals) && saved.agent.peripherals.length===3, 'agent 状态已持久化');
// 老项目无 agent 字段 → 迁移
delete saved.agent; global.localStorage.setItem('hwsel-v1', JSON.stringify(saved));
eval(src); // 重新加载（模拟老项目打开）
ok(T.state.agent && Array.isArray(T.state.agent.peripherals), '老项目自动补 agent 字段');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
