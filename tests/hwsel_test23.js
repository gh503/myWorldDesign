const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
let alerts = [];
global.alert = m => alerts.push(String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, genSlots, findActTpls, buildManifestDoc, buildArtifacts, buildKernelPy, buildTestPy, buildLoopbackPy, buildMcpPy, zipStore, homeChecks};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

console.log('=== 缝合怪: 全传感器+全执行器+全辅助 ===');
T.state.req = {arch:'controller', power:'battery', wireless:'4g', lowpower:false,
  funcs:['th','press','imu','lux','temp','pir','weight','curr','gas','mic','audio'],
  display:'tft', motors:['dc','step','servo','relay','mos','rgb','buz'],
  storage:'tf', rtc:true, camera:false, temp:'industrial', volume:'proto', cost:''};
T.state.slots = null; T.state.agent.peripherals = [];
T.state.slots = T.genSlots(T.state.req);

const acts = T.findActTpls();
console.log('模板检测:', acts.length, '种 →', acts.map(a=>a.tp.id).join(','));
ok(acts.length===22, '22 种模板（10传感+7执行+充电+电池+显示/RTC/存储，音频与蜂鸣去重）, 实际='+acts.length);
const ids = acts.map(a=>a.tp.id);
ok(new Set(ids).size===ids.length, '模板 id 无冲突');
acts.forEach(a=>T.app.actTemplate(a.key));
T.app.mcuTemplate();

const doc = T.buildManifestDoc();
console.log('外设总数:', doc.peripherals.length);
ok(doc.peripherals.length===27, '27 外设（22模板+MCU5）, 实际='+doc.peripherals.length);
ok(new Set(doc.peripherals.map(p=>p.id)).size===doc.peripherals.length, '外设 id 全局唯一');

// 分级分布
const dist = {};
doc.peripherals.forEach(p=>{ dist[p.class]=(dist[p.class]||0)+1; });
console.log('分级: A='+dist.A+' B='+dist.B+' C='+dist.C);
ok(dist.C===2, 'C 类=充电管理+市电继电器');

// 全产物
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
fs.mkdirSync('/tmp/e2e_stress', {recursive:true});
Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/e2e_stress/'+arts[k].file, arts[k].text));
ok(Object.keys(arts).length===9, '9 产物(含README)');

// 内核结构抽查
const kernel = arts.kernel.text;
ok((kernel.match(/^class \w+\(/gm)||[]).length===27+1, '27 子类+只读基类(基类无括号), 实际='+((kernel.match(/^class \w+\(/gm)||[]).length));
// MCP 工具数
const mcp = arts.mcp.text;
const nTools = (mcp.match(/@_tool/g)||[]).length;
console.log('MCP 工具:', nTools);
ok(nTools>60, '60+ 工具, 实际='+nTools);
// 报告外设行数
const rep = arts.report.text;
ok(doc.peripherals.every(p=>rep.includes('`'+p.id+'`')), '报告覆盖全部 27 外设 id');

// 首页：25 外设下检查仍一致
const cs = T.homeChecks();
ok(cs[3].ok && cs[4].ok && cs[5].ok, '外设/三问/互锁检查全过');

// ZIP 大包
const files = Object.keys(arts).map(k=>({name:'固件包/'+arts[k].file, text:arts[k].text}));
const zip = T.zipStore(files);
ok(zip.length > 30000, 'ZIP 体积合理, 实际='+zip.length);
fs.writeFileSync('/tmp/e2e_stress/固件包.zip', Buffer.from(zip));

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
