const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒4', req:{power:['usb'], cost:{evil:1}, lowpower:'yes', wireless:{}, temp:99, volume:null},
  agent:{peripherals:[], roadmap:{}}, snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const r = T.state.req;
ok(r.power==='usb' && typeof r.power==='string', '① 毒power数组→默认串: '+JSON.stringify(r.power));
ok(r.cost==='' && r.lowpower===false, '① 毒cost对象/lowpower串→归位');
ok(r.wireless==='none' && r.volume==='proto' && r.temp==='indoor', '① 毒wireless/temp/volume→默认');
// 合法值不误伤
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'好档', req:{power:'battery', lowpower:true, cost:50, funcs:['th'], motors:['dc'], temp:'outdoor'},
  agent:{peripherals:[], roadmap:{}}, snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
// 重新加载需要重启脚本 — 用 journey 风格内嵌第二遍
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}};';
eval(src2);
const r2 = global.__t2.state.req;
ok(r2.power==='battery' && r2.lowpower===true && r2.cost===50, '② 合法值保留: '+JSON.stringify([r2.power, r2.lowpower, r2.cost]));
ok(JSON.stringify(r2.funcs)==='["th"]' && JSON.stringify(r2.motors)==='["dc"]' && r2.temp==='outdoor', '② 合法数组/枚举保留');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
