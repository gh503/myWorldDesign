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
src += '\nglobal.__t = {get state(){return state;}, app, genSlots, powerRows};';
eval(src);
const T = global.__t;

// 场景1: 占空比恶意值
T.app.goto(1);
const slots = T.state.slots;
try {
  T.app.duty(slots[0].key, '-50');
  T.app.duty(slots[1].key, '99999');
  T.app.duty(slots[2].key, 'abc');
  T.app.goto(4);
  const rows = T.powerRows();
  const bad = rows.filter(r=>!(r.duty>=0 && r.duty<=100) || !isFinite(r.avg));
  console.log('① 占空比恶意值:', bad.length ? '✗ 未钳制: '+JSON.stringify(bad.map(r=>[r.d.name,r.duty])) : '✓ 全在 0-100 有限域');
} catch(e) { console.log('① 占空比恶意值: 💥 崩溃', e.message.split('\n')[0]); }

// 场景3: 导入类型敌意
const hostile = JSON.stringify({name:'x', req:{power:'usb', motors:'dc', funcs:'th', wireless:123, lowpower:'yes'}, agent:{peripherals:'nope'}});
try {
  global.FileReader = class { readAsText(f){ this.result = hostile; this.onload(); } };
  T.app.importJSON({files:[{}]});
  T.state.slots = T.genSlots(T.state.req);
  console.log('③ 类型敌意导入:', '未崩溃, motors='+JSON.stringify(T.state.req.motors));
} catch(e) { console.log('③ 类型敌意导入: 💥', e.message.split('\n')[0]); }
