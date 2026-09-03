// UX 修复回归: A 总览假完成(homeChecks 真实状态判定) / B 结构性需求变更一次性提示 /
// C 代码生成页外设为 0 不可交付提示 / D ZIP 主按钮+逐文件降级 / E 工程需求区目标成本输入 /
// F 导航当前项 scrollIntoView / G 移动端触控高度 CSS /
// H 槽位重建保留选型与 picked 真实确认语义 + cost 输入钳制 + notice 持久化消费
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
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
src += '\nglobal.__t = {get state(){return state;}, app, homeChecks, genSlots};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗ FAIL:',n);} };

/* ── A: 总览假完成修复 ── */
// A1 零表达 + 默认预填槽位 → 需求/选型两项都不亮（空数组不能用 || 当真值）
T.state.name = '未命名产品'; T.state.hideWelcome = false;
T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none',
  motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', size:'', env:'', net:[], users:[], senses:[], cost:'', proOpen:false};
T.state.slots = T.genSlots(T.state.req);   // genSlots 全部默认预填(selected 均非空)
let cs = T.homeChecks();
ok(!cs[0].ok, 'A1 零表达状态「需求已填写」不亮');
ok(!cs[1].ok, 'A1 仅 genSlots 默认预填不算「器件选型完成」');
ok(cs[1].bad.includes('默认预填'), 'A1 bad 文案指出默认预填待确认');
// A2 用户表达功能/执行器 → 亮, good 文案映射 FUNC_TEXT/MOTOR_TEXT
T.state.req.funcs = ['th','gas']; T.state.req.motors = ['dc'];
cs = T.homeChecks();
ok(cs[0].ok, 'A2 有功能/执行器表达 → 需求已填写');
ok(cs[0].good.includes('温湿度') && cs[0].good.includes('气体') && cs[0].good.includes('直流电机'),
  'A2 good 文案映射内部 key: '+cs[0].good);
// A3 产品向导有效意图也算已填写
T.state.req.funcs = []; T.state.req.motors = []; T.state.product.dtype = 'handheld';
cs = T.homeChecks();
ok(cs[0].ok, 'A3 向导 dtype 已答 → 需求已填写');
T.state.product.dtype = '';
// A4 picked 语义: 用户确认任一槽位 → 选型完成; 槽位重建保留标记(不丢数据)
T.state.slots.forEach(s=>{ s.picked = false; });
cs = T.homeChecks();
ok(!cs[1].ok, 'A4 清除确认标记 → 选型拦截');
T.state.slots.find(s=>s.key==='mcu').picked = true;
cs = T.homeChecks();
ok(cs[1].ok, 'A4 用户确认过选型(第4步) → 完成');
T.state.slots = T.genSlots(T.state.req);   // 需求变更重建槽位
cs = T.homeChecks();
ok(cs[1].ok && T.state.slots.find(s=>s.key==='mcu').picked===true, 'A4 槽位重建保留 picked 标记');

/* ── B: 结构性需求变更一次性提示 ── */
T.app.goto(1);   // 需求页
T.app.req('power','battery');
let h1 = elems['main'].innerHTML;
ok(h1.indexOf('<div class="msg warn"')===0, 'B1 提示位于 renderStep1 顶部');
ok(h1.includes('需求已变更') && h1.includes('器件选型'), 'B1 文案说明变更并提醒去选型复核');
ok(T.state.ui && T.state.ui.notice==='', 'B1 提示已一次消费');
T.app.goto(1);
ok(!elems['main'].innerHTML.includes('需求已变更'), 'B2 再次渲染不再显示(一次性)');
T.app.req('cost','99');
ok(!elems['main'].innerHTML.includes('需求已变更'), 'B3 cost 非结构字段不触发');
ok(String(T.state.req.cost)==='99', 'B3 cost 已写入 req');
T.app.toggle('motors','dc');
ok(elems['main'].innerHTML.includes('需求已变更'), 'B3 toggle 执行器触发');
ok(T.state.req.motors.includes('dc'), 'B3 toggle 数据未丢');
T.app.reqBool('rtc');
ok(elems['main'].innerHTML.includes('需求已变更'), 'B3 reqBool rtc 触发');
T.state.req.rtc = false;

