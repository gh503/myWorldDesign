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
// 毒 DB 存储: 首元素合法, 后续毒
global.localStorage.setItem('hwsel-db-v1', JSON.stringify([{id:'ok1',cat:'x',name:'好',price:1}, null, 'str', {id:'bad'}, {id:'ok2',cat:'x',name:'好2',price:'2'}]));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get DB(){return DB;}, validItem};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
ok(T.DB.length===2 && T.DB.every(d=>T.validItem(d)), '① 毒DB逐元素过滤: '+T.DB.length+' 颗存活(此前 null 会混入)');
// ② core 文件毒形态
const core = [null, 'x', {id:'a'}, {id:'b', deleted:true, cat:'y', name:'b', price:1}];
global.window.HWDB_CORE = core; global.window.HWDB_CUSTOM = [{id:'b', deleted:true}];
// 重新 eval mergeFileDB
const m2 = src.match(/function mergeFileDB\(\)\{[\s\S]*?\n\}/);
if(m2){ eval(m2[0]); const r = mergeFileDB(); ok(r.length===1 && r[0].id==='a', '② core/custom 毒形态过滤: '+JSON.stringify(r.map(d=>d.id))); }
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
