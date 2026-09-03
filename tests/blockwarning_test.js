// blockApply 预填未应用警告: 正常路径不触发; 块预填指向无效候选/不存在槽位时触发"预填未应用"alert
// 用可控方式临时修改 window.BLOCKS 中测试块的 slots, 用完恢复 — 不改生产 data 文件
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
const TOASTS = [];   // toast 捕获: showToast 产出的 .toast 节点经 document.body.appendChild 出场(download 的 <a> 无 className)
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(el){ TOASTS.push(el); }}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
const ALERTS = [];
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
const warned = () => toastText() && toastText().includes('预填未应用') ? toastText() : '';
const toastText = () => TOASTS.map(t=>String(t.textContent||'')).join(' || ');

// ① 正常 blocksAuto: 成功反馈走非阻塞 toast("已按需求应用…"), 不再使用 alert; 无"预填未应用"警告
reset();
T.app.blocksAuto();
ok(TOASTS.length===1 && toastText().includes('已按需求应用'), '① blocksAuto 业务 toast 恰一条 ('+TOASTS.length+' 条)');
ok(!ALERTS.some(m=>m.includes('已按需求应用')), '① 成功反馈不再走 alert (alert '+ALERTS.length+' 条)');
ok(!warned(), '① 正常 blocksAuto 不触发"预填未应用"警告');
ok(String((TOASTS[0]||{}).className||'').includes('toast ok'), '① toast 节点带 .toast.ok 类');
const mcuSlot = (T.state.slots||[]).find(x=>x.key==='mcu');
ok(mcuSlot && mcuSlot.selected==='esp32s3', '① mcu 槽位正常预填 esp32s3 (实际: '+(mcuSlot&&mcuSlot.selected)+')');

// ② 正常 blockApply 单块: 无警告
reset();
T.app.blockApply('b_core_s3');
ok(!warned(), '② 正常 blockApply(b_core_s3) 不触发警告');

// ③ 临时污染: b_core_s3.slots.mcu 指向不存在候选值 → 触发警告, 其余有效预填仍应用, 用完恢复
const blk = BLOCKS.find(b=>b.id==='b_core_s3');
const origSlots = blk.slots;
blk.slots = Object.assign({}, origSlots, {mcu:'no_such_mcu_xyz'});
try {
  reset();
  T.app.blockApply('b_core_s3');
  const w = warned();
  ok(!!w, '③ 候选不含意图值 → 触发"预填未应用"警告');
  ok(w && w.includes('no_such_mcu_xyz') && w.includes('主控 MCU/MPU'), '③ 警告列出未应用槽位(中文title=mcu=no_such_mcu_xyz)');
  ok(w && w.includes('第 4 步'), '③ 警告提示去第 4 步器件选型确认');
  const dbg = (T.state.slots||[]).find(x=>x.key==='dbg');
  ok(dbg && dbg.selected==='ch340c', '③ 其余有效预填 dbg=ch340c 仍正常应用 (实际: '+(dbg&&dbg.selected)+')');
} finally { blk.slots = origSlots; }

// ④ 临时污染: 块预填指向不存在的槽位 key → 触发警告, 用完恢复
blk.slots = Object.assign({}, origSlots, {ghost_slot:'whatever'});
try {
  reset();
  T.app.blockApply('b_core_s3');
  const w = warned();
  ok(!!w, '④ 槽位不存在 → 触发"预填未应用"警告');
  ok(w && w.includes('ghost_slot=whatever'), '④ 警告列出未应用槽位 ghost_slot=whatever');
} finally { blk.slots = origSlots; }
ok(blk.slots===origSlots && blk.slots.mcu==='esp32s3' && !('ghost_slot' in blk.slots), '④ 生产块数据已恢复原样');

// ⑤ 恢复后再次正常应用: 无警告(确认无污染残留)
reset();
T.app.blockApply('b_core_s3');
ok(!warned(), '⑤ 恢复后 blockApply 不再触发警告');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
