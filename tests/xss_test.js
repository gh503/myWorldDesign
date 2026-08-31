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
src += '\nglobal.__t = {get state(){return state;}, get DB(){return DB;}, app, rebuildMap, homeChecks, powerRows, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 选型下拉 option 转义
T.app.goto(1); T.app.goto(2);
const slot = T.state.slots[0];
T.DB.find(d=>d.id===slot.selected).name = '<img src=x onerror=alert(1)>';
T.rebuildMap();
T.app.goto(2);
ok(!elems['main'].innerHTML.includes('<img src=x onerror'), '① option 器件名已转义');
ok(elems['main'].innerHTML.includes('&lt;img'), '① 转义形态正确');

// ② homeChecks 消息转义（外设名带 HTML）
T.findP ? null : null;
T.app.pExample();
T.state.agent.peripherals[0].name = '<b onmouseover=evil()>注入名</b>';
T.state.agent.peripherals[0].answers = {reversible:'?', timescale:'?', observable:'?'};
T.app.goto(0);
const home = elems['main'].innerHTML;
ok(!home.includes('<b onmouseover'), '② homeChecks 外设名已转义');

// ③ 远程毒值 act:'abc' → rebuildMap 矫正
T.DB.push({id:'evil1', cat:'x', name:'毒', price:'9.9', act:'abc', slp:undefined, v:'3.3', spec:'a|b'});
T.rebuildMap();
const evil = T.DB.find(d=>d.id==='evil1');
ok(evil.act===0 && evil.slp===0 && evil.price===9.9 && evil.v===3.3, '③ 毒值矫正: act='+evil.act+' slp='+evil.slp+' price='+evil.price);
T.state.slots[0].selected='evil1';
T.app.goto(4);
const bad = T.powerRows().filter(r=>!isFinite(r.avg));
ok(bad.length===0, '③ 功耗行全有限');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
