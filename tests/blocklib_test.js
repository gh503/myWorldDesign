const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click:{}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
// 快速设计流: 3块 → 产物
T.app.blockApply('b_core_s3');
T.app.blockApply('b_pwr_li');
T.app.blockApply('b_sense_ntc');
ok(T.state.blocks.length===3, '① 应用3块: '+T.state.blocks.join(','));
ok(T.state.req.power==='battery', '① 锂电块 → req.power=battery(槽位链自动生成)');
const mcu = T.state.slots.find(x=>x.key==='mcu');
const charger = T.state.slots.find(x=>x.key==='charger');
ok(mcu.selected==='esp32s3' && charger && charger.selected==='tp4056', '① 槽位预填: mcu=esp32s3, charger=tp4056');
ok(T.state.agent.peripherals.some(p=>p.id==='ntc_temp') && T.state.agent.peripherals.some(p=>p.id==='charger_ic'), '① 外设预设并入: ntc_temp + charger_ic');
// 电源块互斥
T.app.blockApply('b_pwr_usb');
ok(T.state.blocks.filter(id=>id.startsWith('b_pwr')).length===1 && T.state.req.power==='usb', '② 电源块互斥: 锂电→USB 换牌');
// manifest 全链
const doc = T.buildManifestDoc();
ok(doc.peripherals.length>=2 && doc.peripherals.every(p=>['A','B','C'].includes(p.class)), '③ manifest 分级完整: '+doc.peripherals.map(p=>p.id+':'+p.class).join(','));
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '③ 9产物生成');
// 保存→重载 blocks 保真
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}};';
eval(src2);
ok(JSON.stringify(global.__t2.state.blocks)===JSON.stringify(T.state.blocks), '④ blocks 往返保真');
// 移除
T.app.blockRemove('b_core_s3');
ok(!T.state.blocks.includes('b_core_s3'), '⑤ 块移除');
// 毒 blocks 档
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒', req:{power:'usb'}, blocks:['b_core_s3','evil_blk',null,42,'b_core_s3'], agent:{peripherals:[],roadmap:{}}, snapshots:[], bomCustom:[], power:{}}));
const src3 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t3 = {get state(){return state;}};';
eval(src3);
ok(JSON.stringify(global.__t3.state.blocks)===JSON.stringify(['b_core_s3']), '⑥ 毒blocks档: 非法id滤+去重');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
