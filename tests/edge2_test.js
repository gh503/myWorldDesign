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
src += '\nglobal.__t = {get state(){return state;}, app, findP, buildManifestDoc, buildKernelPy, DB, bomRows};';
eval(src);
const T = global.__t;

// ① 参数 min>max 倒置
T.app.pExample();
T.app.pParamField('pwm_ch1', 1, 'min', '100');
T.app.pParamField('pwm_ch1', 1, 'max', '10');
const pm = T.findP('pwm_ch1').params[1];
if(pm.min>pm.max){ console.log('✗ FAIL: 编辑器未交换'); process.exit(1); } console.log('① 编辑器自动交换 ✓');
// ①b 敌意导入倒置参数 → Manifest 规范化
T.findP('pwm_ch1').params[1].min = 100; T.findP('pwm_ch1').params[1].max = 10;  // 绕过编辑器直接污染
const doc = T.buildManifestDoc();
const dpm = doc.peripherals.find(p=>p.id==='pwm_ch1').params[1];
if(dpm.min>dpm.max){ console.log('✗ FAIL: Manifest 未规范化'); process.exit(1); } console.log('①b Manifest 规范化 ✓');

// ② 参数 NaN
T.app.pParamField('pwm_ch1', 0, 'max', 'abc');
const pm0 = T.findP('pwm_ch1').params[0];
console.log('② 参数 max=abc:', isNaN(Number(pm0.max)) ? '⚠ NaN 入库: '+JSON.stringify(pm0.max) : '✓ 矫正为 '+pm0.max);

// ③ 规则 rate_limit NaN
T.app.pRuleAdd('pwm_ch1');
const rules = T.findP('pwm_ch1').rules;
const ri = rules.length-1;
T.app.pRuleField('pwm_ch1', ri, 'type', 'rate_limit');
T.app.pRuleField('pwm_ch1', ri, 'min_ms', 'abc');
console.log('③ 规则 min_ms=abc:', isNaN(Number(rules[ri].min_ms)) ? '⚠ NaN 入库: '+JSON.stringify(rules[ri].min_ms) : '✓ 矫正为 '+rules[ri].min_ms);

// ④ DB 价格 NaN（看 bomRows 输出）
const bom = T.bomRows ? T.bomRows() : null;
console.log('④ bomRows 可用:', !!bom);
