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
ok(per.length===1, '① 非对象+空id外设被滤(R40语义: 空id行不可信, 1/4存活)');
const p0 = per[0];
ok(typeof p0.name==='string' && p0.override==='' && typeof p0.answers==='object', '② 毒字段归位(name串/override空/answers对象)');
ok(T.pCls(p0)==='?', '④ pCls: 毒answers→?(待评估待重答)');
// manifest 输出
const doc = T.buildManifestDoc();
ok(doc.peripherals.every(p=>typeof p.name==='string' && typeof p.class==='string'), '⑤ manifest name/class 全字符串');
// 合法 override B 的外设保留语义
T.state.agent.peripherals.push({id:'ok1', name:'好外设', override:'B', answers:{reversible:'partial',timescale:'ms',observable:'full'}, states:['idle'], params:[], procedures:['go'], rules:[], constraints:[], interlocks:[], telemetry:[], hw:[]});
ok(T.pCls(T.state.agent.peripherals[1])==='B', '⑥ 合法 override B 保留');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
