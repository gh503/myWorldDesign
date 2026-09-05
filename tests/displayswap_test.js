// 显示块换牌: req.display 变更 → b_disp_oled/b_disp_tft 自动跟随(遗留工作流缺口闭环)
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null, className:'' }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true, documentElement:{setAttribute(){},getAttribute(){return null}} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const dispBlocks = () => T.state.blocks.filter(b=>b==='b_disp_oled'||b==='b_disp_tft');

const ANSREQ = () => ({arch:'sensor_node', power:'usb', wireless:'none', lowpower:false, funcs:[], display:'none', motors:[], storage:'none', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:''});
function reset(display){
  T.state.blocks=[]; T.state.slots=null;
  T.state.req = ANSREQ(); T.state.req.display = display;
}
// ① 无显示块: 改 display 不擅自预填
reset('none');
T.app.req('display','tft');
ok(dispBlocks().length===0, '① 无显示块时不擅自预填(从第2页自行添加)');

// ② oled 块在手, 改 tft → 换牌
reset('oled'); T.state.blocks=['b_disp_oled'];
T.app.req('display','tft');
ok(dispBlocks().join(',')==='b_disp_tft', '② oled→tft 换牌: '+dispBlocks().join(','));
ok(T.state.slots && T.state.slots.some(s=>s.key==='disp' && s.selected==='tft114'), '② 槽位随换牌预填 tft114');
ok(T.state.req.display==='tft', '② req.display 同步为 tft');

// ③ tft 块在手, 改 oled → 换回
reset('tft'); T.state.blocks=['b_disp_tft'];
T.app.req('display','oled');
ok(dispBlocks().join(',')==='b_disp_oled', '③ tft→oled 换回');

// ④ 同值重复设置: 无操作
reset('oled'); T.state.blocks=['b_disp_oled'];
const before = JSON.stringify(T.state.blocks);
T.app.req('display','oled');
ok(JSON.stringify(T.state.blocks)===before, '④ 同值无操作');

// ⑤ 改为 none → 移除显示块
reset('tft'); T.state.blocks=['b_disp_tft'];
T.app.req('display','none');
ok(dispBlocks().length===0, '⑤ none → 显示块移除');

// ⑥ 块与 req 已一致: 无操作
reset('tft'); T.state.blocks=['b_disp_tft'];
T.app.req('display','tft');
ok(dispBlocks().join(',')==='b_disp_tft', '⑥ 一致状态无操作');

console.log('\n=== 通过 ' + pass + ', 失败 ' + fail + ' ===');
process.exit(fail ? 1 : 0);
