// 产品定义向导: 产品语言→工程需求推导 + 毒档矫正 + 持久化往返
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
src += '\nglobal.__t = {get state(){return state;}, app, deriveProduct};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

// ① 场景推导: 可穿戴+听+湿度+待机3个月 → arch portable, funcs mic/th, lowpower
T.state.product = {dtype:'wearable', lifespan:'', useHours:'', standby:'90', net:'', size:'', env:'', users:'', senses:['listen','hum']};
const d1 = T.deriveProduct(T.state.product, T.state.req);
ok(d1.some(x=>x.field==='arch'&&x.val==='portable'), '① 可穿戴→arch=portable');
ok(d1.some(x=>x.field==='funcs'&&x.val.includes('mic')), '① 听→funcs+mic');
ok(d1.some(x=>x.field==='funcs'&&x.val.includes('th')), '① 湿度→funcs+th');
ok(d1.some(x=>x.field==='lowpower'&&x.val===true), '① 待机3个月→lowpower=true(L2)');

// ② 经纬度/日期时间/户外/儿童
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', net:'', size:'', env:'outdoor', users:['child'], senses:['geo','datetime']};
const d2 = T.deriveProduct(T.state.product, T.state.req);
ok(d2.some(x=>x.field==='wireless'&&x.val==='gps'), '② 经纬度→wireless=gps');
ok(d2.some(x=>x.field==='rtc'&&x.val===true), '② 日期时间→rtc=true(L2)');
ok(d2.some(x=>x.field==='temp'&&x.val==='outdoor'), '② 户外→temp=outdoor(L0宽温)');
ok(d2.some(x=>x.field==='_note'&&String(x.val).includes('GB 6675')), '② 儿童→玩具安全红线提示(L0)');

// ③ productApply 全链: 答卷→req写入→blocksAuto
T.state.product = {dtype:'desktop', lifespan:'', useHours:'', standby:'', net:['wifi'], size:'', env:'', users:'', senses:['temp','show']};
T.app.productApply();
ok(T.state.req.arch==='sensor_node', '③ 桌面设备→arch=sensor_node');
ok(T.state.req.wireless==='wifi_bt', '③ WiFi→wireless=wifi_bt');
ok(T.state.req.funcs.includes('temp'), '③ 温度→funcs含temp');
ok(T.state.req.display==='oled', '③ 显示信息→display=oled');
ok(T.state.blocks.length>=1, '③ 自动选块触发: '+T.state.blocks.length+' 块');

// ③b GPS 与已有无线共存保护: 手选 4g 后答卷 geo → 不覆盖 + 提示
T.state.req.wireless = '4g';
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', net:'', size:'', env:'', users:'', senses:['geo']};
const d3b = T.deriveProduct(T.state.product, T.state.req);
ok(!d3b.some(x=>x.field==='wireless'&&x.val==='gps'), '③b 手选4g+答卷geo→不覆盖wireless');
ok(d3b.some(x=>x.field==='_note'&&String(x.val).includes('并存')), '③b 给出并存提示');

