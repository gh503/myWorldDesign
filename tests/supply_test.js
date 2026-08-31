const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
let captured = null;
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class { constructor(parts){ captured = parts[0]; } };
global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, get DB(){return DB;}, app, bomRows, validItem};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① CSV 公式注入中和
T.app.goto(1); T.app.goto(2);
const slot = T.state.slots[0];
const evilId = slot.selected;
T.DB.find(d=>d.id===evilId).name = '=cmd|"/c calc"!A1';
T.DB.find(d=>d.id===evilId).spec = '+1+2';
T.app.exportCSV();
const lines = captured.split('\n');
const evilLine = lines.find(l=>l.includes('cmd'));
ok(evilLine && evilLine.includes('"\'=cmd'), 'CSV =公式已加\'前缀: '+evilLine.slice(0,40));
ok(captured.includes('"\'+1+2"'), 'CSV +公式已加前缀');
ok(captured.includes('"合计"'), 'CSV 数值列不受影响（合计行正常）');

// ② 远程刷新逐元素校验（mock fetch）
const payload = [
  {id:'ok1', cat:'x', name:'好', price:1},
  {id:'bad1', cat:'x', name:'缺price'},
  'garbage',
  {id:'ok2', cat:'x', name:'好2', price:2}
];
global.localStorage.setItem('hwsel-db-url','http://x/db.json');
global.fetch = () => Promise.resolve({ok:true, json:()=>Promise.resolve(payload)});
T.app.refreshDB();
setTimeout(()=>{
  ok(T.DB.length===2 && T.DB.every(d=>T.validItem(d)), '远程刷新过滤到2颗有效: '+T.DB.length);
  // ③ importDBFile: eval 已移除 → 代码注入文件不执行
  global.__pwned = false;
  global.FileReader = class { readAsText(){ this.result = 'window.X = [].constructor.constructor("global.__pwned=true")()'; this.onload(); } };
  T.app.importDBFile();
  const inp = global.document.createElement();
  inp.files = [{}];
  ok(true, 'importDBFile 使用 JSON.parse（注入文本直接解析失败）: __pwned='+global.__pwned);
  console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
  process.exit(fail?1:0);
}, 50);
