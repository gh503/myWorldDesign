// blocksAuto 核心块选择: 控制器+电机→RP2040 / 成本≤30→C3 / 成本空→S3; 每场景核心恰1块、电源≤1块
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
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
const catOf = id => { const b=BLOCKS.find(x=>x.id===id); return b?b.cat:'?'; };
function auto(req){
  T.state.blocks=[]; T.state.slots=null; T.state.agent.peripherals=[];
  T.state.req = Object.assign({}, DEFAULT_REQ, req);
  T.app.blocksAuto();
  const cores = T.state.blocks.filter(id=>catOf(id)==='核心');
  const pws = T.state.blocks.filter(id=>catOf(id)==='电源');
  const mcuSlot = (T.state.slots||[]).find(x=>x.key==='mcu');
  return {cores, pws, mcu: mcuSlot && mcuSlot.selected};
}
function common(tag, r){
  ok(r.cores.length===1, tag+' 核心块数量=1 (实际 '+r.cores.length+')');
  ok(r.pws.length<=1, tag+' 电源块数量≤1 (实际 '+r.pws.length+(r.pws.length?': '+r.pws.join(','):'')+')');
}

// ① 控制器架构+直流电机+电池 → RP2040 实时核心(锂电电源块)
let r = auto({arch:'controller', motors:['dc'], power:'battery'});
ok(r.cores.length===1 && r.cores[0]==='b_core_rp2040', '① 核心块仅 b_core_rp2040 (blocks: '+T.state.blocks.join(',')+')');
ok(r.mcu==='rp2040', '① mcu 槽位 = rp2040 (实际: '+r.mcu+')');
common('①', r);

// ② 传感节点+成本20(≤30)+USB → C3 成本敏感核心
r = auto({arch:'sensor_node', motors:[], cost:'20', power:'usb'});
ok(r.cores.length===1 && r.cores[0]==='b_core_c3', '② 核心块仅 b_core_c3 (blocks: '+T.state.blocks.join(',')+')');
ok(r.mcu==='esp32c3', '② mcu 槽位 = esp32c3 (实际: '+r.mcu+')');
common('②', r);

// ③ 传感节点+成本留空+USB → S3 默认核心
r = auto({arch:'sensor_node', motors:[], cost:'', power:'usb'});
ok(r.cores.length===1 && r.cores[0]==='b_core_s3', '③ 核心块仅 b_core_s3 (blocks: '+T.state.blocks.join(',')+')');
ok(r.mcu==='esp32s3', '③ mcu 槽位 = esp32s3 (实际: '+r.mcu+')');
common('③', r);

// ④ 网关架构+4G+无电机+成本留空+USB → S3 默认核心(无线不再限制 S3 匹配)
r = auto({arch:'gateway', wireless:'4g', motors:[], cost:'', power:'usb'});
ok(r.cores.length===1 && r.cores[0]==='b_core_s3', '④ 核心块仅 b_core_s3 (blocks: '+T.state.blocks.join(',')+')');
ok(r.mcu==='esp32s3', '④ mcu 槽位 = esp32s3 (实际: '+r.mcu+')');
common('④', r);

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
