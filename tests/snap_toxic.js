const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
// 敌意/老档: 快照带毒 metrics、外设字段为 null
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒档', req:{power:'usb'}, agent:{peripherals:[
  {id:'p1', name:'x', rules:null, states:null, params:null, procedures:null, constraints:null, interlocks:null, telemetry:null, hw:null, answers:null}]},
  snapshots:[{name:'毒快照', ts:0, metrics:{cost:1e999, avgMa:'abc', watts:NaN, lifeH:1e999, mcu:'<b>'}, slots:{}}],
  bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 毒快照 → 第5页渲染不崩
let crashed='';
try { T.app.goto(5); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '① 毒快照第5页不崩'+(crashed?' → '+crashed:''));

// ② 外设字段 null → 生成不崩
let genErr='';
try { const doc = T.buildManifestDoc(); ok(doc.peripherals[0].procedures.length===0, '② procedures:null→[]'); }
catch(e){ genErr = e.message.split('\n')[0]; ok(false, '② 生成崩溃 → '+genErr); }

// ③ 报告生成(1972行 metrics.toFixed 路径)
let repErr='';
try { T.state.agent.peripherals=[]; T.app.goto(5); } catch(e){ repErr = e.message.split('\n')[0]; }
ok(!repErr, '③ 第5页复渲染不崩');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
