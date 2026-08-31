const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click:{}, focus:{}, setSelectionRange:{}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
// 毒档V3: 空集 + 边界尺寸 + slot 毒
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'', req:{power:'battery', motors:[], funcs:[], wireless:'none', display:'none', storage:'none', arch:'generic', lowpower:false, rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''},
  agent:{peripherals:[], roadmap:{}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15},
  slots:[{key:'th', cat:'传感器', title:'温度', optional:false, candidates:[], selected:'', qty:0, note:'', alt:'', skip:false},
         {key:'mcu', cat:'主控', title:'主控', optional:false, candidates:['esp32s3'], selected:'esp32s3', qty:-5, note:'', alt:'', skip:''},
         {key:'nonexist', cat:'x', title:'幽灵槽', optional:'', candidates:['ghost_comp'], selected:'ghost_comp', qty:1, note:'', alt:'', skip:false}]}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts, runChecks, homeChecks, genSlots, ensureSlots};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

const pageNames = ['首页','需求','选型','预算','BOM','快照','架构','外设','三问','代码'];
for(let i=0;i<10;i++){
  let err='';
  try { T.app.goto(i); } catch(e){ err = e.message.split('\n')[0]; }
  ok(!err, '① 第'+(i+1)+'页['+pageNames[i]+']'+(err?' 崩→ '+err:' OK'));
}
try {
  const doc = T.buildManifestDoc();
  const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
  fs.mkdirSync('/tmp/e2e_toxic3', {recursive:true});
  Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/e2e_toxic3/'+arts[k].file, arts[k].text));
  ok(true, '② 8产物生成');
} catch(e){ ok(false, '② 崩 → '+e.message.split('\n')[0]); }

// 空外设清单 → 检查函数
let chkErr='';
try { T.runChecks(); T.homeChecks(); } catch(e){ chkErr = e.message.split('\n')[0]; }
ok(!chkErr, '③ runChecks/homeChecks 不崩'+(chkErr?' → '+chkErr:''));

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
