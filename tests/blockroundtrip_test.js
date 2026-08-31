// 功能块 export/import 全链往返(临时审计固化为正式套件) — 真实链路:
//   blockApply×4 → exportJSON(Blob 捕获) → 清 localStorage + 新实例 → importJSON(FileReader 注入) → 状态/manifest 等价
// DOM/FileReader/Blob 捕获模式复用 tests/exportimport_test.js / tests/blocklib_test.js / tests/hwsel_test14.js
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
// Blob 捕获: exportJSON → download 的导出内容经 new Blob([content]) + URL.createObjectURL 出场
let __blobs = [];
global.Blob = class { constructor(parts, opts){ this.parts = parts || []; this.type = (opts && opts.type) || ''; } };
global.URL = { createObjectURL: b => { __blobs.push(b); return 'blob:x'; }, revokeObjectURL(){} };
global.setTimeout = fn => 0;
// FileReader 注入: importJSON 经 rd.readAsText(f) 同步回调(与 hwsel_test14 同模式)
global.FileReader = class { readAsText(f){ this.result = f.text; this.onload(); } };
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
// HTML 内联脚本: run.sh 已提取至 /tmp/hwsel_check.js; 单独跑本套件时自助从 HTML 提取(不依赖浏览器)
let SRC = null;
if (fs.existsSync('/tmp/hwsel_check.js')) SRC = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
else {
  const m = fs.readFileSync('硬件选型与BOM工具.html','utf-8').match(/<script>\n'use strict';([\s\S]*?)<\/script>/);
  if (m) SRC = m[1];
}
if (!SRC) { console.log('✗ 未找到 HTML 内联脚本(先执行 bash tests/run.sh)'); process.exit(1); }

let pass = 0, fail = 0;
const ok = (c,n) => { if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const BLOCK_IDS = ['b_core_s3','b_pwr_li','b_sense_ntc','b_act_dc'];
const strip = d => { const c = JSON.parse(JSON.stringify(d)); delete c.generated; return c; };   // 忽略 generated 时间戳

// ① 实例1: 真实 blockApply 应用四个功能块(与 app.homeDemo 同一调用链)
eval(SRC + '\nglobal.__t1 = {get state(){return state;}, app, buildManifestDoc};');
const T1 = global.__t1;
BLOCK_IDS.forEach(id => T1.app.blockApply(id));
ok(BLOCK_IDS.every(id => T1.state.blocks.includes(id)) && T1.state.blocks.length===4,
   '① 四块应用: ' + T1.state.blocks.join(','));

// ② 真实 exportJSON → Blob 捕获导出 JSON
__blobs = [];
T1.app.exportJSON();
const exported = __blobs.length ? __blobs[__blobs.length-1].parts.join('') : null;
ok(typeof exported==='string' && exported.length>0, '② exportJSON 捕获(' + (exported||'').length + ' 字符)');
const doc = JSON.parse(exported);
ok(Array.isArray(doc.blocks) && BLOCK_IDS.every(id => doc.blocks.includes(id)),
   '② 导出 JSON blocks 含四个 id: ' + (doc.blocks||[]).join(','));

// 导出前基线(深拷贝, 与导入后逐项对比)
const before = {
  blocks: JSON.parse(JSON.stringify(T1.state.blocks)),
  req: JSON.parse(JSON.stringify(T1.state.req)),
  slotSel: T1.state.slots.map(s => ({key:s.key, selected:s.selected})),
  peripherals: JSON.parse(JSON.stringify(T1.state.agent.peripherals)),
  manifest: strip(T1.buildManifestDoc()),
};
ok(before.peripherals.length===3 && before.peripherals.every(p => p.id),
   '② 块外设预设并入: ' + before.peripherals.map(p => p.id).join(','));

// ③ 清空 localStorage → 重新 eval 新实例 → 真实 importJSON 导入捕获 JSON
global.localStorage._s = {};
eval(SRC + '\nglobal.__t2 = {get state(){return state;}, app, buildManifestDoc};');
const T2 = global.__t2;
ok(T2.state.blocks.length===0 && !global.localStorage.getItem('hwsel-v1'), '③ 清档后新实例: 零块空档');
T2.app.importJSON({files:[{text:exported}], value:'x'});

// ④ 导入后与导出前一致
ok(JSON.stringify(T2.state.blocks)===JSON.stringify(before.blocks),
   '④ 导入后 blocks 一致: ' + T2.state.blocks.join(','));
ok(JSON.stringify(T2.state.req)===JSON.stringify(before.req), '④ 导入后 req 一致');
const slotSel2 = T2.state.slots.map(s => ({key:s.key, selected:s.selected}));
ok(JSON.stringify(slotSel2)===JSON.stringify(before.slotSel),
   '④ 导入后 slots.selected 一致(' + slotSel2.length + ' 槽)');
// agent.peripherals: id 顺序一致 + 导出前每个字段原样保留;
// 唯一允许的差异是 migrate 对缺省字段的补全(hw:[] — 块预设无 hw 字段, 导入时按新版格式自动补全)
const MIGRATE_DEFAULTS = { hw: [] };
const afterP = T2.state.agent.peripherals;
const pIdsOk = JSON.stringify(afterP.map(p => p.id))===JSON.stringify(before.peripherals.map(p => p.id));
const pFieldsOk = before.peripherals.every((bp, i) => {
  const ap = afterP[i] || {};
  return Object.keys(bp).every(k => JSON.stringify(bp[k])===JSON.stringify(ap[k]))       // 原有字段零漂移
      && Object.keys(ap).every(k => k in bp || JSON.stringify(ap[k])===JSON.stringify(MIGRATE_DEFAULTS[k]));   // 新增仅许 migrate 默认值
});
ok(pIdsOk && pFieldsOk,
   '④ 导入后 agent.peripherals id/字段一致(仅 migrate 补全 hw:[]): ' + afterP.map(p => p.id).join(','));
ok(JSON.stringify(strip(T2.buildManifestDoc()))===JSON.stringify(before.manifest),
   '④ buildManifestDoc 一致(忽略 generated)');

console.log('\n=== 通过 ' + pass + ', 失败 ' + fail + ' ===');
process.exit(fail ? 1 : 0);
