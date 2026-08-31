// 新用户零状态全流程模拟: 无localStorage → 推荐路径走到底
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
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 零状态首页: 欢迎横幅 + 演示按钮存在
T.app.goto(0);
const home = elems['main'].innerHTML;
ok(home.includes('演示项目') || home.includes('homeDemo'), '① 零状态首页有演示入口');
// ② 点"一键载入演示项目" = homeDemo
let crashed='';
try { T.app.homeDemo(); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '② homeDemo 一键载入'+(crashed?' 崩→ '+crashed:''));
ok(T.state.agent.peripherals.length===3, '② 演示外设 3 个(A/B/C 各一)');
// ③ 按推荐路径: 页8 看范例
crashed='';
try { T.app.goto(7); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && elems['main'].innerHTML.includes('能力矩阵'), '③ 页8 Manifest 渲染');
// ④ 页9 下载产物
crashed='';
try { T.app.goto(8); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && elems['main'].innerHTML.includes('下载全部 (9 个文件)'), '④ 页9 可下载 9 产物');
// ⑤ 全产物可构建
crashed='';
try {
  const arts = T.buildArtifacts(T.buildManifestDoc(), T.state.agent.codegen);
  const keys = Object.keys(arts);
  ok(keys.length===9 && arts.readme.text.includes('5 分钟跑通'), '⑤ 9 产物含 README');
} catch(e){ ok(false, '⑤ 产物构建崩→ '+e.message.split('\n')[0]); }
// ⑥ 保存→重载保真(新用户第一次保存)
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}, buildManifestDoc};';
eval(src2);
ok(global.__t2.buildManifestDoc().peripherals.length===3, '⑥ 保存→重载 保真');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
