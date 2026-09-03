const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
const TOASTS = [];   // toast 捕获: showToast 产出的 .toast 节点经 document.body.appendChild 出场
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(el){ TOASTS.push(el); }}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {};
global.FileReader = class { readAsText(f){ this.result=f.text; this.onload(); } };
let alerts = [];
global.alert = m => alerts.push(String(m).split('\n')[0]);

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
let confirms = 0;
global.confirm = () => { confirms++; return true; }; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {app, isFresh, buildManifestDoc, genSlots, getState:()=>state};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }
const fakeInput = json => ({files:[{text:json}], value:'x'});
const toastStr = () => TOASTS.map(t=>String(t.textContent||'')).join(' || ');

// 旧版项目文件（无 agent/snapshots/power/bomCustom，外设无 rules）→ 迁移
const oldProj = {name:'旧项目', req:{arch:'controller', power:'usb', wireless:'none', funcs:[], motors:[], display:'none', storage:'none', rtc:false, camera:false, temp:'indoor', cost:''},
  slots:[{key:'mcu', selected:'esp32s3', skip:false, qty:1}],
  agent:{peripherals:[{id:'led1', name:'灯', answers:{reversible:'yes', timescale:'s', observable:'full'}}]}};
alerts = []; TOASTS.length = 0;
T.app.importJSON(fakeInput(JSON.stringify(oldProj)));
ok(TOASTS.length===1 && toastStr().includes('已导入'), '导入成功提示(toast, 非阻塞)');
ok(confirms===0, '空工程(isFresh)直接导入, 不弹覆盖确认');
ok(T.getState().name==='旧项目', '名称恢复');
ok(Array.isArray(T.getState().snapshots), 'snapshots 补全');
ok(T.getState().power && T.getState().power.batteryMah===2000, 'power 补全');
ok(Array.isArray(T.getState().bomCustom), 'bomCustom 补全');
ok(Array.isArray(T.getState().agent.peripherals[0].rules), '外设 rules 补全');
ok(Array.isArray(T.getState().agent.peripherals[0].interlocks), '外设 interlocks 补全');
const doc = T.buildManifestDoc(); // 迁移后的项目能走完生成链
ok(doc.peripherals.length===1 && doc.peripherals[0].class==='A', '导入项目可生成 Manifest');

// 非法文件
alerts = [];
T.app.importJSON(fakeInput('{"foo":1}'));
ok(alerts[0].includes('文件格式不正确'), '缺 req 字段拒绝');
T.app.importJSON(fakeInput('{broken'));
ok(alerts[alerts.length-1].includes('解析失败'), '坏 JSON 拒绝');

// 欢迎卡：导入后非全新（name 非默认）→ 无欢迎卡
T.app.goto(0);
ok(!elems['main'].innerHTML.includes('👋'), '非全新项目无欢迎卡');
ok(elems['main'].innerHTML.includes('下载 9 个产物') || elems['main'].innerHTML.includes('待「控制架构」'), '产物计数文案');

// 全新状态 → 欢迎卡 → 关闭
T.getState().name='未命名产品'; T.getState().agent.peripherals=[]; T.getState().snapshots=[];
ok(T.isFresh(), 'isFresh 判定');
T.app.goto(0);
ok(elems['main'].innerHTML.includes('👋 四步做出'), '欢迎卡显示');
ok(elems['main'].innerHTML.includes('一键载入演示项目'), '演示入口');
T.app.dismissWelcome();
ok(T.getState().hideWelcome===true && !T.isFresh(), '关闭后不再显示');
T.app.goto(0);
ok(!elems['main'].innerHTML.includes('👋'), '欢迎卡已隐藏');

// 类型敌意导入：req.motors 字符串/funcs 字符串/peripherals 字符串/wireless 数字
const hostile = JSON.stringify({name:'x', req:{power:'usb', motors:'dc', funcs:'th', wireless:123, lowpower:'yes'}, agent:{peripherals:'nope'}});
global.FileReader = class { readAsText(f){ this.result = hostile; this.onload(); } };
T.app.importJSON({files:[{}]});
const st2 = T.getState();
ok(Array.isArray(st2.req.motors) && Array.isArray(st2.req.funcs), '敌意数组字段矫正');
ok(Array.isArray(st2.agent.peripherals), '敌意 peripherals 矫正');
let crashed = false;
try { st2.slots = T.genSlots(st2.req); T.app.goto(4); } catch(e) { crashed = true; console.log('  崩溃:', e.message.split('\n')[0]); }
ok(!crashed, '敌意导入后选型/功耗页不崩');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
