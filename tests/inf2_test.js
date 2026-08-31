const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, powerRows};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

T.app.goto(1);
const slotKey = T.state.slots[0].key;
// 全部输入通道灌 Infinity / NaN / 负数
T.app.duty(slotKey, '1e999');
T.app.actOv(slotKey, '-1e999');
T.app.powerField('batteryMah', '1e999');
T.app.powerField('loadA', 'abc');
T.app.powerField('tempRise', '1e999');
T.state.bomCustom.push({name:'x', spec:'', pkg:'', qty:1e999, price:1e999, note:''});
T.state.bomCustom.push({name:'y', spec:'', pkg:'', qty:1, price:'abc', note:''});

const finite = x => isFinite(x);
ok(finite(T.state.power.duty[slotKey]) && T.state.power.duty[slotKey]<=100, '① duty Infinity→钳100内: '+T.state.power.duty[slotKey]);
ok(finite(T.state.power.actOv[slotKey]), '② actOv 有限: '+T.state.power.actOv[slotKey]);
ok(finite(T.state.power.batteryMah) && T.state.power.batteryMah>=0, '③ batteryMah 有限: '+T.state.power.batteryMah);
ok(finite(T.state.power.loadA), '③ loadA NaN→有限: '+T.state.power.loadA);
ok(finite(T.state.power.tempRise), '③ tempRise 有限: '+T.state.power.tempRise);
T.app.customField(1,'price','1e999');
ok(finite(T.state.bomCustom[1].price), '④ 自定义行价格有限: '+T.state.bomCustom[1].price);
const bad = T.powerRows().filter(r=>!finite(r.avg));
ok(bad.length===0, '⑤ 功耗行全有限');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
