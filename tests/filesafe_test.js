const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, fileSafe, buildManifestDoc, buildArtifacts};';
eval(src);
const T = global.__t;
let ok = true;
const cases = [['../../etc/evil','_.._etc_evil'], ['a/b\\c:d','a_b_c_d'], ['', 'device'], ['正常产品名', '正常产品名'], ['..', 'device']];
for(const [inp, exp] of cases){
  const got = T.fileSafe(inp);
  if(got !== exp){ console.log('✗ fileSafe('+JSON.stringify(inp)+') = '+got+', 期望 '+exp); ok = false; }
}
// zip 条目穿越：产品名带 ../
T.state.name = '../../evil';
T.app.pExample();
const doc = T.buildManifestDoc();
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
const badEntry = Object.keys(arts).map(k=>arts[k].file).filter(f=>f.includes('/')||f.includes('\\')||f.startsWith('.'));
if(badEntry.length){ console.log('✗ ZIP 条目仍含路径:', badEntry); ok = false; }
else console.log('① fileSafe 单测 ✓  ② ZIP 条目无穿越 ✓');
process.exit(ok?0:1);
