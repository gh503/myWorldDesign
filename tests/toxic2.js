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
// 毒档V2: 更深的嵌套毒
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒V2', req:{power:'battery', motors:[], funcs:['th'], lowpower:true, display:'none', wireless:'none', storage:'none', rtc:true, camera:true, arch:'robot', temp:'outdoor', volume:'proto', cost:''},
  agent:{peripherals:[{id:'p1', name:'x', answers:{reversible:'no',timescale:'us',observable:'none'}, rules:[
      {type:'mutex', proc:'set_a', blocked_by:null, reset_state:'idle'},
      {type:'mutex', proc:'set_a', blocked_by:['set_b'], reset_state:null},
      {type:'state_guard', proc:'set_a', allowed:'idle'},
      {type:'value_guard', proc:'set_a', param:'p1', op:'<>', limit:'50', requires_state:'idle'},
      {type:'rate_limit', proc:'set_a', min_ms:-100}
    ], states:['idle','on'], params:[{name:'p1',min:0,max:5,unit:'',type:'u32'}], procedures:['set_a','set_b'], constraints:['c'], interlocks:['i'], telemetry:['t'], hw:['h']}],
    roadmap:{done:1, doing:[null], todo:{}}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 10 页全渲染
const pageNames = ['首页','需求','选型','预算','BOM','快照','架构','外设','三问','代码'];
for(let i=0;i<10;i++){
  let err='';
  try { T.app.goto(i); } catch(e){ err = e.message.split('\n')[0]; }
  ok(!err, '① 第'+(i+1)+'页['+pageNames[i]+']'+(err?' 崩→ '+err:' OK'));
}
// ② 产物全生成+编译
try {
  const doc = T.buildManifestDoc();
  const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
  fs.mkdirSync('/tmp/e2e_toxic2', {recursive:true});
  Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/e2e_toxic2/'+arts[k].file, arts[k].text));
  ok(true, '② 8产物');
} catch(e){ ok(false, '② 崩 → '+e.message.split('\n')[0]); }
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
