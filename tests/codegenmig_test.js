// 毒档 codegen 矫正: 每用例子进程隔离(避免多重 eval 全局污染)
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const PREAMBLE = `
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
global.localStorage.setItem('hwsel-v1', JSON.stringify(POISON));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += String.fromCharCode(10) + 'global.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
`;
function run(poison, expr){
  const script = PREAMBLE.replace('POISON', JSON.stringify(poison)) + 'console.log(JSON.stringify((()=>{ try{ return '+expr+'; }catch(e){ return "ERR:"+e.message.split("\\n")[0]; } })()));';
  const tmp = '/tmp/_cg_case.js';
  fs.writeFileSync(tmp, script);
  return JSON.parse(execSync('node '+tmp+' 2>/dev/null').toString());
}
// ① 毒 codegen → 归位
let r = run({name:'毒cg', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:{x:1}, baud:'abc'}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}},
  '[global.__t.state.agent.codegen.port, global.__t.state.agent.codegen.baud]');
ok(JSON.stringify(r)===JSON.stringify(['/dev/ttyUSB0',115200]), '① 毒codegen归位: '+JSON.stringify(r));
// ② 合法 mac 保留
r = run({name:'好', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:'/dev/cu.usbserial-A', baud:57600}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}},
  '[global.__t.state.agent.codegen.port, global.__t.state.agent.codegen.baud]');
ok(JSON.stringify(r)===JSON.stringify(['/dev/cu.usbserial-A',57600]), '② 合法 mac/57600 保留');
// ③ COM 保留
r = run({name:'好', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:'COM7', baud:9600}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}},
  'global.__t.state.agent.codegen.port');
ok(r==='COM7', '③ COM7 保留');
// ④ 毒档产物
r = run({name:'毒cg', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:{x:1}, baud:'abc'}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}},
  '(()=>{ const T = global.__t; T.app.pExample(); const a = T.buildArtifacts(T.buildManifestDoc(), T.state.agent.codegen); const m = Object.values(a).find(x=>x.file.includes("mcp_server")); return [ (m.text.match(/PORT = \\S+/)||[""])[0], (m.text.match(/BAUD = \\d+/)||[""])[0] ]; })()');
ok(String(r[0]).includes('/dev/ttyUSB0') && r[1]==='BAUD = 115200', '④ 毒档归位后产物合法: '+JSON.stringify(r));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