// ⑧ 工程区折叠: 默认收起(①②③ 不渲染) → proBar 可见; 展开/收起切换; apply 后自动展开
T.state.product.proOpen = false;
T.app.goto(1);
let h8 = elems['main'].innerHTML;
ok(h8.includes('产品定义向导') && h8.includes('⚙️ 工程需求'), '⑧ 折叠态: 向导+摘要条可见');
ok(!h8.includes('① 产品定位与供电') && !h8.includes('② 功能需求'), '⑧ 折叠态: ①②③ 不渲染(零重复)');
ok(h8.includes('无传感') || h8.includes('项传感'), '⑧ 摘要行显示工程状态');
T.app.productPro();
h8 = elems['main'].innerHTML;
ok(h8.includes('① 产品定位与供电') && h8.includes('② 功能需求') && h8.includes('③ 显示 / 存储'), '⑧ 展开后 ①②③ 渲染');
ok(!h8.includes('④ 量产与成本'), '⑧ ④ 卡已并入向导(不重复)');
T.app.productPro();
ok(!elems['main'].innerHTML.includes('① 产品定位与供电'), '⑧ 再点收起');
// apply 自动展开
T.state.product.proOpen = false;
T.app.productApply();
ok(T.state.product.proOpen===true, '⑧ productApply 后工程区自动展开');
// ⑨ 向导新增: 供电/产量/成本推导
T.state.req.power='usb'; T.state.req.volume='proto'; T.state.req.cost='';
T.state.product = {dtype:'', power:'battery', lifespan:'', useHours:'', standby:'', net:[], size:'', env:'', volume:'mass', users:[], senses:[], cost:'88'};
const d9 = T.deriveProduct(T.state.product, T.state.req);
ok(d9.some(x=>x.field==='power'&&x.val==='battery'&&x.layer==='L0'), '⑨ 向导供电→power=battery(L0)');
ok(d9.some(x=>x.field==='volume'&&x.val==='mass'), '⑨ 向导产量→volume=mass');
ok(d9.some(x=>x.field==='cost'&&x.val==='88'), '⑨ 向导成本→cost=88');
// ④ 毒档 product 矫正
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒', product:{dtype:{evil:1}, senses:[{},'listen','hack_sense',42,'listen'], standby:[], net:{hack:1}, users:'child'}, req:{power:'usb'}, agent:{peripherals:[],roadmap:{}}, snapshots:[], bomCustom:[], power:{}}));
const src2 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t2 = {get state(){return state;}};';
eval(src2);
const p2 = global.__t2.state.product;
ok(typeof p2.dtype==='string' && p2.dtype==='', '④ 毒档dtype对象→重置空串');
ok(JSON.stringify(p2.net)===JSON.stringify([]), '④ 毒档net对象→空数组');
ok(JSON.stringify(p2.users)===JSON.stringify(['child']), '④ 旧版users单选字符串child→[child]数组(向后兼容)');
ok(JSON.stringify(p2.senses)===JSON.stringify(['listen']), '④ 毒档senses→仅留合法listen(去重滤非法)');

// ⑦ 多选: wifi+4g → 4G主链路+多模提示; child+elderly → 两条人群约束
T.state.req.wireless = 'none';   // 清③b残留(推导只显示变更项)
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', net:['wifi','4g'], size:'', env:'', users:['child','elderly'], senses:[]};
const d7 = T.deriveProduct(T.state.product, T.state.req);
ok(d7.some(x=>x.field==='wireless'&&x.val==='4g'), '⑦ wifi+4g多选→wireless=4g(模块类占槽位)');
ok(d7.some(x=>x.field==='_note'&&String(x.val).includes('多模联网')), '⑦ 多模提示: WiFi/BLE由主控自带');
const u7 = d7.filter(x=>x.field==='_note' && String(x.val).match(/儿童产品|适老化/));
ok(u7.length===2, '⑦ child+elderly双人群→2条约束(实际'+u7.length+')');
T.state.product = {dtype:'', lifespan:'', useHours:'', standby:'', net:['wifi','ble'], size:'', env:'', users:[], senses:[]};
const d7b = T.deriveProduct(T.state.product, T.state.req);
ok(d7b.some(x=>x.field==='wireless'&&x.val==='wifi_bt'), '⑦ wifi+ble→wifi_bt(一颗ESP32全带)');
ok(!d7b.some(x=>x.field==='_note'&&String(x.val).includes('多模')), '⑦ wifi+ble同源无多模提示');

// ⑤ 持久化往返
T.state.product = {dtype:'handheld', lifespan:'3-5', useHours:'2', standby:'7', net:['ble'], size:'pocket', env:'indoor', users:['adult'], senses:['motion','pir']};
global.localStorage.setItem('hwsel-v1', JSON.stringify(T.state));
const src3 = fs.readFileSync('/tmp/hwsel_check.js','utf-8') + '\nglobal.__t3 = {get state(){return state;}};';
eval(src3);
const round = global.__t3.state.product;
ok(round.dtype==='handheld' && round.net.join()==='ble' && round.senses.join()==='motion,pir' && round.proOpen===false && round.power==='' && round.cost==='', '⑤ product 往返保真(migrate补齐 power/volume/cost/proOpen 键)');

// ⑥ 页2渲染不崩 + 向导卡在顶部
let crashed='';
try { T.app.goto(1); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && elems['main'].innerHTML.includes('产品定义向导'), '⑥ 页2渲染含向导卡'+(crashed?' → '+crashed:''));
try { T.app.goto(1); } catch(e){ crashed = e.message.split('\n')[0]; }
ok(!crashed && elems['main'].innerHTML.includes('产品定义向导'), '⑥ 页2渲染含向导卡'+(crashed?' → '+crashed:''));
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
