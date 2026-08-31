const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(){return null;}, setItem(){}, removeItem(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, findP:findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
T.state.agent.peripherals = [{id:"p'x", name:'毒', override:'', answers:{}, interlocks:[], rules:[{type:'state_guard',proc:'go',allowed:['idle']}], states:['idle','run'], params:[], procedures:['go']}];
T.app.pDel("p%27x");
ok(T.state.agent.peripherals.length===0, '① pDel 编码id删除成功');
T.state.agent.peripherals = [{id:"p'x", name:'毒', override:'', answers:{}, interlocks:[], rules:[{type:'state_guard',proc:'go',allowed:['idle']}], states:['idle','run'], params:[], procedures:['go']}];
let crashed='';
try { T.app.pRuleState("p%27x", 0, encodeURIComponent('run')); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && T.findP("p'x").rules[0].allowed.includes('run'), '② pRuleState 编码id勾选生效');
T.findP("p'x").rules[0] = {type:'mutex', proc:'go', blocked_by:['x1']};
T.findP("p'x").procedures = ['go','x1'];
try { T.app.pRuleBlocked("p%27x", 0, encodeURIComponent('x1')); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && !T.findP("p'x").rules[0].blocked_by.includes('x1'), '③ pRuleBlocked 编码id+proc 解除互斥');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
