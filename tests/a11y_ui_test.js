// a11y / 前端审查修复回归:
// ① 生成表格全部包裹 .tbl-wrap 且带 thead/tbody; ② sticky 表头避让 54px header;
// ③ .slot-head 无假 pointer/.slot.open 恒定高亮已移除; ④ hover 不覆盖 total-row;
// ⑤ modal Esc/点遮罩关闭 + role=dialog; ⑥ nav .step 与 .chk 键盘可达 + aria-current;
// ⑦ 移动端 header 允许换行 pname 收缩; ⑧ focus-visible 统一;
// ⑨ 控制架构页 .layer role=button + aria-expanded 状态联动; ⑩ openModal 焦点移入弹窗。
const elems = {};
function fakeEl(){ return {
  innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){ this._foci=(this._foci||0)+1; },
  setSelectionRange(){}, onchange:null, type:'', accept:'',
  _ev:{}, addEventListener(type, fn){ this._ev[type]=fn; }
}; }
const docHandlers = {};
global.document = {
  getElementById: id => (elems[id] = elems[id] || fakeEl()),
  createElement: () => fakeEl(),
  querySelector: () => null,
  body: { appendChild(){} },
  execCommand: () => true,
  addEventListener(type, fn){ docHandlers[type] = fn; }
};
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=> 'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {app, state, openModal, getModalMode:()=>modalMode};';
eval(src);
const T = global.__t;

let pass = 0, fail = 0;
const ok = (c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗ FAIL:',n);} };
const htmlSrc = fs.readFileSync('硬件选型与BOM工具.html','utf-8');

/* ===== ① 生成表格: .tbl-wrap 包裹 + thead/tbody 齐全 ===== */
function tableAudit(name){
  const h = elems['main'].innerHTML;
  const t = (h.match(/<table>/g)||[]).length;
  const w = (h.match(/<div class="tbl-wrap"><table>/g)||[]).length;
  /* B 批输入重构: 器件库结果 tbody 带 id="dbTbody"(防抖局部重绘用) → 统计兼容 <tbody 属性> 形式 */
  const th = (h.match(/<thead[\s>]/g)||[]).length, tb = (h.match(/<tbody[\s>]/g)||[]).length;
  ok(t>0 && t===w, name+': 全部 '+t+' 个表都包了 .tbl-wrap');
  ok(th===t && tb===t, name+': thead/tbody 各 '+t+' 个 (实际 '+th+'/'+tb+')');
  ok(!h.includes('<table><tr>'), name+': 无"表头直连 table"的旧结构残留');
  return h;
}
T.app.goto(4); tableAudit('功耗页');
const pw = elems['main'].innerHTML;
ok(pw.includes('<tr class="total-row">') && pw.indexOf('<tbody>') < pw.indexOf('<tr class="total-row">'), '功耗页: total-row 在 tbody 内');
T.app.goto(5); tableAudit('BOM 页');
T.app.goto(9); tableAudit('器件数据库页');
T.app.pExample();          // 载入 A/B/C 示例外设 → params/rules/矩阵表出现
T.app.goto(7); const manH = tableAudit('Manifest 页');
ok(manH.includes('能力矩阵'), 'Manifest 页: 能力矩阵表出现且已计入包裹统计');
T.app.goto(6);
const archH = elems['main'].innerHTML;
ok(!(archH.match(/<table>/g)||[]).length || (archH.match(/<table>/g)||[]).length === (archH.match(/<div class="tbl-wrap"><table>/g)||[]).length, '控制架构页: 无未包裹表格');

/* 快照表: 存两个不同选型的快照 → 列表表 + 差异表都有 thead/tbody */
T.app.goto(5);
T.app.snapSave();
const sl = T.state.slots.find(s=>s.candidates.length>1);
if(sl){ sl.selected = sl.candidates[1]; T.app.snapSave(); }
const bomH = elems['main'].innerHTML;
ok(bomH.includes('方案快照') && (bomH.match(/<table>/g)||[]).length === (bomH.match(/<div class="tbl-wrap"><table>/g)||[]).length, 'BOM 页(含快照/差异表): 全部包裹');

/* ===== ② CSS: sticky 表头避让 header / header 引用同一 token ===== */
ok(htmlSrc.includes('--header-h: 54px;'), 'CSS: --header-h=54px token 存在');
ok(/header\{[^}]*min-height:var\(--header-h\)[^}]*flex-wrap:wrap[^}]*\}/.test(htmlSrc), 'CSS: header min-height 用 token 且允许 wrap');
ok(htmlSrc.includes('thead{position:sticky; top:var(--header-h); z-index:1;}'), 'CSS: 裸表 sticky 表头 top 避开 54px header');
ok(htmlSrc.includes('.tbl-wrap thead{top:0;}'), 'CSS: .tbl-wrap 内表头以容器顶为基准');
ok(htmlSrc.includes('.tbl-wrap{overflow-x:auto;'), 'CSS: .tbl-wrap 横向滚动');
ok(htmlSrc.includes('position:sticky; top:calc(var(--header-h) + 12px);'), 'CSS: nav sticky top 随 header token 偏移');

