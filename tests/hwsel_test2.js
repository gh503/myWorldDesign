// ---- DOM 桩 ----
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, onchange:null, type:'', accept:'' }; }
global.document = {
  getElementById: id => (elems[id] = elems[id] || fakeEl()),
  createElement: () => fakeEl(),
  querySelector: () => null,
  body: { appendChild(){}, },
};
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=> 'blob:x', revokeObjectURL(){} };
global.Blob = class {};
global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true;
global.location = { reload(){} };

const fs = require('fs');
// 加载真实 data 文件（与浏览器 <script src> 等效）
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js']) {
  eval(fs.readFileSync(f, 'utf-8'));
}
let src = fs.readFileSync('/tmp/hwsel_check.js', 'utf-8');
src += '\nglobal.__t = {state, genSlots, runChecks, bomRows, powerRows, app, sanitizeSlots, linkBtns, cloneDB, BUILTIN_DB, mergeFileDB, getDB:()=>DB, getMAP:()=>DBMAP};';
eval(src);
const T = global.__t;

let pass = 0, fail = 0;
function ok(cond, name){ if(cond){pass++;} else {fail++; console.log('✗ FAIL:', name);} }

// ===== 1. 文件库加载与合并 =====
ok(T.BUILTIN_DB.length === 61, '文件核心库 61 颗, 实际='+T.BUILTIN_DB.length);
ok(T.getDB().length === 61, '默认使用文件库(无页面副本)');
ok(!!T.getMAP()['esp32s3'], 'DBMAP 构建正常');

// ===== 2. custom 覆盖与 deleted 隐藏 =====
global.window.HWDB_CUSTOM = [
  {id:'esp32s3', cat:'主控', name:'ESP32-S3 覆盖版', spec:'x', pkg:'p', price:99, act:1, slp:0, v:3.3},
  {id:'mq2', deleted:true},
  {id:'my_new', cat:'传感器', name:'新增定制件', spec:'s', pkg:'p', price:5, act:1, slp:0, v:3.3},
];
const merged = T.mergeFileDB();
ok(merged.length === 61, '覆盖1+隐藏1+新增1 → 总数不变, 实际='+merged.length);
ok(merged.find(d=>d.id==='esp32s3').name === 'ESP32-S3 覆盖版', '同 id 覆盖核心库生效');
ok(!merged.find(d=>d.id==='mq2'), 'deleted 隐藏生效');
ok(!!merged.find(d=>d.id==='my_new'), '新增生效');
global.window.HWDB_CUSTOM = []; // 还原

// ===== 3. 本地资料链接 =====
const html1 = T.linkBtns({id:'zzz', cat:'x', name:'Test A', spec:'', pkg:'', price:1, links:{local:'docs/zzz/ds.pdf'}});
ok(html1.includes('本地资料') && html1.includes('docs/zzz/ds.pdf'), '📁 本地资料按钮渲染');
const html2 = T.linkBtns(T.getMAP()['esp32s3']);
ok(html2.includes('espressif.com.cn') && html2.includes('szlcsc.com'), 'links.js 链接生效(官网+自动立创购买)');

// ===== 4. 全流程渲染回归 =====
T.state.req = {arch:'portable', power:'battery', wireless:'4g', lowpower:false,
  funcs:['th'], display:'oled', motors:['dc'], storage:'fram', rtc:true,
  camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.slots = null;
try { for(let i=0;i<=5;i++) T.app.goto(i); ok(true, '六步渲染无异常'); }
catch(e){ ok(false, '渲染异常: '+e.message); }

// ===== 5. 页面编辑→副本→回到文件库 =====
T.app.goto(5);
T.app.editItem('esp32s3');
elems['modalText'].value = JSON.stringify(Object.assign({}, T.getMAP()['esp32s3'], {price: 25}), null, 2);
T.app.saveModal();
ok(T.getMAP()['esp32s3'].price===25, '页面编辑生效');
ok(!!global.localStorage.getItem('hwsel-db-v1'), '编辑后产生页面副本');
T.app.useFileDB();
ok(!global.localStorage.getItem('hwsel-db-v1'), '回到文件库：副本已清除');
ok(T.getMAP()['esp32s3'].price===18, '回到文件库：价格恢复文件值 18');

// ===== 6. 导出库文件 =====
T.app.exportDBFile(); // download 桩不报错即过
ok(true, '导出库为文件执行正常');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
