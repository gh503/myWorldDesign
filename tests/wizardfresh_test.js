// 新用户向主动线端到端: 零状态→页2答向导→productApply→页9下载产物→保存重载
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
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 零状态 → 页2 有向导
T.app.goto(1);
ok(elems['main'].innerHTML.includes('产品定义向导'), '① 零状态页2含向导');
// ② 答"户外气象站": 户外立桩/用5-10年/待机3月/WiFi/户外/成人 + 天气+日期时间
T.app.product('dtype','outpost');
T.app.product('lifespan','5-10');
T.app.product('standby','90');
T.app.productToggle('net','wifi');
T.app.productToggle('net','ble');
T.app.product('env','outdoor');
T.app.product('users','pro');
T.app.productToggle('senses','weather');
T.app.productToggle('senses','datetime');
// ③ 一键应用
let crashed='';
try { T.app.productApply(); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed, '③ productApply 不崩'+(crashed?' → '+crashed:''));
ok(T.state.req.arch==='sensor_node' && T.state.req.temp==='outdoor', '③ 推导生效: 户外立桩+户外温度等级');
ok(T.state.req.lowpower===true && T.state.req.wireless==='wifi_bt', '③ 待机3月→lowpower + WiFi');
ok(['temp','th','press'].every(f=>T.state.req.funcs.includes(f)), '③ 天气站=温+湿+压');
ok(T.state.req.rtc===true, '③ 日期时间→RTC');
ok(T.state.blocks.length>=1, '③ 自动选块: '+T.state.blocks.length+' 块');
// ④ 直达页9 → 产物
const doc = T.buildManifestDoc();
ok(doc.peripherals.length>=1, '④ Manifest 就绪: '+doc.peripherals.length+' 外设');
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '④ 9产物生成');
// ⑤ 保存→重载: 向导答卷+推导结果都保真
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}, app};';
eval(src2);
const T2 = global.__t2;
ok(T2.state.product.dtype==='outpost' && T2.state.product.senses.includes('weather'), '⑤ 向导答卷往返保真');
ok(T2.state.req.temp==='outdoor' && T2.state.req.rtc===true, '⑤ 推导结果往返保真');
// ⑥ 10页全渲染
let bad=[];
for(let i=0;i<10;i++){ try{ T2.app.goto(i); }catch(e){ bad.push((i+1)+':'+e.message.split('\n')[0].slice(0,30)); } }
ok(bad.length===0, '⑥ 10页渲染无崩溃'+(bad.length?' → '+bad.join('|'):''));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
