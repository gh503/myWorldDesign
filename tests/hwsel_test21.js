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
src += '\nglobal.__t = {state, app, genSlots, runChecks, buildManifestDoc, buildReportMd, DBMAP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// DB peak 字段
ok(T.DBMAP['ec200m'].peak===2000 && T.DBMAP['air780e'].peak===2000, '4G 模组 peak 字段');

// 4G 项目：PSU 建议含峰值
T.state.req = {arch:'gateway', power:'dc', wireless:'4g', lowpower:false,
  funcs:['curr'], display:'none', motors:['relay'], storage:'none', rtc:false, camera:false, temp:'industrial', volume:'proto', cost:''};
T.state.slots = T.genSlots(T.state.req);
T.app.goto(4);
const html = elems['main'].innerHTML;
ok(html.includes('≥<b>2.4A</b>'), 'PSU 建议按峰值（原 bug: 0.1A）');
ok(html.includes('含峰值 2.0A × 1.2 裕量'), '峰值说明');
ok(html.includes('msg warn'), '峰值场景警示样式');

// 无峰值器件项目：维持原建议
T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false,
  funcs:['th'], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.slots = T.genSlots(T.state.req);
T.app.goto(4);
ok(elems['main'].innerHTML.includes('留一倍裕量'), '无峰值项目原建议');

// DC 链路 LDO 高压 guard：跳过 buck_in → danger
T.state.req = {arch:'gateway', power:'dc', wireless:'none', lowpower:false,
  funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
T.state.slots = T.genSlots(T.state.req);
T.state.slots.find(s=>s.key==='reg33').selected = 'ams1117';
T.state.slots.find(s=>s.key==='buck_in').skip = true;
let warns = T.runChecks();
ok(warns.some(w=>w.lv==='danger' && w.text.includes('AMS1117 超耐压')), 'DC 直供 LDO 拦截');
T.state.slots.find(s=>s.key==='buck_in').skip = false;
warns = T.runChecks();
ok(!warns.some(w=>w.text.includes('AMS1117 超耐压')), '有 Buck 前置则放行');

// 报告 PSU 行
T.state.req.wireless='4g'; T.state.slots = T.genSlots(T.state.req);
const rep = T.buildReportMd(T.buildManifestDoc());
ok(rep.includes('含峰值 2.0A × 1.2 裕量'), '报告 PSU 峰值感知');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
