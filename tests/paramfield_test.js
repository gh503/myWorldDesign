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
global.localStorage.setItem('hwsel-v1', JSON.stringify({name:'毒param', req:{power:'usb'},
  agent:{peripherals:[{id:'ntc', name:'NTC', override:'', answers:{},
    states:[{name:'idle'}],
    params:[{name:'sample_hz', type:42, min:{a:1}, max:[10], step:'x', unit:{evil:1}},
            {name:'ok_p', type:'num', min:1, max:10, step:1, unit:'Hz'}],
    procedures:[{name:'read_temp', code:{evil:1}}, {name:'go', code:'ok'}],
    rules:[], constraints:[], interlocks:[],
    telemetry:['temp'], hw:[]}], roadmap:{}},
  snapshots:[], bomCustom:[], power:{duty:{}, actOv:{}, batteryMah:2000, loadA:1, tempRise:15}}));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
const p = T.state.agent.peripherals[0];
ok(p.params[0].min===0 && p.params[0].step===0 && p.params[0].type==='num' && p.params[0].unit==='', '① 毒参数字段归位(min/max/step数值, type/unit串)');
ok(p.params[1].min===1 && p.params[1].unit==='Hz', '② 合法参数零误伤');
ok(p.procedures.every(x=>typeof x.code==='string'), '① 毒code对象归空串');
ok(p.telemetry.length===1 && p.telemetry[0]==='temp', '① telemetry字符串语义保留');
let bad=[];
for(let i=0;i<10;i++){ let c=''; try{ T.app.goto(i); }catch(e){ c=e.message.split('\n')[0].slice(0,40); } if(c) bad.push((i+1)+':'+c); }
ok(bad.length===0, '③ 10页渲染 OK');
const arts = T.buildArtifacts(T.buildManifestDoc(), {port:'/dev/x', baud:115200});
const kern = Object.values(arts).find(a=>a.file.includes('safety_kernel'));
ok(!kern.text.includes('[object'), '④ kernel 无 [object Object] 污染');
ok(kern.text.includes('temp'), '④ 遥测名正确进 docstring');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
