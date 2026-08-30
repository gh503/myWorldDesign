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
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js']) eval(fs.readFileSync(f,'utf-8'));
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒per', req:{power:'usb'},
  agent:{peripherals:[
    {id:'a', name:{x:1}, override:{}, answers:'str', states:'s', params:{}, procedures:'p',
     constraints:{}, rules:'r', interlocks:{}, telemetry:{}, hw:{}},
    {id:'', name:'', override:'B', answers:{reversible:'partial',timescale:'ms',observable:'full'}, states:[], params:[], procedures:[], rules:[], constraints:[], interlocks:[], telemetry:[], hw:[]},
    null, 'str', 42
  ], roadmap:{}}, snapshots:[], bomCustom:[],
  power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, pCls};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const per = T.state.agent.peripherals;
ok(per.length===2, '① 非对象外设被滤(2/4存活)');
const p0 = per[0];
ok(typeof p0.name==='string' && p0.override==='' && typeof p0.answers==='object', '② 毒字段归位(name串/override空/answers对象)');
const p1 = per[1];
ok(/^dev_/.test(p1.id) && p1.name===p1.id, '③ 空id/name自动生成: '+p1.id);
ok(T.pCls(p0)==='?' && T.pCls(p1)==='B', '④ pCls: 毒answers→?(待评估), override B保留');
// manifest 输出
const doc = T.buildManifestDoc();
ok(doc.peripherals.every(p=>typeof p.name==='string' && typeof p.class==='string'), '⑤ manifest name/class 全字符串');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
