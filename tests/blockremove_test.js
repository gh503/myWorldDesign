// blockRemove 残留预填提示: 移除有 slots 预填/peripherals 预设的块 → alert 提示"块只预填不锁死"残留去向(第 2/4/8 步);
// 移除纯占位块(无 slots 无 peripherals) → 不触发该提示; 既有移除逻辑(从 state.blocks 过滤)保持不变。
// 纯占位块为临时构造, 用完从 window.BLOCKS 移除 — 不改生产 data 文件
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(el){ if(el && String(el.className||"").includes("toast")) TOASTS.push(el); }}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
const ALERTS = [];
const TOASTS = [];   // toast 捕获
global.alert = m => ALERTS.push(String(m)); global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
const BLOCKS = window.BLOCKS;
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

const DEFAULT_REQ = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
function reset(req){
  T.state.blocks=[]; T.state.slots=null; T.state.agent.peripherals=[];
  T.state.req = Object.assign({}, DEFAULT_REQ, req||{});
  ALERTS.length=0; TOASTS.length=0;
}
const toastStr = () => TOASTS.map(x=>String(x.textContent||'')).join(' || ');
const prefillNote = () => { const s = toastStr(); return s.includes('预填')||s.includes('已移除') ? s : ''; };

// ① b_pwr_li (有 slots 预填 + peripherals 预设): 应用后移除 → 触发残留预填提示
reset();
T.app.blockApply('b_pwr_li');
ok(T.state.blocks.includes('b_pwr_li'), '① 应用 b_pwr_li 成功');
ALERTS.length=0; TOASTS.length=0;   // 只观察 blockRemove 产生的告警
T.app.blockRemove('b_pwr_li');
ok(!T.state.blocks.includes('b_pwr_li'), '① 移除逻辑保持: b_pwr_li 已从 blocks 过滤');
const w1 = prefillNote();
ok(!!w1, '① 移除 b_pwr_li 触发残留预填提示');
ok(w1 && w1.includes('第 2/4/8 步'), '① 提示指引到第 2/4/8 步清理');
ok(w1 && w1.includes('已移除「锂电 18650 供电块」'), '① 提示含块名「锂电 18650 供电块」');
ok(w1 && w1.includes('预填的需求/器件/外设会保留'), '① 提示说明预填会保留(块只预填不锁死语义)');
// ①b 预填确实残留(提示成立的前提): req.power 与 charger_ic 外设仍在
ok(T.state.req.power==='battery', '①b 预填需求残留: req.power=battery 未回滚');
ok(T.state.agent.peripherals.some(p=>p.id==='charger_ic'), '①b 外设预设残留: charger_ic 未回滚');

// ② 纯占位块(临时构造: 无 slots 无 peripherals): 应用后移除 → 不触发该提示
const PH = {id:'b_test_placeholder', cat:'自定义', icon:'🧪', name:'临时占位测试块', desc:'回归专用', match:()=>false, reqPatch:{}};
BLOCKS.push(PH);
try {
  reset();
  T.app.blockApply('b_test_placeholder');
  ok(T.state.blocks.includes('b_test_placeholder'), '② 应用纯占位块成功');
  ALERTS.length=0; TOASTS.length=0;
  T.app.blockRemove('b_test_placeholder');
  ok(!T.state.blocks.includes('b_test_placeholder'), '② 移除逻辑保持: 占位块已从 blocks 过滤');
  ok(!prefillNote(), '② 纯占位块移除不触发残留预填提示 (ALERTS='+ALERTS.length+' 条)');
} finally {
  const ix = BLOCKS.indexOf(PH);
  if(ix>=0) BLOCKS.splice(ix,1);
}
ok(!BLOCKS.some(b=>b.id==='b_test_placeholder'), '② 生产块数据已恢复原样');

// ③ 边界: 提示条件只看 BLOCKS.find(id) 是否有预填(规范字面行为; UI 仅对已应用块调 blockRemove)
reset();
T.app.blockRemove('b_pwr_li');
ok(!!prefillNote(), '③ 移除未应用的 b_pwr_li → 按规范字面仍提示(块有预填)');
T.app.blockRemove('no_such_block_xyz');
ok(toastStr().split(' || ').filter(m=>m.includes('预填')).length===1, '③ 移除不存在的块 id → 无新增提示无异常');

// ④ jsDecode 路径: encodeURIComponent 编码后的 id 同样命中提示
reset();
T.app.blockApply('b_pwr_li');
ALERTS.length=0; TOASTS.length=0;
T.app.blockRemove(encodeURIComponent('b_pwr_li'));
ok(!T.state.blocks.includes('b_pwr_li') && !!prefillNote(), '④ 编码 id 经 jsDecode 后正常移除并提示');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
