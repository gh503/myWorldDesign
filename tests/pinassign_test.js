// 引脚分配草案生成器: 引脚事实池/禁用区/总线共享/骨架降级/冲突检测
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null, className:'' }; }
let THEME_ATTR=null;
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true, documentElement:{setAttribute(k,v){if(k==='data-theme')THEME_ATTR=v;},getAttribute(){return THEME_ATTR}} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildReportMd, buildManifestDoc};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const ANS = {reversible:'yes', timescale:'s', observable:'full'};
function reset(mcu){
  T.state.blocks=[]; T.state.slots=[{key:'mcu', selected:mcu, skip:false, qty:1}];
  const base = () => ({states:[], params:[], procedures:[], rules:[], constraints:[], interlocks:[], telemetry:[], answers:ANS, hw:[]});
  T.state.agent.peripherals=[
    Object.assign(base(), {id:'speaker_out', name:'扬声器'}),
    Object.assign(base(), {id:'mic_in', name:'麦克风'}),
    Object.assign(base(), {id:'display_ui', name:'TFT屏'}),
    Object.assign(base(), {id:'ntc_temp', name:'NTC'}),
    Object.assign(base(), {id:'charger_ic', name:'充电IC'}),
  ];
}
const FORBIDDEN_S3 = [0,3,19,20,26,27,28,29,30,31,32,33,34,35,36,37,43,44,45,46];
const allPins = () => T.state.agent.peripherals.flatMap(p=>(p.hw||[]).map(h=>h.pin)).filter(p=>/GPIO\d+/.test(p)).map(p=>+p.slice(4));

// ① S3 语音项目
reset('esp32s3');
T.app.genPins();
const P = T.state.agent.peripherals;
const spk = P.find(p=>p.id==='speaker_out'), mic = P.find(p=>p.id==='mic_in');
ok(spk.hw.length===3 && mic.hw.length===3, '① I2S 各 3 行(BCLK/WS/数据)');
ok(spk.hw[0].pin===mic.hw[0].pin && spk.hw[1].pin===mic.hw[1].pin, '① BCLK/WS 全双工共享: '+spk.hw[0].pin+'/'+spk.hw[1].pin);
ok(spk.hw[2].pin!==mic.hw[2].pin, '① DOUT/DIN 引脚分开: '+spk.hw[2].pin+' vs '+mic.hw[2].pin);
ok(spk.hw.every(h=>h.bus==='I2S0'), '① 同一 I2S0 总线');
const disp = P.find(p=>p.id==='display_ui');
ok(disp.hw.length===6 && disp.hw.map(h=>h.note.split('（')[0]).join(',')==='SCK,MOSI,CS,DC,RST,BLK', '① SPI 六角色: '+disp.hw.map(h=>h.note.split('（')[0]).join(','));
ok(disp.hw.every(h=>h.bus==='SPI2'), '① SPI2 总线');
const ntc = P.find(p=>p.id==='ntc_temp');
ok(ntc.hw.length===1 && /^GPIO\d+$/.test(ntc.hw[0].pin), '① NTC 单 ADC 引脚: '+ntc.hw[0].pin);
const chg = P.find(p=>p.id==='charger_ic');
ok(chg.hw.length===1 && chg.hw[0].bus==='电源域' && chg.hw[0].pin==='—', '① 充电IC=电源域无数字引脚');
ok(allPins().every(g=>!FORBIDDEN_S3.includes(g)), '① S3 禁用区零命中(USB/Flash/PSRAM/strapping/UART0)');
ok(new Set(allPins()).size===allPins().length - 2, '① 除 I2S 共享 2 引脚外无重复: '+allPins().length+' 行');
let rep = T.buildReportMd(T.buildManifestDoc());
ok(rep.includes('| speaker_out | I2S0 |') && rep.includes('草案—按 datasheet 核对'), '① 报告 §8.2 渲染草案表');
ok(rep.includes('共享总线（预期行为') && !rep.includes('⚠ 冲突检测'), '① I2S 共享=预期说明, 无误报');

// ② 跨总线引脚冲突检出
mic.hw.find(h=>/DIN/.test(h.note)).pin = ntc.hw[0].pin;
rep = T.buildReportMd(T.buildManifestDoc());
ok(rep.includes('被跨总线占用') && rep.includes('⚠ 冲突检测'), '② 跨总线占用 → ⚠ 冲突');
reset('esp32s3');

// ③ C3: I2C 默认 8/9, Flash 11~17 零命中
reset('esp32c3');
T.app.genPins();
ok(P.find(p=>p.id==='speaker_out').hw.every(h=>h.bus==='I2S0') && !allPins().some(g=>g>=11&&g<=17) && !allPins().some(g=>[18,19,20,21].includes(g)), '③ C3 池合法(避开 Flash/USB/UART0)');
ok(allPins().every(g=>!FORBIDDEN_S3.slice(2).includes(g) || g===2), '③ C3 无 S3 特有禁用区残留');
// ④ RP2040: ADC 取 26~29
reset('rp2040');
T.app.genPins();
const rntc = T.state.agent.peripherals.find(p=>p.id==='ntc_temp').hw[0].pin;
ok(/^GPIO2[6-9]$/.test(rntc), '④ RP2040 ADC 仅 26~29: '+rntc);
ok(!allPins().some(g=>g<2), '④ RP2040 避开 UART0(0/1)');
// ⑤ 未知 MCU → 骨架
reset('stm32f103');
T.app.genPins();
const skeleton = T.state.agent.peripherals.find(p=>p.id==='speaker_out').hw.every(h=>h.pin==='待定(datasheet)');
ok(skeleton, '⑤ 无事实主控 → 总线/角色骨架(引脚待定)');
// ⑥ Linux 板级拒绝
reset('rk3566');
const before = JSON.stringify(T.state.agent.peripherals);
T.app.genPins();
ok(JSON.stringify(T.state.agent.peripherals)===before, '⑥ Linux 板级(GPIO 设备树)不生成');

console.log('\n=== 通过 ' + pass + ', 失败 ' + fail + ' ===');
process.exit(fail ? 1 : 0);
