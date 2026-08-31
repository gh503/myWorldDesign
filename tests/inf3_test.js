const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange:{}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
// 老毒存档（R42 之前写入的形态）
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'老毒档', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}},
  snapshots:[], bomCustom:[{name:'x', qty:1e999, price:1e999}],
  power:{duty:{主控:1e999}, actOv:{主控:-1e999}, batteryMah:1e999, loadA:'abc', tempRise:-1e999}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, migrateState, powerRows};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

const st = T.state;
ok(isFinite(st.power.duty['主控']) && st.power.duty['主控']<=100, '① 老档 duty Infinity→钳制: '+st.power.duty['主控']);
ok(isFinite(st.power.actOv['主控']) && st.power.actOv['主控']>=0, '② 老档 actOv→有限: '+st.power.actOv['主控']);
ok(st.power.batteryMah===2000, '③ 老档 batteryMah Infinity→2000: '+st.power.batteryMah);
ok(isFinite(st.power.loadA) && st.power.loadA>=0, '③ 老档 loadA abc→有限: '+st.power.loadA);
ok(isFinite(st.bomCustom[0].qty) && isFinite(st.bomCustom[0].price), '④ 老档自定义行数量/价格有限');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
