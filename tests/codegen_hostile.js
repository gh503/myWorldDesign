const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, buildManifestDoc, buildKernelPy, buildMcpPy};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// 敌意外设集：数字开头id / pyId碰撞 / 关键字参数 / 中文id
T.state.agent.peripherals = [
  {id:'123温度', name:'数字开头', class:'A', answers:{reversible:'yes',timescale:'s',observable:'full'},
   states:['idle'], params:[{name:'class', min:0, max:100, unit:'x', type:'float', proc:'set_x'}], procedures:['set_x','read_once'],
   constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]},
  {id:'a-b', name:'碰撞1', class:'A', answers:{reversible:'yes',timescale:'s',observable:'full'},
   states:['idle'], params:[], procedures:['get_x'], constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]},
  {id:'a_b', name:'碰撞2', class:'A', answers:{reversible:'yes',timescale:'s',observable:'full'},
   states:['on'], params:[{name:'for', min:0, max:9, unit:'', type:'int'}], procedures:['set_v'],
   constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]},
  {id:'温度', name:'纯中文', class:'B', answers:{reversible:'partial',timescale:'ms',observable:'full'},
   states:['idle'], params:[], procedures:['go'], constraints:[], rules:[], interlocks:[], telemetry:[], hw:[]},
];
const doc = T.buildManifestDoc();
const k = T.buildKernelPy(doc);
const m = T.buildMcpPy(doc, {port:'/dev/x', baud:115200});
fs.writeFileSync('/tmp/e2e_hostile_kernel.py', k);
fs.writeFileSync('/tmp/e2e_hostile_mcp.py', m);
ok(k.includes('class Dev123') , '① 数字开头id → Dev前缀类名');
ok(/class AB\(/.test(k) && /class AB_2\(/.test(k), '② 类名碰撞去重 AB/AB_2');
ok(k.includes('"a-b": AB()') && k.includes('"a_b": AB_2()'), '② PERIPHERALS 各自实例');
ok(m.includes('class_: float'), '③ 关键字参数 class → class_');
ok(m.includes('for_: int'), '③ 关键字参数 for → for_');
ok(m.includes('"class": class_') && m.includes('"for": for_'), '③ args 映射一致');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
