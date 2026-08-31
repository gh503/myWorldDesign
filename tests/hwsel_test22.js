const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, genSlots, mcuCands, findActTpls, findP, pCls, isLinuxMcu, buildManifestDoc, buildKernelPy, buildTestPy, buildLoopbackPy, buildMcpPy};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 面板小屏 → MCU 优先，Linux 保留可选
const req = (over)=>Object.assign({arch:'panel', power:'usb', wireless:'wifi_bt', lowpower:false, funcs:[], display:'tft', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''}, over);
let cs = T.mcuCands(req({}));
ok(cs[0]==='esp32s3', '小屏面板 MCU 优先（原 bug: rk3566）');
ok(cs.includes('rk3566'), 'Linux SoC 保留可选');
cs = T.mcuCands(req({display:'rgb'}));
ok(cs[0]==='rk3566', 'RGB 触摸屏仍强制 Linux');
cs = T.mcuCands(req({camera:true}));
ok(cs[0]==='rk3566', '摄像头仍强制 Linux');
cs = T.mcuCands(req({arch:'robot'}));
ok(cs[0]==='rk3566', '机器人仍强制 Linux');

// 交互外设模板
T.state.req = req({funcs:['th','audio'], motors:['buz'], storage:'tf', rtc:true});
T.state.slots = T.genSlots(T.state.req);
T.state.agent.peripherals = [];
const acts = T.findActTpls();
const keys = acts.map(a=>a.key).sort().join(',');
ok(keys==='a_out,disp,rtc,s_th,stor', '5 模板检测（m_buz 与 a_out 同器件去重）, 实际='+keys);
T.app.actTemplate('disp');
ok(T.pCls(T.findP('display1'))==='A', '显示屏 A 类');
ok(T.findP('display1').params[0].proc==='set_backlight', '背光参数绑定');
T.app.actTemplate('stor');
ok(T.pCls(T.findP('data_logger'))==='B', '数据记录 B 类（磨损）');
T.app.actTemplate('rtc');
ok(T.pCls(T.findP('rtc1'))==='A', 'RTC A 类');

// E-Ink 条件约束
T.state.slots.find(s=>s.key==='disp').selected='eink21';
T.state.agent.peripherals=[];
T.app.actTemplate('disp');
ok(T.findP('display1').constraints.some(c=>c.includes('全刷次数受限')), 'E-Ink 寿命约束');

// Linux 主控提示
ok(!T.isLinuxMcu(), 'esp32s3 非 Linux');
T.state.slots.find(s=>s.key==='mcu').selected='rk3566';
ok(T.isLinuxMcu(), 'rk3566 判 Linux');
T.app.goto(8);
ok(elems['main'].innerHTML.includes('检测到 <b>Linux 主控</b>'), '代码页 Linux 提示');
ok(elems['main'].innerHTML.includes('CPython，systemd'), '部署方式切换');

// 生成链路
const doc = T.buildManifestDoc();
fs.mkdirSync('/tmp/e2e_dog4', {recursive:true});
fs.writeFileSync('/tmp/e2e_dog4/safety_kernel.py', T.buildKernelPy(doc));
fs.writeFileSync('/tmp/e2e_dog4/test_injection.py', T.buildTestPy(doc));
fs.writeFileSync('/tmp/e2e_dog4/loopback_demo.py', T.buildLoopbackPy(doc));
fs.writeFileSync('/tmp/e2e_dog4/mcp_server.py', T.buildMcpPy(doc, {port:'/dev/x', baud:115200}));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
