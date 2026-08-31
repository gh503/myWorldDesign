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
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒elem', req:{power:'usb'},
  agent:{peripherals:[{id:'ntc', name:'NTC', override:'', answers:{},
    states:[42, 's', {name:42}, {name:'ok'}, 'raw_ok'],
    params:[null, 'str', {name:'sample_hz', min:'x', max:Infinity, step:NaN}],
    procedures:[null, 42, {name:'read_temp'}, 'raw_p'],
    rules:[null, 'str',
      {type:'state_guard', proc:{}, allowed:'x'},
      {type:'value_guard', proc:'read_temp', param:{}, op:42, limit:'50', requires_state:{x:1}},
      {type:'rate_limit', proc:'read_temp', min_ms:'abc'},
      {type:'mutex', proc:'read_temp', blocked_by:'fault', reset_state:42},
      {type:'evil_new_type', proc:'x'},
      {type:'rate_limit', proc:42}],
    constraints:[42], interlocks:['s'], telemetry:[{}], hw:[null]}], roadmap:{}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const p = T.state.agent.peripherals[0];
ok(JSON.stringify(p.states)===JSON.stringify(['s','ok','raw_ok']), '① states 容错: 对象取name+裸串保留');
ok(p.params.length===1 && p.params[0].name==='sample_hz', '① params 对象过滤');
ok(JSON.stringify(p.procedures)===JSON.stringify(['read_temp','raw_p']), '① procedures 容错');
ok(p.rules.length===3 && p.rules.every(r=>['state_guard','rate_limit','mutex','value_guard'].includes(r.type)) && p.rules.every(r=>typeof r.proc==='string'), '① 规则类型白名单+proc串: '+p.rules.map(r=>r.type).join(','));
// 页9(外设编辑页)渲染 — R77 主崩点
let bad=[];
for(let i=0;i<10;i++){ let c=''; try{ T.app.goto(i); }catch(e){ c=e.message.split('\n')[0].slice(0,40); } if(c) bad.push((i+1)+':'+c); }
ok(bad.length===0, '② 10页渲染(原页9 pm.name null崩溃)'+(bad.length?' 崩→ '+bad.join('|'):' OK'));
// 产物链
const arts = T.buildArtifacts(T.buildManifestDoc(), {port:'/dev/x', baud:115200});
const kern = Object.values(arts).find(a=>a.file.includes('safety_kernel'));
ok(/def read_temp|PERIPHERALS|class /.test(kern.text), '③ safety_kernel 生成 OK');
// 毒档下 manifest 的规则仍受生成层第二道闸(param空串→删)
const doc = T.buildManifestDoc();
ok(doc.peripherals[0].rules.every(r=>r.type!=='evil_new_type'), '④ manifest 无未知规则类型');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
