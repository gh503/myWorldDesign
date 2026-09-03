const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
let alerts = [];
global.alert = m => alerts.push(String(m).split('\n')[0]);

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, MCU_TPL, findMcuTpl, pCls, buildManifestDoc, buildKernelPy, buildTestPy, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 模板库结构
ok(Object.keys(T.MCU_TPL).length===5, '5 个模板（4 专用+通用）');
ok(T.MCU_TPL.esp32s3.peripherals.length===5 && T.MCU_TPL.generic.peripherals.length===3, '模板外设数');

// 默认项目主控 esp32s3 → 专用模板
let mt = T.findMcuTpl();
ok(mt && mt.matched && mt.tpl.chip==='ESP32-S3', 'esp32s3 匹配专用模板');

// 模板外设三问分类符合设计
const clsOf = id => T.pCls(T.MCU_TPL.esp32s3.peripherals.find(p=>p.id===id));
ok(clsOf('led_status')==='A' && clsOf('adc_batt')==='A' && clsOf('uart_debug')==='A', '模板 A 类正确');
ok(clsOf('pwm_ch1')==='B' && clsOf('i2c_bus1')==='B', '模板 B 类正确');

// 一键预填
T.app.mcuTemplate();
ok(T.state.agent.peripherals.length===5, '预填 5 个外设');
ok(alerts[0].includes('已按 ESP32-S3 模板添加 5 个外设'), '添加提示');
// 幂等：重复调用不重复添加
T.app.mcuTemplate();
ok(T.state.agent.peripherals.length===5, '重复调用幂等');
ok(alerts[1].includes('已全部存在'), '幂等提示');

// hw 流入 manifest 与固件注释
const doc = T.buildManifestDoc();
const pwm = doc.peripherals.find(p=>p.id==='pwm_ch1');
ok(Array.isArray(pwm.hw) && pwm.hw[0].includes('GPIO8'), 'manifest 含引脚映射');
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('#   硬件映射: pwm = GPIO8 / LEDC_CHANNEL_0'), '固件注释含引脚');
ok(kernel.includes('#   硬件映射: sda = GPIO11'), 'I2C 引脚注释');
fs.writeFileSync('/tmp/e2e_tpl_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_tpl_test.py', T.buildTestPy(doc));

// 页面横幅与 hw 编辑区
T.app.goto(7);
ok(elems['main'].innerHTML.includes('预填典型外设'), '模板横幅');
ok(elems['main'].innerHTML.includes('硬件映射 hw'), 'hw 编辑区');
ok(elems['main'].innerHTML.includes('LEDC_CHANNEL_0'), 'hw 内容显示');

// 切换主控 → 通用模板兜底
const mcuSlot = T.state.slots.find(s=>s.key==='mcu');
mcuSlot.selected = 'rk3566';
mt = T.findMcuTpl();
ok(mt && !mt.matched && mt.tpl.chip==='通用主控', '无专用模板 → 通用兜底');
mcuSlot.selected = '__nope__';
ok(T.findMcuTpl()===null, '无效主控 → null');
mcuSlot.selected = 'stm32f103';
ok(T.findMcuTpl().tpl.peripherals.find(p=>p.id==='pwm_ch1').hw[0].includes('PA8'), 'STM32 模板引脚');
mcuSlot.selected = 'esp32s3';

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
