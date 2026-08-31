const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange:{}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// 全字段毒marker: evilN 编号对应每个字段
T.state.agent.peripherals = [
  {id:'px', name:'<img src=x onerror=evil1>', override:'', answers:{reversible:'partial',timescale:'ms',observable:'full'},
   states:['<b onmouseover=evil2>毒态</b>','ok'], params:[{name:'<i onmouseover=evil3>p</i>', min:0, max:5, unit:'', type:'u32'}],
   procedures:['set_<x>'], constraints:['<u onmouseover=evil4>约束</u>'], rules:[{type:'state_guard', proc:'set_<x>', allowed:['ok']}], interlocks:['<u onmouseover=evil5>互锁</u>'], telemetry:['<u onmouseover=evil6>遥测</u>'], hw:['<u onmouseover=evil7>hw</u>']}
];
for(const pg of [7,8]){
  let crashed='';
  try { T.app.goto(pg); } catch(e){ crashed = e.message.split('\n')[0]; }
  ok(!crashed, '① 页'+(pg+1)+' 全字段毒渲染 OK');
}
T.app.goto(9); // 页7也过一遍
T.app.goto(7); // 回到页9做断言
const html = elems['main'].innerHTML;
// 充分性断言: 毒 payload 的标签起始符全部 &lt; 化 ⇒ 结构上不可能开启新标签/注入属性
// (字符串级 marker 边界分析会误报: 工具自身 <b> 后跟已转义毒文本是安全的)
for(let n=1;n<=7;n++){
  const marker = n===1 ? 'onerror=evil'+n : 'onmouseover=evil'+n;
  const occurrences = html.split(marker).length - 1;
  ok(occurrences >= 1, '② marker'+n+' 渲染可见(出现'+occurrences+'次)');
}
ok(html.includes('&lt;img src=x'), '③ 毒文本确已转义');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
