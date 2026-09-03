// 语音交互块/TFT块/panel推导 — 语音伴侣类产品的块覆盖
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
for(const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t={get state(){return state;},app,deriveProduct};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 向导: 桌面+听/说 → panel 交互终端
T.state.product = {dtype:'desktop', lifespan:'', useHours:'', standby:'', net:['wifi'], size:'', env:'', users:'', senses:['listen','speak','show'], proOpen:false};
const d1 = T.deriveProduct(T.state.product, T.state.req);
ok(d1.some(x=>x.field==='arch'&&x.val==='panel'), '① 会听/说→panel 交互终端推导');
// show 不带听/说 → 不强转 panel
T.state.product.senses = ['temp','show'];
const d2 = T.deriveProduct(T.state.product, T.state.req);
ok(!d2.some(x=>x.field==='arch'&&x.val==='panel'), '① 纯显示不强转 panel(保持 sensor_node)');

// ② 语音块: mic/audio → b_voice_hub 自动应用, 含 speaker_out/mic_in 外设
T.state.req = {arch:'panel', power:'usb', wireless:'wifi_bt', lowpower:false, funcs:['mic','audio'], display:'tft', motors:[], storage:'tf', rtc:false, camera:false, temp:'indoor', volume:'proto', cost:'150'};
T.state.blocks = []; T.state.slots = null; T.state.agent.peripherals = [];
T.app.blocksAuto();
ok(T.state.blocks.includes('b_voice_hub'), '② 语音块自动应用');
ok(T.state.blocks.includes('b_disp_tft'), '② TFT 显示块自动应用(display=tft)');
ok(!T.state.blocks.includes('b_disp_oled'), '② OLED 块不误入');
const ids = T.state.agent.peripherals.map(p=>p.id);
ok(ids.includes('speaker_out') && ids.includes('mic_in'), '② 语音外设预置: speaker_out+mic_in');
ok(ids.includes('display_ui'), '② 屏幕外设预置: display_ui');

// ③ 麦克风隐私红线: L0 硬件开关约束
const mic = T.state.agent.peripherals.find(p=>p.id==='mic_in');
ok(mic && (mic.constraints||[]).some(c=>c.includes('L0')), '③ mic_in 带隐私红线说明(L0)');
ok(mic && (mic.interlocks||[]).length>0, '③ mic_in 带互锁项(物理开关)');
const spk = T.state.agent.peripherals.find(p=>p.id==='speaker_out');
ok(spk && (spk.constraints||[]).some(c=>c.includes('80%')), '③ speaker_out 带音量上限约束');

// ④ TFT 槽位与显示器件
const disp = T.state.slots.find(s=>s.key==='disp');
ok(disp && disp.selected==='tft114', '④ display槽=tft114(ST7789)');

// ⑤ 显示块同类换牌: oled→tft 移除旧块+外设
T.app.blockApply('b_disp_oled');   // 手动加回(同类显示不互斥)
T.app.blockRemove('b_disp_oled');
ok(!T.state.blocks.includes('b_disp_oled'), '⑤ 手动移除 OLED 块生效');

// ⑥ 全 10 页渲染不崩
let bad = [];
for(let i=0;i<10;i++){ try{ T.app.goto(i); if(!elems['main'].innerHTML) bad.push(i); }catch(e){ bad.push(i+':'+e.message.slice(0,30)); } }
ok(bad.length===0, '⑥ 10 页渲染不崩'+(bad.length?' 异常:'+bad.join(','):''));

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
