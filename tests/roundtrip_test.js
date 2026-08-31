// R79: 保存→重载 往返保真 — R77 曾引入"重载丢全部规则"的数据丢失级回归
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
const before = T.buildManifestDoc();
// 模拟保存→重载
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}, buildManifestDoc};';
eval(src2);
const after = global.__t2.buildManifestDoc();
ok(JSON.stringify(before.peripherals.map(p=>[p.id,p.rules.length]))===JSON.stringify(after.peripherals.map(p=>[p.id,p.rules.length])),
  '① 保存→重载 规则数往返一致: '+after.peripherals.map(p=>p.id+':'+p.rules.length).join(' '));
ok(JSON.stringify(global.__t2.state.agent.peripherals[0].states)===JSON.stringify(['ready','streaming']), '② states 字符串数组往返');
ok(JSON.stringify(global.__t2.state.agent.peripherals[0].procedures)===JSON.stringify(['read_once','start_stream','stop_stream']), '③ procedures 往返');
// 毒形态容错: 对象元素取 name(不崩不丢)
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒', req:{power:'usb'},
  agent:{peripherals:[{id:'x', name:'X', override:'', answers:{},
    states:[{name:'idle'}, 'raw', 42, null], procedures:[{name:'go',code:''}, 'p2', null],
    params:[{name:'a', min:'x', max:[9], step:NaN}], rules:[],
    constraints:[{name:'c'}], interlocks:[7], telemetry:[{name:'t'}, 'raw_t'], hw:[{name:'h'}, 'raw_h']}], roadmap:{}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
const src3 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t3 = {get state(){return state;}};';
eval(src3);
const p = global.__t3.state.agent.peripherals[0];
ok(JSON.stringify(p.states)===JSON.stringify(['idle','raw']) && JSON.stringify(p.procedures)===JSON.stringify(['go','p2']),
  '④ 毒对象取name/裸串保留/标量null丢: states='+JSON.stringify(p.states)+' procs='+JSON.stringify(p.procedures));
ok(JSON.stringify(p.telemetry)===JSON.stringify(['t','raw_t']) && JSON.stringify(p.hw)===JSON.stringify(['h','raw_h']), '④ telemetry/hw 同策略');
ok(p.params.length===1 && [p.params[0].min,p.params[0].max,p.params[0].step].every(v=>typeof v==='number'&&isFinite(v)), '④ 毒参数钳为有限数');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
