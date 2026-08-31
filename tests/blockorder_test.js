// 块应用顺序无关性: 同组合正逆序应用 → 相同槽位预填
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
const COMBO = ['b_core_s3','b_pwr_li','b_sense_ntc','b_act_dc'];
function applyCombo(order){
  T.state.blocks=[]; T.state.slots=null; T.state.agent.peripherals=[];
  T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
  order.forEach(id=>T.app.blockApply(id));
  return T.state.slots.map(s=>s.key+':'+s.selected).join(',');
}
const fwd = applyCombo(COMBO);
const rev = applyCombo([...COMBO].reverse());
ok(fwd===rev, '① 正逆序应用结果一致: mcu='+T.state.slots.find(x=>x.key==='mcu').selected);
ok(fwd.includes('mcu:esp32s3'), '② 核心块预填在电机块之后仍生效(S3+电机跨域组合)');
ok(T.state.req.power==='battery' && T.state.req.motors.includes('dc'), '③ req 合并完整(power+motors)');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
