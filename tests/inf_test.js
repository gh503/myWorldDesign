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
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, buildManifestDoc, buildKernelPy, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// 敌意: max=1e999(Infinity), limit=1e999, min_ms=Infinity, min=-1e999
T.state.agent.peripherals = [{id:'inf1', name:'无穷', class:'B', answers:{reversible:'partial',timescale:'ms',observable:'full'},
  states:['idle','boost'], params:[{name:'v', min:-1e999, max:1e999, unit:'', type:'u32'}],
  procedures:['set_v'], constraints:[], rules:[
    {type:'value_guard', proc:'set_v', param:'v', op:'>', limit:1e999, requires_state:'boost'},
    {type:'rate_limit', proc:'set_v', min_ms:Infinity},
    {type:'state_guard', proc:'set_v', allowed:['idle']}
  ], interlocks:[], telemetry:[], hw:[]}];

const doc = T.buildManifestDoc();
const dp = doc.peripherals[0];
ok(Number.isFinite(dp.params[0].min) && Number.isFinite(dp.params[0].max), '① 参数 Infinity→有限: ['+dp.params[0].min+','+dp.params[0].max+']');
ok(dp.rules.length===1 && dp.rules[0].type==='state_guard', '② 非有限数值规则被丢弃(保留合法规则)');
const js = JSON.stringify(doc);
ok(!js.includes(':null'), '③ Manifest JSON 无 null');
ok(!js.includes('Infinity') && !js.includes('NaN'), '③ 无 Infinity/NaN 字面量');

// 全链生成 + 内核可跑
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
fs.mkdirSync('/tmp/e2e_inf', {recursive:true});
Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/e2e_inf/'+arts[k].file, arts[k].text));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
