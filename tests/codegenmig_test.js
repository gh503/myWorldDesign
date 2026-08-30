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
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
function boot(poison){
  global.localStorage.setItem('hwsel-v1', JSON.stringify(poison));
  delete global.__tX;
  const src = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__tX = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
  eval(src);
  return global.__tX;
}
// ① 毒 codegen → 归位
let T = boot({name:'毒cg', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:{x:1}, baud:'abc'}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}});
const cg = T.state.agent.codegen;
ok(cg.port==='/dev/ttyUSB0' && cg.baud===115200, '① 毒codegen(port对象/baud串)归位: '+JSON.stringify([cg.port,cg.baud]));
// ② 合法 mac/win 保留
T = boot({name:'好', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:'/dev/cu.usbserial-A', baud:57600}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}});
ok(T.state.agent.codegen.port==='/dev/cu.usbserial-A' && T.state.agent.codegen.baud===57600, '② 合法 mac 串口/57600 保留');
// ③ COM 形态
T = boot({name:'好', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:'COM7', baud:9600}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}});
ok(T.state.agent.codegen.port==='COM7', '③ 合法 COM7 保留');
// ④ 毒档产物验证: 归位后产物 PORT 合法
T = boot({name:'毒cg', req:{power:'usb'}, agent:{peripherals:[], roadmap:{}, codegen:{port:{x:1}, baud:'abc'}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}});
T.app.pExample();
const arts = T.buildArtifacts(T.buildManifestDoc(), T.state.agent.codegen);
const mcp = Object.values(arts).find(a=>a.file.includes('mcp_server'));
ok(mcp.text.includes("'/dev/ttyUSB0'") && /BAUD = 115200/.test(mcp.text), '④ 毒档归位后产物合法');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
