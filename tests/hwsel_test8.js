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
fs.mkdirSync('/tmp/e2e_mtx', {recursive:true});

for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, buildManifestDoc, buildKernelPy, buildMcpPy, buildTestPy, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// 内联电机外设：互斥 + 参数条件
T.state.agent.peripherals = [{id:'motor1', name:'直线电机', override:'', answers:{reversible:'partial', timescale:'ms', observable:'full'},
  states:['idle','fwd','rev','fault'],
  params:[{name:'speed_pct', type:'f32', min:0, max:100, unit:'%'}],
  procedures:['forward','reverse','stop','set_speed'],
  rules:[
    {type:'mutex', proc:'forward', blocked_by:['reverse'], reset_state:'idle'},
    {type:'mutex', proc:'reverse', blocked_by:['forward'], reset_state:'idle'},
    {type:'value_guard', proc:'set_speed', param:'speed_pct', op:'>', limit:90, requires_state:'idle'}
  ],
  constraints:[], interlocks:['过流比较器 → 硬件关断（L0）'], telemetry:['current_ma'], hw:['pwm = GPIO8','dir = GPIO9']}];

const doc = T.buildManifestDoc();
ok(doc.peripherals[0].rules.length===3, '规则进入 manifest');

// 固件生成
const kernel = T.buildKernelPy(doc);
ok(kernel.includes('ERR_MUTEX="MUTEX"'), 'MUTEX 常量');
ok(kernel.includes('self.last_exec = None'), 'last_exec 追踪字段');
ok(kernel.includes('p.last_exec = proc'), 'handle 记录 last_exec');
ok(kernel.includes('if proc == "forward" and self.state != "idle" and self.last_exec in ("reverse",):'), '互斥 guard 生成');
ok(kernel.includes('return ERR_MUTEX'), '互斥拒绝');
ok(kernel.includes('if proc == "set_speed" and _v is not None and _v > 90 and self.state != "idle":'), '参数条件 guard 生成');
fs.writeFileSync('/tmp/e2e_mtx/safety_kernel.py', kernel);

// 注入测试生成
const test = T.buildTestPy(doc);
ok(test.includes('motor1.forward 与 reverse 互斥 → MUTEX'), '互斥注入用例');
ok(test.includes('motor1.set_speed speed_pct>90 @状态 fwd → STATE'), '参数条件注入用例');
fs.writeFileSync('/tmp/e2e_mtx/test_injection.py', test);
fs.writeFileSync('/tmp/e2e_mtx/mcp_server.py', T.buildMcpPy(doc, {port:'/dev/x', baud:115200}));

// UI 编辑器
T.app.goto(7);
const html = elems['main'].innerHTML;
ok(html.includes('互斥: 与冲突过程不能接力执行'), '互斥类型选项');
ok(html.includes('参数条件: 越阈值需指定状态'), '参数条件类型选项');
ok(html.includes('冲突过程'), '互斥编辑器');
ok(html.includes('需要状态'), '参数条件编辑器');

// UI 操作
T.app.pRuleBlocked('motor1', 0, encodeURIComponent('set_speed'));
ok(T.findP('motor1').rules[0].blocked_by.includes('set_speed'), '加冲突过程');
T.app.pRuleBlocked('motor1', 0, encodeURIComponent('set_speed'));
ok(!T.findP('motor1').rules[0].blocked_by.includes('set_speed'), '取消冲突过程');
T.app.pRuleAdd('motor1');
const rls = T.findP('motor1').rules;
T.app.pRuleField('motor1', rls.length-1, 'type', 'value_guard');
const nrl = T.findP('motor1').rules[rls.length-1];
ok(nrl.type==='value_guard' && nrl.param==='speed_pct' && nrl.op==='>' && nrl.limit===90 && nrl.requires_state==='idle', '切类型自动补默认值');
T.app.pRuleField('motor1', rls.length-1, 'limit', '85');
ok(T.findP('motor1').rules[rls.length-1].limit===85, 'limit 数值化');
T.app.pRuleDel('motor1', rls.length-1);

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
