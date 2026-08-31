// R88: 功能块库完整性审计 — 每块的字段契约与工具链兼容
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
const BLOCKS = window.BLOCKS;
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 每块逐一应用 → 槽位预填必须命中真实器件 id + 外设预设进 manifest
let problems = [];
for(const b of BLOCKS){
  // 重置
  T.state.blocks = []; T.state.slots = null; T.state.agent.peripherals = [];
  T.state.req = {arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''};
  T.app.blockApply(b.id);
  // 槽位预填检查
  Object.keys(b.slots||{}).forEach(k=>{
    const sl = T.state.slots.find(x=>x.key===k);
    if(!sl) problems.push(b.id+' 槽位['+k+']不存在');
    else if(sl.selected!==b.slots[k]) problems.push(b.id+' 槽位['+k+']预填失败: '+sl.selected+'≠'+b.slots[k]);
  });
  // 外设预设
  (b.peripherals||[]).forEach(pe=>{
    if(!T.state.agent.peripherals.some(x=>x.id===pe.id)) problems.push(b.id+' 外设['+pe.id+']未并入');
  });
  // manifest 可构建
  try { const doc = T.buildManifestDoc(); } catch(e){ problems.push(b.id+' manifest崩: '+e.message.split('\n')[0].slice(0,40)); }
}
ok(problems.length===0, '① 15块逐一应用零问题'+(problems.length?': '+problems.slice(0,4).join('|'):''));
// ② 外设预设的规则结构合法(生成层消费)
let ruleProblems = [];
BLOCKS.forEach(b=>(b.peripherals||[]).forEach(pe=>{
  (pe.rules||[]).forEach(r=>{
    if(!['state_guard','rate_limit','mutex','value_guard'].includes(r.type)) ruleProblems.push(pe.id+' 规则类型 '+r.type);
    if(typeof r.proc!=='string' || !pe.procedures.includes(r.proc)) ruleProblems.push(pe.id+' 悬空proc '+r.proc);
  });
  pe.params.forEach(pm=>{ if(pm.proc && !pe.procedures.includes(pm.proc)) ruleProblems.push(pe.id+' param悬空proc '+pm.proc); });
}));
ok(ruleProblems.length===0, '② 块内外设规则结构合法'+(ruleProblems.length?': '+ruleProblems.join('|'):''));
// ③ 全块叠加(极端: 全15块一起应用) → 产物链不崩
T.state.blocks = []; T.state.slots = null; T.state.agent.peripherals = [];
T.state.req = {arch:'portable', power:'battery', wireless:'4g', lowpower:true, funcs:['th','temp','imu','pir','press'], display:'oled', motors:['dc','step','relay'], storage:'flash', rtc:true, camera:false, temp:'indoor', volume:'proto', cost:''};
BLOCKS.forEach(b=>T.app.blockApply(b.id));
let crashed='';
try {
  const doc = T.buildManifestDoc();
  const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
  ok(true, '③ 全15块叠加: manifest '+doc.peripherals.length+' 外设, 9产物 OK');
} catch(e){ ok(false, '③ 全块叠加崩→ '+e.message.split('\n')[0]); }
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