/* ── C/D: 代码生成页 ── */
T.state.agent.peripherals = [];   // 外设为 0
T.state.product.proOpen = true;
T.app.goto(8);
let cg = elems['main'].innerHTML;
ok(cg.includes('msg danger') && cg.includes('不具备可交付性'), 'C1 外设为 0 显示 danger 提示');
ok(/<button class="btn primary" onclick="app\.cgZip\(\)" disabled>/.test(cg), 'C2 zip 按钮 disabled');
ok(/onclick="app\.cgDownloadAll\(\)" disabled>/.test(cg), 'C3 下载全部 disabled');
ok(cg.includes('app.goto(7)'), 'C4 提供跳转 Manifest 按钮');
ok(cg.includes('id="cgView"') && /<button class="btn" onclick="app\.cgDownload\(\)">/.test(cg), 'C5 代码与单文件下载仍可用(不阻止看代码)');
const zipPos = cg.indexOf('app.cgZip()'), allPos = cg.indexOf('app.cgDownloadAll()');
ok(zipPos>=0 && zipPos<allPos, 'D1 zip 排在下载全部之前');
ok(/<button class="btn primary" onclick="app\.cgZip\(\)" disabled>/.test(cg), 'D2 zip 为 primary(禁用态)');
T.app.pExample();   // 有外设后恢复
T.app.goto(8);
cg = elems['main'].innerHTML;
ok(!cg.includes('msg danger') && !cg.includes('不具备可交付性'), 'C6 有外设后无 danger 提示');
ok(/<button class="btn primary" onclick="app\.cgZip\(\)">/.test(cg), 'C6 zip 恢复可用且为 primary');
ok(/<button class="btn" onclick="app\.cgDownloadAll\(\)">/.test(cg), 'C6 下载全部恢复且为次要(非 primary)');
ok(cg.includes('9 个文件'), 'C6 下载全部计数存在');
ok(cg.includes('📋 复制'), 'C7 复制按钮保留(调整顺序无附带损伤)');

/* ── E: 工程需求区目标成本输入 ── */
T.state.product.proOpen = true;
T.app.goto(1);
h1 = elems['main'].innerHTML;
ok(h1.includes('① 产品定位与供电') && h1.includes('目标成本'), 'E1 展开的工程区①卡含目标成本输入');
/* B 批输入重构: 数值/文本编辑类 onchange → oninput+live(200ms 防抖落盘, 不整页重建)。断言同步到新契约 */
ok(/oninput="app\.req\('cost',this\.value,1\)"/.test(h1), 'E2 输入走 app.req(\'cost\', this.value, 1) [oninput live]');
T.state.product.proOpen = false;
T.app.goto(1);
ok(!elems['main'].innerHTML.includes('目标成本'), 'E3 折叠态不渲染(跟随工程区折叠逻辑)');

/* ── F: 导航当前项 scrollIntoView ── */
let navQ = null, svOpts = null;
elems['nav'] = { innerHTML:'', querySelector(sel){ navQ = sel;
  return { scrollIntoView(o){ svOpts = o; } }; } };
T.app.goto(3);
ok(navQ==='.step.active', 'F1 goto/renderNav 后查询当前导航项');
ok(svOpts && svOpts.inline==='center' && svOpts.block==='nearest',
  'F2 scrollIntoView({inline:center, block:nearest}) 实际参数: '+JSON.stringify(svOpts));
elems['nav'] = { innerHTML:'', querySelector(){ return {}; } };   // 无 scrollIntoView 的环境
let crashed = '';
try { T.app.goto(0); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, 'F3 元素无 scrollIntoView 时不崩');
elems['nav'] = fakeEl();

/* ── G: 移动端触控高度(静态 CSS 检查) ── */
const html = fs.readFileSync('硬件选型与BOM工具.html','utf-8');
const m960 = html.split('@media (max-width:960px)')[1].split('@media (max-width:640px)')[0];
ok(/\.btn\{[^}]*min-height:40px/.test(m960), 'G1 移动端 .btn min-height:40px');
ok(/\.chk\{[^}]*min-height:40px/.test(m960), 'G2 移动端 .chk min-height:40px');
const baseBtn = html.match(/\.btn\{[^}]*\}/);
ok(baseBtn && !baseBtn[0].includes('min-height'), 'G3 桌面基础 .btn 不含 min-height(密度不变)');

/* ── H: 槽位重建保留选型 / picked 真实确认语义 / cost 钳制 / notice 持久化 ── */
// H0 干净底座: 传感器节点 + 默认槽位
T.state.name = 'H项目';
T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:['th'], display:'none',
  motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', size:'', env:'', net:[], users:[], senses:[], cost:'', proOpen:false};
T.state.blocks = []; T.state.agent.peripherals = []; T.state.snapshots = [];
T.state.slots = T.genSlots(T.state.req);
// H1 改 cost 后保留选型: cost 不重建槽位(不置 null), 选型与确认标记原样保留
T.app.pick('mcu','esp32c3');   // 第 4 步真实确认 → picked=true
const mcuRef = T.state.slots.find(s=>s.key==='mcu');
ok(mcuRef.selected==='esp32c3' && mcuRef.picked===true, 'H0 用户确认选型(picked=true)');
T.app.req('cost','99');
ok(Array.isArray(T.state.slots) && T.state.slots.find(s=>s.key==='mcu')===mcuRef,
  'H1 改 cost 不重建槽位(对象引用不变, 不置 null 丢数据)');
