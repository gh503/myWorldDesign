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
// 毒档: 每种字段一个毒形态
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'<毒>', req:{power:'battery', motors:[null,'dc'], funcs:[undefined,'th'], lowpower:'yes', display:123, wireless:{}},
  agent:{peripherals:[
    {id:'ok1', name:'好外设', answers:{reversible:'yes',timescale:'s',observable:'full'}, rules:[], states:['idle'], params:[{name:'p',min:0,max:5,unit:'',type:'u32'}], procedures:['set_p'], constraints:[], interlocks:[], telemetry:[], hw:[]},
    {id:'bad1', name:'毒外设', answers:{reversible:'???', timescale:{}, observable:null}, rules:[{type:'???'}], states:['idle'], params:[{name:'',min:'x',max:'y'}], procedures:[123, null], constraints:[{}, 5], interlocks:[null], telemetry:[{},''], hw:[9]},
    '字符串外设', null],
    roadmap:{done:['a'], doing:{}, todo:'x'}},
  snapshots:[{name:'s1', ts:1, metrics:{cost:1, avgMa:1, watts:1, lifeH:1, mcu:'m'}, slots:{}}],
  bomCustom:[null, {name:'行', qty:1, price:1}],
  power:{duty:{主控:50}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15, extra:'x'}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts, homeChecks, runChecks};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 10 页全渲染
const pageNames = ['首页','需求','选型','预算','BOM','快照','架构','外设','三问/Manifest','代码'];
for(let i=0;i<10;i++){
  let err='';
  try { T.app.goto(i); } catch(e){ err = e.message.split('\n')[0]; }
  ok(!err, '① 第'+(i+1)+'页['+pageNames[i]+']'+(err?' 崩溃→ '+err:' 渲染 OK'));
}

// ② 产物全生成
let genErr='';
try {
  const doc = T.buildManifestDoc();
  const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
  ok(Object.keys(arts).length===9, '② 9产物生成');
  fs.mkdirSync('/tmp/e2e_toxic', {recursive:true});
  Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/e2e_toxic/'+arts[k].file, arts[k].text));
} catch(e){ ok(false, '② 生成崩溃 → '+e.message.split('\n')[0]); }

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
