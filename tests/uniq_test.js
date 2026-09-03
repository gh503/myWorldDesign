const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
const alerts = [];
global.alert = m => alerts.push(String(m));

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, findP, buildManifestDoc, buildMcpPy, migrateState};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 敌意导入: 两个同 id 外设 → migrate 去重
const hostile = {name:'dup', req:{power:'usb'}, agent:{peripherals:[
  {id:'dup1', name:'第一个', rules:[], states:[], params:[], procedures:[], constraints:[], interlocks:[], telemetry:[], hw:[]},
  {id:'dup1', name:'第二个', rules:[], states:[], params:[], procedures:[], constraints:[], interlocks:[], telemetry:[], hw:[]}
]}};
T.migrateState(hostile);
ok(hostile.agent.peripherals.length===1 && hostile.agent.peripherals[0].name==='第一个', '① 重复外设id去重(保首个)');

// ② 敌意状态: 重复参数名+重复过程 → Manifest 去重
T.state.agent.peripherals = [{id:'x1', name:'重复参数', class:'A', answers:{reversible:'yes',timescale:'s',observable:'full'},
  states:['idle'], params:[{name:'speed',min:0,max:100,unit:'',type:'u32'},{name:'speed',min:0,max:9,unit:'',type:'u32'}],
  procedures:['set_v','set_v'], constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]}];
const doc = T.buildManifestDoc();
const dp = doc.peripherals[0];
ok(dp.params.length===1, '② 重复参数名去重');
ok(dp.procedures.length===1, '② 重复过程去重');

// ③ MCP 生成无重复签名
const m = T.buildMcpPy(doc, {port:'/dev/x', baud:115200});
fs.writeFileSync('/tmp/e2e_dup_mcp.py', m);

// ④ UI 参数改名撞名 → 拒绝+告警
T.state.agent.peripherals = [{id:'y1', name:'改名测试', class:'A', answers:{reversible:'yes',timescale:'s',observable:'full'},
  states:['idle'], params:[{name:'aa',min:0,max:1,unit:'',type:'u32'},{name:'bb',min:0,max:1,unit:'',type:'u32'}],
  procedures:['set_v'], constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]}];
alerts.length = 0;
T.app.pParamField('y1', 0, 'name', 'bb');
ok(T.state.agent.peripherals[0].params[0].name==='aa', '④ 撞名被拒绝(保持原名)');
ok(alerts.some(a=>a.includes('已存在')), '④ 撞名告警');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
