// UX 批次2回归:
// A importJSON 覆盖守卫: 空工程直导(不 confirm) / 非空工程先 confirm / 取消零副作用(state·localStorage·文件读取均不动)
// B 成功反馈 toast化: productApply 单一反馈(不再连弹两条) / blocksAuto 独立+合并两模式 / snapLoad / toast 不随 #main 重渲染丢失
// C Step5 导航去重: 移除「← 上一步」「下一步：控制架构」自定义入口, 补标准 footNav(5), 保留导出 CSV 与自定义物料
// D dismissWelcome 后总览快捷操作区「查看新手指南」重开欢迎/四步指南(始终只渲染一张指南卡片)
// E 静态检查: toast CSS 与统一入口 showToast(text,kind) / 文案「顶栏导入/导出」
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
const TOASTS = [];   // toast 捕获: showToast 产出的 .toast 节点经 document.body.appendChild 出场(download 的 <a> 无 className)
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(el){ TOASTS.push(el); }}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {};
let readerRuns = 0;
global.FileReader = class { readAsText(f){ readerRuns++; this.result = f.text; this.onload(); } };
let alerts = [];
global.alert = m => alerts.push(String(m));
let confirmMsgs = []; let confirmAns = true;
global.confirm = m => { confirmMsgs.push(String(m)); return confirmAns; };
global.location = { reload(){} };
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
const ok = (c,n) => { if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗ FAIL:',n);} };
const cnt = (h,s) => h.split(s).length-1;
const toastStr = () => TOASTS.map(t=>String(t.className||'')+'::'+String(t.textContent||'')).join(' || ');
const proj = JSON.stringify({name:'导入项目X', req:{arch:'sensor_node', power:'usb', wireless:'none', funcs:[], motors:[], display:'none', storage:'none', rtc:false, camera:false, temp:'indoor', cost:''}});

/* ── A: importJSON 覆盖守卫 ── */
// A0 无文件: 直接返回, 不 confirm 不读文件
confirmMsgs = []; readerRuns = 0; TOASTS.length = 0; alerts = [];
eval(SRC + '\nglobal.__u0 = {get state(){return state;}, app, isFresh};');
const U0 = global.__u0;
let crashed = '';
try { U0.app.importJSON({files:[], value:'x'}); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && confirmMsgs.length===0 && readerRuns===0, 'A0 无文件导入静默返回(不 confirm 不读文件)');

// A1 空工程(fresh): 直接导入, 不弹覆盖确认
global.localStorage._s = {};
eval(SRC + '\nglobal.__u1 = {get state(){return state;}, app, isFresh};');
const U1 = global.__u1;
ok(U1.isFresh(), 'A1 前置: 全新工程 isFresh');
confirmMsgs = []; readerRuns = 0; TOASTS.length = 0; alerts = [];
const inp1 = {files:[{text:proj}], value:'chosen.json'};
U1.app.importJSON(inp1);
ok(confirmMsgs.length===0, 'A1 空工程导入不弹覆盖确认');
ok(readerRuns===1 && U1.state.name==='导入项目X', 'A1 空工程导入生效(文件已读取)');
ok(TOASTS.length===1 && toastStr().includes('toast ok') && toastStr().includes('已导入'), 'A1 成功反馈为 ok toast');
ok(!alerts.some(m=>m.includes('已导入')), 'A1 成功反馈不走 alert');
ok(inp1.value==='', 'A1 导入后 file input 复位');

// A2 非空工程 + 取消: 零副作用
global.localStorage._s = {};
eval(SRC + '\nglobal.__u2 = {get state(){return state;}, app, isFresh};');
const U2 = global.__u2;
U2.state.name = '手工项目';   // 非 fresh(name 已变更)
ok(!U2.isFresh(), 'A2 前置: 非空工程 !isFresh');
confirmAns = false; confirmMsgs = []; readerRuns = 0; TOASTS.length = 0; alerts = [];
const before2 = JSON.stringify(U2.state);
const lsBefore2 = global.localStorage.getItem('hwsel-v1');
const inp2 = {files:[{text:proj}], value:'keep.json'};
U2.app.importJSON(inp2);
ok(confirmMsgs.length===1 && confirmMsgs[0].includes('覆盖'), 'A2 非空工程先 confirm(文案含「覆盖」)');
ok(confirmMsgs[0] && confirmMsgs[0].includes('手工项目'), 'A2 confirm 文案指明将被覆盖的当前项目');
ok(readerRuns===0, 'A2 取消后不读文件');
ok(JSON.stringify(U2.state)===before2, 'A2 取消后 state 一字不变');
ok(global.localStorage.getItem('hwsel-v1')===lsBefore2, 'A2 取消后 localStorage 不变');
ok(inp2.value==='', 'A2 取消后 file input 复位(可重选同一文件)');
ok(TOASTS.length===0 && alerts.length===0, 'A2 取消无成功 toast/alert');

// A3 非空工程 + 确认: 正常导入
confirmAns = true; confirmMsgs = []; readerRuns = 0; TOASTS.length = 0;
U2.app.importJSON({files:[{text:proj}], value:'y'});
ok(confirmMsgs.length===1 && readerRuns===1, 'A3 确认后读文件导入');
ok(U2.state.name==='导入项目X', 'A3 确认后项目被替换');
ok(TOASTS.length===1 && toastStr().includes('已导入'), 'A3 导入成功 toast');

// A4 非空工程 + 确认 + 坏文件: 失败仍走 alert(可保留), 不污染当前项目
confirmMsgs = []; TOASTS.length = 0; alerts = [];
const before4 = JSON.stringify(U2.state);
U2.app.importJSON({files:[{text:'{"foo":1}'}], value:'z'});
ok(confirmMsgs.length===1, 'A4 坏文件同样先过覆盖确认');
ok(TOASTS.length===1 && toastStr().includes('文件格式不正确'), 'A4 格式错误走 toast err(失败提示)');
ok(JSON.stringify(U2.state)===before4, 'A4 坏文件不污染当前项目');

/* ── B: 成功反馈 toast 化 ── */
global.localStorage._s = {};
eval(SRC + '\nglobal.__u3 = {get state(){return state;}, app};');
const U3 = global.__u3;
U3.state.product = {dtype:'desktop', lifespan:'', useHours:'', standby:'', net:['wifi'], size:'', env:'', users:'', senses:['temp','show'], proOpen:false};
TOASTS.length = 0; alerts = [];
U3.app.productApply();
ok(alerts.length===0, 'B1 productApply 全程无 alert');
ok(TOASTS.length===1, 'B1 一次点击仅一条成功反馈(此前 productApply+blocksAuto 连弹两条)');
ok(toastStr().includes('已按产品定义写入') && toastStr().includes('自动应用'), 'B1 合并文案覆盖「写需求+选功能块」两部分: '+toastStr());
// B2 blocksAuto 独立调用(快捷操作入口路径): 自带反馈
TOASTS.length = 0;
U3.app.blocksAuto();
ok(TOASTS.length===1 && toastStr().includes('已按需求应用'), 'B2 blocksAuto 独立调用反馈恰一条');
ok(!alerts.some(m=>m.includes('已按需求应用')), 'B2 blocksAuto 反馈不走 alert');
// B3 合并模式 blocksAuto(true): 静默返回块数(productApply 内部路径)
TOASTS.length = 0;
const nB = U3.app.blocksAuto(true);
ok(TOASTS.length===0 && typeof nB==='number' && nB>=0, 'B3 blocksAuto(true) 静默返回应用块数('+nB+')');
// B4 toast 挂在 #main 之外: 整页重渲染后节点仍在(不丢失)
ok(TOASTS.length===0 || !elems['main'].innerHTML.includes(toastStr()), 'B4 前置: toast 内容不在 #main 内');
TOASTS.length = 0;
U3.app.blocksAuto();
U3.app.goto(0);   // 整页重渲染
ok(TOASTS.length===1 && toastStr().includes('已按需求应用') && !elems['main'].innerHTML.includes('已按需求应用'),
   'B4 goto 整页重渲染后 toast 仍在(节点挂 body 不随 #main 重建)');
// B5 snapLoad 成功反馈 toast 化
U3.app.goto(5);
TOASTS.length = 0;
U3.app.snapSave();
TOASTS.length = 0; alerts = [];
U3.app.snapLoad(0);
ok(TOASTS.length===1 && toastStr().includes('已载入') && toastStr().includes('方案A'), 'B5 snapLoad 成功 toast(含快照名)');
ok(!alerts.some(m=>m.includes('已载入')), 'B5 snapLoad 成功提示不走 alert');

/* ── C: Step5/BOM 导航去重 ── */
U3.app.goto(5);
const s5 = elems['main'].innerHTML;
ok(!s5.includes('下一步：控制架构'), 'C1 自定义「下一步：控制架构」快捷入口已移除');
ok(cnt(s5,'app.goto(6)')===1, 'C2 去控制架构(goto(6))仅 footNav 一处(此前 2 处重复入口)');
ok(cnt(s5,'app.goto(4)')===1, 'C2 上一步(goto(4))仅 footNav 一处');
ok(s5.includes('class="card foot-nav"'), 'C3 标准 footNav 存在(BOM 页此前缺失)');
ok(s5.includes('导出 BOM (CSV)'), 'C4 导出 BOM (CSV) 入口保留');
ok(s5.includes('app.addCustom()'), 'C4 添加自定义物料入口保留');

/* ── D: 「查看新手指南」重开四步指南 ── */
global.localStorage._s = {};
eval(SRC + '\nglobal.__u4 = {get state(){return state;}, app, isFresh};');
const U4 = global.__u4;
U4.app.goto(0);
let home = elems['main'].innerHTML;
ok(home.includes('👋 四步做出') && !home.includes('查看新手指南'), 'D1 新用户(未关闭过): 欢迎卡在, 无重开入口');
U4.app.dismissWelcome();
home = elems['main'].innerHTML;
ok(!home.includes('👋 四步做出'), 'D2 关闭后欢迎卡隐藏');
ok(home.indexOf('⚡ 快捷操作')>=0 && home.indexOf('查看新手指南')>home.indexOf('⚡ 快捷操作'), 'D2 「查看新手指南」位于总览快捷操作区');
ok(home.includes('app.showGuide()'), 'D2 入口走 app.showGuide()');
U4.app.showGuide();
home = elems['main'].innerHTML;
ok(home.includes('👋 四步做出'), 'D3 showGuide 重开欢迎/四步指南');
ok(cnt(home,'四步做出')===1, 'D3 指南卡片始终只有一张(无重复大卡)');
ok(!home.includes('查看新手指南'), 'D3 指南打开期间入口隐藏(卡片已在页上)');
U4.app.dismissWelcome();
home = elems['main'].innerHTML;
ok(!home.includes('👋 四步做出') && home.includes('查看新手指南'), 'D4 再次关闭: 卡片隐藏, 入口回归可再开');
// D5 重开状态与业务状态隔离: showGuide 不改 isFresh/hideWelcome 语义
ok(U4.state.hideWelcome===true && !U4.isFresh(), 'D5 showGuide 不翻转 hideWelcome/isFresh(不影响卡点判定)');

/* ── E: 静态检查 ── */
const htmlSrc = fs.readFileSync('硬件选型与BOM工具.html','utf-8');
ok(htmlSrc.includes('.toast-wrap{'), 'E1 toast 容器 CSS 存在(挂 body 固定定位)');
ok(htmlSrc.includes('@keyframes toast-in') && htmlSrc.includes('.toast.out{'), 'E1 toast 出入场动画 CSS 存在');
ok(htmlSrc.includes('.toast.ok{') && htmlSrc.includes('.toast.warn{') && htmlSrc.includes('.toast.err{'), 'E1 ok/warn/err 三种样式');
ok(/function showToast\(text, kind\)/.test(htmlSrc), 'E2 统一入口 showToast(text, kind)');
ok(htmlSrc.includes('顶栏「导出」备份'), 'E3 备份文案为「顶栏「导出」」(单一入口更准确)');
ok(!htmlSrc.includes('「导入/导出」页'), 'E3 旧文案「导入/导出」页 已清除');

console.log('\n=== 通过 ' + pass + ', 失败 ' + fail + ' ===');
process.exit(fail ? 1 : 0);