/* ===== ③ slot: 无假可供性 ===== */
ok(!/\.slot-head\{[^}]*cursor\s*:\s*pointer/.test(htmlSrc), 'CSS: .slot-head 无 cursor:pointer');
ok(!htmlSrc.includes('.slot.open{') && !htmlSrc.includes('.slot.open .slot-body'), 'CSS: .slot.open 恒定高亮规则已删');
ok(/\.slot-body\{[^}]*display:block/.test(htmlSrc), 'CSS: .slot-body 常开(不假装可折叠)');
T.app.goto(3);
const slotH = elems['main'].innerHTML;
ok(slotH.includes('slot-head') && !slotH.includes('class="slot open'), '器件选型页: slot 不再带恒定 open 类');

/* ===== ④ hover 不覆盖 total-row ===== */
ok(htmlSrc.includes('tbody tr:not(.total-row):hover td{background:var(--accent-bg);}'), 'CSS: tr:hover 用 :not(.total-row) 排除合计行');

/* ===== ⑤ modal: Esc / 点遮罩关闭 + dialog 语义 ===== */
ok(htmlSrc.includes('role="dialog" aria-modal="true" aria-labelledby="modalTitle"'), 'HTML: .box role=dialog + aria-modal + aria-labelledby');
ok(htmlSrc.includes('aria-label="产品名称"'), 'HTML: 项目名输入有 aria-label');
ok(htmlSrc.includes('aria-label="导出项目 JSON"') && htmlSrc.includes('aria-label="导出 BOM CSV"'), 'HTML: emoji 按钮 aria-label');
ok(htmlSrc.includes('[role="button"]:focus-visible') && htmlSrc.includes('.chk:focus-visible'), 'CSS: 统一 focus-visible 焦点环');
const kd = docHandlers['keydown'];
ok(typeof kd === 'function', 'JS: document 级 keydown 处理器已挂载');
T.openModal('编辑器件：esp32s3', '{}', {type:'item', id:'esp32s3'});
ok(elems['modal'].style.display==='flex' && T.getModalMode(), 'openModal: 弹窗打开');
ok((elems['modalText']._foci||0)>=1, 'openModal: 焦点自动移入弹窗输入框(modalText)');
elems['modal']._ev['mousedown']({target:{tagName:'DIV'}});   // 点在 .box 内(target≠遮罩) → 不关
ok(elems['modal'].style.display==='flex', '点遮罩内 .box 不关闭');
elems['modal']._ev['mousedown']({target: elems['modal']});   // 点遮罩空白
ok(elems['modal'].style.display==='none' && !T.getModalMode(), '点遮罩空白关闭弹窗');
T.openModal('编辑器件', '{}', {type:'item', id:'esp32s3'});
kd({key:'Escape', target:{closest:()=>null}, preventDefault(){}});
ok(elems['modal'].style.display==='none' && !T.getModalMode(), 'Esc 关闭弹窗');
T.openModal('编辑器件', '{}', {type:'item', id:'esp32s3'});
elems['modal'].style.display='none'; elems['modal'].style.display='flex'; // 保持打开
kd({key:'a', target:{closest:()=>null}, preventDefault(){}});
ok(elems['modal'].style.display==='flex' && !!T.getModalMode(), '普通按键不误关弹窗');
T.app.closeModal();

