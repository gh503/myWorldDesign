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
fs.mkdirSync('/tmp/e2e_act', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, genSlots, findActTpls, sensorTpl, pCls, homeChecks, buildManifestDoc, buildKernelPy, buildTestPy, buildMcpPy, buildLoopbackPy, DBMAP, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 需求含电机/舵机/继电器/温湿度 → 重新生成槽位
T.state.req.motors = ['dc','servo','relay'];
T.state.req.funcs = ['th'];
T.state.slots = T.genSlots(T.state.req);
const acts = T.findActTpls();
ok(acts.length===4, '检测 4 个可预填外设, 实际='+acts.length);
ok(acts.map(a=>a.key).sort().join(',')==='m_dc,m_relay,m_servo,s_th', '槽位识别正确');

// 电机预填：B 类 + 互斥规则 + 互锁含器件名
T.app.actTemplate('m_dc');
const motor = T.findP('motor1');
ok(motor && T.pCls(motor)==='B', '电机预填为 B 类');
ok(motor.rules.filter(r=>r.type==='mutex').length===2, '电机互斥规则×2');
const dcComp = T.DBMAP[T.state.slots.find(s=>s.key==='m_dc').selected];
ok(motor.interlocks[0].includes(dcComp.name.split(' ')[0]) && motor.interlocks[0].includes('L0'), '互锁措辞含器件与 L0');

// 继电器预填：C 类只读红线
T.app.actTemplate('m_relay');
const relay = T.findP('relay_mains');
ok(relay && T.pCls(relay)==='C', '继电器为 C 类');
ok(relay.procedures.join(',')==='get_status', '继电器只暴露 get_status');
ok(relay.interlocks.length>0, '继电器有 L0 互锁（首页红线检查通过）');

// 传感器预填：A 类
T.app.actTemplate('s_th');
const sen = T.state.agent.peripherals.find(p=>/^sensor_/.test(p.id));
ok(sen && T.pCls(sen)==='A', '传感器为 A 类');
ok(sen.rules[0].type==='rate_limit', '传感器速率规则');

// 横幅：已添加的消失，剩余仍在
T.app.goto(7);
let html = elems['main'].innerHTML;
ok(!html.includes('可预填外设 <b>直流电机1'), '电机横幅已隐藏');
ok(html.includes('舵机1'), '舵机横幅仍在');
ok(html.includes('（红线外设：预填后 AI 只读')===false, '继电器横幅已隐藏');

// 幂等与无效 key
T.app.actTemplate('m_dc');
ok(alerts[alerts.length-1].includes('已存在'), '重复预填幂等');
T.app.actTemplate('m_nope');
ok(alerts[alerts.length-1].includes('未找到'), '无效槽位提示');

// 生成产物 + 端到端
const doc = T.buildManifestDoc();
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('class Motor1(Peripheral)'), '电机类生成');
ok(kernel.includes('class RelayMains(ReadOnlyPeripheral)'), '继电器只读类生成');
ok(kernel.includes('ERR_MUTEX'), '互斥逻辑在固件中');
fs.writeFileSync('/tmp/e2e_act/safety_kernel.py', kernel);
fs.writeFileSync('/tmp/e2e_act/test_injection.py', T.buildTestPy(doc));
fs.writeFileSync('/tmp/e2e_act/mcp_server.py', T.buildMcpPy(doc, {port:'/dev/x', baud:115200}));
fs.writeFileSync('/tmp/e2e_act/loopback_demo.py', T.buildLoopbackPy(doc));

// 首页红线检查
const cs = T.homeChecks();
ok(cs[4].ok, '首页 C 类互锁检查通过');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