ok(mcuRef.selected==='esp32c3' && mcuRef.picked===true, 'H1 改 cost 后选型与确认标记保留');
ok(T.state.req.cost===99, 'H1 cost 写入为非负数: '+JSON.stringify(T.state.req.cost));
// H2 结构需求变化: 槽位集合重建, 但仍合法的选型保留(picked/selected/qty)
T.state.slots.find(s=>s.key==='mcu').qty = 2;
T.app.req('power','battery');   // 结构字段: 槽位集合变化(新增充电/保护/电芯)
const mcu2 = T.state.slots.find(s=>s.key==='mcu');
ok(T.state.slots.some(s=>s.key==='batt'), 'H2 结构变化后生成了新槽位(电芯)');
ok(mcu2.selected==='esp32c3' && mcu2.picked===true && mcu2.qty===2, 'H2 结构需求变化保留仍合法选型+确认标记+数量');
T.app.toggle('funcs','th');   // toggle 同走重建路径
const mcuT = T.state.slots.find(s=>s.key==='mcu');
ok(mcuT.selected==='esp32c3' && mcuT.picked===true, 'H2 toggle 结构变化同样保留仍合法选型');
T.app.toggle('funcs','th');   // 加回 th
// H3 selected 失效 → 回退首选且清 picked
T.app.req('wireless','4g');   // 4G 候选不含 esp32c3 → 自动换默认
const mcu3 = T.state.slots.find(s=>s.key==='mcu');
ok(mcu3.selected!=='esp32c3' && mcu3.candidates.includes(mcu3.selected), 'H3 selected 失效→回退新候选首选');
ok(mcu3.picked===false, 'H3 selected 失效→picked 同步清 false(自动换默认不冒充确认)');
// H3b 器件删除路径(sanitizeSlots): 删除已确认器件 → 重置首选并清 picked
T.app.pick('s_th','sht40');
ok(T.state.slots.find(s=>s.key==='s_th').picked===true, 'H3b 前置: 直接选器件写 picked');
T.app.delItem('sht40');   // confirm 已 fake 为 true → afterDBChange → sanitizeSlots
const th2 = T.state.slots.find(s=>s.key==='s_th');
ok(th2.selected==='bme280' && th2.picked===false, 'H3b 器件删除致 selected 重置→picked 同步清 false');
// H4 DB 页点击候选/快照载入 = 真实确认 → picked=true; 跳过不冒充确认
T.app.pickFromDB('mcu','stm32f103');
ok(T.state.slots.find(s=>s.key==='mcu').picked===true, 'H4 pickFromDB 写 picked=true');
T.app.snapSave();
T.app.pick('mcu','esp32s3');   // 换主控(4G 候选含 esp32s3)
T.app.snapLoad(0);             // 载回快照 → 恢复 stm32f103
const mcu4 = T.state.slots.find(s=>s.key==='mcu');
ok(mcu4.selected==='stm32f103' && mcu4.picked===true, 'H4 snapLoad 恢复选型并写 picked=true');
const dbg4 = T.state.slots.find(s=>s.key==='dbg');
dbg4.picked = false;   // 先清掉快照载入写入的确认标记, 单独验证 toggleSkip 是否冒充确认
T.app.toggleSkip('dbg');   // 跳过
ok(dbg4.skip===true && dbg4.picked===false, 'H4 跳过不写 picked(不冒充选型确认)');
T.app.toggleSkip('dbg'); T.state.snapshots = [];   // 启用恢复 + 清理
// H5 notice 消费即持久化: 刷新(重新 loadState)后不复活
T.app.req('temp','outdoor');   // 结构字段 → uiNotice → renderStep1 消费
ok(T.state.ui.notice==='', 'H5 renderStep1 消费后 notice 即时清空');
const persisted = JSON.parse(global.localStorage.getItem('hwsel-v1'));
ok(persisted.ui && persisted.ui.notice==='', 'H5 消费结果已写入 localStorage(刷新不复活)');
T.app.goto(1);
ok(!elems['main'].innerHTML.includes('需求已变更'), 'H5 消费后再次渲染不再显示');
// H6 cost 输入钳制: 空=空, 非负有限数保留, 负数/非法归空; blocksAuto 只有 cost>0 才走低成本核心
T.app.req('cost','0');
ok(T.state.req.cost===0, 'H6 cost=0 保留(非负有限数)');
T.app.req('cost','-5');
ok(T.state.req.cost==='', 'H6 负数归空');
T.app.req('cost','abc');
ok(T.state.req.cost==='', 'H6 非法串归空');
T.app.req('cost','');
ok(T.state.req.cost==='', 'H6 空串保持空');
const autoReq = (cost)=>{ T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false,
  funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:cost};
  T.state.blocks = []; T.app.blocksAuto(); return T.state.blocks; };
let bl = autoReq('0');
ok(!bl.includes('b_core_c3') && bl.includes('b_core_s3'), 'H6 cost=0 不算低成本诉求(不走 C3)');
bl = autoReq('-5');
ok(!bl.includes('b_core_c3') && bl.includes('b_core_s3'), 'H6 负 cost 不算低成本诉求(不走 C3)');
bl = autoReq(20);
ok(bl.includes('b_core_c3'), 'H6 0<cost≤30 才走低成本核心(C3)');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
