// blocksAuto 端到端: 零状态 → 填需求 → 自动选块 → 产物
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click:{}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// 模拟用户需求: 电池供电+温湿度+电机
T.app.toggle('funcs','th');
T.state.req.power = 'battery';
T.state.req.motors = ['dc'];
T.app.blocksAuto();
ok(T.state.blocks.length>=3, '① 自动选块: '+T.state.blocks.length+' 块 ('+T.state.blocks.join(',')+')');
ok(T.state.blocks.some(b=>b.startsWith('b_pwr_li')), '① 含锂电块(电池需求)');
ok(T.state.agent.peripherals.length>0, '① 外设预设: '+T.state.agent.peripherals.map(p=>p.id).join(','));
// 直达产物
const doc = T.buildManifestDoc();
ok(doc.peripherals.length>=2, '② manifest 就绪: '+doc.peripherals.length+' 外设');
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '② 9产物');
// 零需求状态: 自动选块不崩
T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.blocks = [];
T.state.slots = null;
let crashed='';
try { T.app.blocksAuto(); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && T.state.blocks.length>=1, '③ 零需求自动选块不崩'+(crashed?' → '+crashed:'')+'(usb+sensor_node匹配): '+T.state.blocks.length+' 块');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
