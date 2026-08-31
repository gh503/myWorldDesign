// R80: 全字段往返保真 — 漂移只允许 undefined→[] 的规范化, 禁止内容漂移
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
T.app.pExample();
// 标准化快照: 缺省数组字段视为 []
function normPer(p){
  const c = Object.assign({}, p);
  ['rules','states','params','procedures','constraints','interlocks','telemetry','hw'].forEach(k=>{
    if(c[k]==null) c[k] = [];
  });
  return c;
}
const before = T.state.agent.peripherals.map(normPer);
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}, buildManifestDoc};';
eval(src2);
const after = global.__t2.state.agent.peripherals.map(normPer);
ok(JSON.stringify(before)===JSON.stringify(after), '① pExample 外设全字段往返保真');
// 顶层字段保真
ok(JSON.stringify({name:T.state.name, req:T.state.req, power:T.state.power})===JSON.stringify({name:global.__t2.state.name, req:global.__t2.state.req, power:global.__t2.state.power}), '② 顶层字段(name/req/power)往返保真');
// manifest 层等价
ok(JSON.stringify(T.buildManifestDoc().peripherals)===JSON.stringify(global.__t2.buildManifestDoc().peripherals), '③ manifest 产物往返等价');
// R79回归红线: 规则不丢
const rb = T.buildManifestDoc().peripherals.map(p=>p.rules.length);
const ra = global.__t2.buildManifestDoc().peripherals.map(p=>p.rules.length);
ok(JSON.stringify(rb)===JSON.stringify(ra), '④ 规则数往返: '+rb.join(','));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
