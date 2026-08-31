// R81: 器件库混合毒档 — 合法自定义器件不陪葬 + 全灭回退语义
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click:{}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
function boot(db){
  global.localStorage.setItem('hwsel-db-v1', JSON.stringify(db));
  const src = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__tX = {get state(){return state;}, app, getDB:()=>DB, getBuiltin:()=>cloneDB(BUILTIN_DB)};';
  eval(src);
  return global.__tX;
}
// ① 混合库: 合法自定义器件不陪葬
let T = boot([
  {id:'my1', cat:'mcu', name:'我的MCU', spec:'s', pkg:'q', price:9.9, act:1, slp:0.1, v:3.3, risk:'', alt:'', note:'', links:{off:'',ds:'',ref:'',buy:''}},
  {id:'my2', cat:'mcu', name:'', price:1},   // 毒: 空名
  null, 'str', 42,
  {cat:'mcu', name:'无id', price:1},   // 缺 id
]);
ok(T.getDB().some(x=>x.id==='my1') && !T.getDB().some(x=>x.id==='my2'), '① 混合库: 合法my1存活, 毒my2/无id/非对象被滤');
// ② 合法器件字段保真
const saved = T.getDB().find(x=>x.id==='my1');
ok(saved.price===9.9 && saved.act===1 && saved.links && saved.links.ds==='', '① 合法器件字段无损');
// ③ 全灭回退: 库里全是毒 → 回退内置(不崩)
T = boot([{id:'x', name:'', price:1}, null]);
ok(Array.isArray(T.getDB()) && T.getDB().length>50 && T.getDB().some(x=>x.id==='esp32s3'), '③ 全毒库回退内置(不崩不空白)');
// ③b 毒数值钳制/串数值转数/合法缺省不动(往返保真)
T = boot([{id:'ok', cat:'mcu', name:'OK', price:5, act:'abc', peak:{x:1}, v:'3.3'}]);
const d = T.getDB()[0];
ok(d.act===0 && d.peak===0 && d.v===3.3, '③b 毒数值钳0/串数值转数');
T = boot([{id:'ok', cat:'mcu', name:'OK', price:5, act:1}]);
ok(!('peak' in T.getDB()[0]), '③b 合法缺省字段不强加(peak)');
// ④ 非法JSON/非数组
global.localStorage.setItem('hwsel-db-v1', 'not json');
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__tY = {getDB:()=>DB};';
eval(src2);
ok(Array.isArray(global.__tY.getDB()) && global.__tY.getDB().length>50, '④ 非法JSON回退内置');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
