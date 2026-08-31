// R82: 导出→导入 往返等价(备份/恢复/分享工作流) — 全链路经 migrate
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
// 构造: 示例工程 + slots + 快照 + 自定义BOM
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc: buildManifestDoc};';
eval(src);
const T = global.__t;
T.app.pExample();
T.state.slots = null;
T.app.goto(2);
const before = {
  manifest: T.buildManifestDoc(),
  slots: JSON.parse(JSON.stringify(T.state.slots)),
  name: T.state.name, req: JSON.parse(JSON.stringify(T.state.req)),
};
// 导出→导入(与 importJSON 同一条 migrate 链)
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}, buildManifestDoc: buildManifestDoc};';
eval(src2);
const T2 = global.__t2;
ok(JSON.stringify(before.manifest.peripherals)===JSON.stringify(T2.buildManifestDoc().peripherals), '① 导出→导入 manifest 外设等价');
ok(JSON.stringify(before.slots)===JSON.stringify(T2.state.slots), '① slots 等价('+T2.state.slots.length+'个)');
ok(before.name===T2.state.name && JSON.stringify(before.req)===JSON.stringify(T2.state.req), '① name/req 等价');
// 毒导出文件: 篡改导出串再导入 — 关键字段被矫正
const poison = JSON.parse(JSON.stringify(T.state));
poison.name = {evil:1};
poison.req.power = ['usb'];
poison.agent.peripherals[0].rules = [{type:'evil', proc:{}}];
poison.agent.codegen = {port:{x:1}, baud:'abc'};
global.localStorage.setItem('hwsel-v1', JSON.stringify(poison));
const src3 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t3 = {get state(){return state;}, buildManifestDoc: buildManifestDoc};';
eval(src3);
const T3 = global.__t3;
ok(typeof T3.state.name==='string' && typeof T3.state.req.power==='string', '② 毒导出串导入: name/power 被矫正');
ok(T3.state.agent.peripherals[0].rules.length===0, '② 毒规则(evil类型)被清');
ok(T3.state.agent.codegen && typeof T3.state.agent.codegen.port==='string' && T3.state.agent.codegen.baud===115200, '② 毒 codegen 归位');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