/* Enter/Space 委托: role=button 的 div 触发 click, 原生 button/控件跳过 */
let fired = 0;
const fakeBtn = { tagName:'DIV', click(){ fired++; } };
kd({key:'Enter', target:{closest:()=>fakeBtn}, preventDefault(){}});
ok(fired===1, 'Enter 触发 role=button 元素');
kd({key:' ', target:{closest:()=>fakeBtn}, preventDefault(){}});
ok(fired===2, 'Space 触发 role=button 元素');
const nativeBtn = { tagName:'BUTTON', click(){ fired++; } };
kd({key:'Enter', target:{closest:()=>nativeBtn}, preventDefault(){}});
ok(fired===2, '原生 button 不重复触发');
const linkHref = { tagName:'A', getAttribute:()=>'#x', click(){ fired++; } };
kd({key:'Enter', target:{closest:()=>linkHref}, preventDefault(){}});
ok(fired===2, '带 href 的链接不重复触发');
const chipNoHref = { tagName:'A', getAttribute:()=>null, click(){ fired++; } };
kd({key:'Enter', target:{closest:()=>chipNoHref}, preventDefault(){}});
ok(fired===3, '无 href 的 <a role=button>(候选 chip) 由 Enter 触发');
const inputEl = { tagName:'INPUT', click(){ fired++; } };
kd({key:' ', target:{closest:()=>inputEl}, preventDefault(){}});
ok(fired===3, '表单控件不重复触发');
kd({key:'Enter', target:{closest:()=>null}, preventDefault(){}});
ok(fired===3, '无 role=button 目标时不触发');

/* ===== ⑥ nav/.chk 键盘可达 + aria-current ===== */
T.app.goto(0);
let nav = elems['nav'].innerHTML;
let steps = [...nav.matchAll(/<div class="step( active)?" role="button" tabindex="0"( aria-current="page")? onclick="app\.goto\((\d)\)"/g)];
ok(steps.length===10, 'nav 10 项全部带 role=button + tabindex=0');
ok(steps.filter(m=>m[2]).length===1 && steps.find(m=>m[2])[3]==='0', '首页 aria-current="page" 且唯一');
T.app.goto(3);
nav = elems['nav'].innerHTML;
const cur = [...nav.matchAll(/aria-current="page" onclick="app\.goto\((\d)\)"/g)];
ok(cur.length===1 && cur[0][1]==='3', 'goto(3) 后 aria-current 随当前项移动');
T.app.goto(1);
const s1 = elems['main'].innerHTML;
ok(!/class="chk[^"]*"(?! role="button" tabindex="0")/.test(s1), '需求页: 所有 .chk 都带 role=button tabindex=0');
ok((s1.match(/aria-pressed="/g)||[]).length > 0, '.chk 暴露 aria-pressed 开关状态');
T.app.goto(9);
const s9 = elems['main'].innerHTML;
ok(s9.includes('<a class="lk rec" role="button" tabindex="0"'), '推荐依据候选 chip 可键盘聚焦(无 href 的 .lk)');

/* ===== ⑦ 移动端 header 不溢出 ===== */
ok(/@media \(max-width:640px\)\{[\s\S]*?header\{padding:6px 14px; gap:6px 8px;\}[\s\S]*?header input\.pname\{flex:1 1 130px; min-width:0; max-width:none;\}[\s\S]*?\n\}/.test(htmlSrc), 'CSS: <=640px header 换行 + pname 可收缩');

/* ===== ⑨ 控制架构页 .layer: role=button + tabindex + aria-expanded 状态联动 ===== */
T.app.goto(6);
const layH = elems['main'].innerHTML;
const LAY_RE = /<div class="layer[^"]*" role="button" tabindex="0" aria-expanded="(true|false)" aria-controls="layerd-(L\d)" onclick="app\.archLayer\('([^']+)'\)"/g;
const lays = [...layH.matchAll(LAY_RE)];
ok(lays.length===5, '控制架构页: 5 个 .layer 全部带 role=button + tabindex=0 + aria-expanded(Enter/Space 走既有委托)');
ok(lays.every(m=>m[3]===m[2]), '.layer aria-controls 指向本层详情容器(layerd-<层号>)');
ok(lays.filter(m=>m[1]==='true').length===1 && lays.find(m=>m[1]==='true')[2]==='L2', '初始仅 L2 aria-expanded="true" 且唯一');
const stOf = (h,id)=> (h.match(new RegExp('aria-expanded="(true|false)" aria-controls="layerd-'+id+'"'))||[])[1];
T.app.archLayer('L0');
const layH2 = elems['main'].innerHTML;
ok(stOf(layH2,'L0')==='true' && stOf(layH2,'L2')==='false', 'archLayer(L0) 后: L0 展开 / L2 收起(aria-expanded 随点击联动)');
ok((layH2.match(/id="layerd-L0"/g)||[]).length===1, '展开层的详情容器带 id 供 aria-controls 引用');
T.app.archLayer('L0');
const ex3 = [...elems['main'].innerHTML.matchAll(/<div class="layer[^"]*" role="button" tabindex="0" aria-expanded="(true|false)"/g)];
ok(ex3.length===5 && ex3.every(m=>m[1]==='false'), '再点同层全部收起: aria-expanded 全 false');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
