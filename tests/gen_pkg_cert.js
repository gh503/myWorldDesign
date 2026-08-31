// 发布认证用: 从零构造标准示例项目 → 9产物落盘 /tmp/rel_cert_pkg
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(){return null;}, setItem(){}, removeItem(){} };
const fs = require('fs');
const path = require('path');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(path.join(__dirname,'..',f),'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc:buildManifestDoc, buildArtifacts:buildArtifacts};';
eval(src);
const T = global.__t;
try {
  T.app.pExample();
  const doc = T.buildManifestDoc();
  const arts = T.buildArtifacts(doc, {port:'/dev/cu.usbserial-REL', baud:115200});
  fs.rmSync('/tmp/rel_cert_pkg', {recursive:true, force:true});
  fs.mkdirSync('/tmp/rel_cert_pkg', {recursive:true});
  Object.keys(arts).forEach(k=>fs.writeFileSync('/tmp/rel_cert_pkg/'+arts[k].file, arts[k].text));
  console.log('✓ 全新生成: 9 产物(含README) → /tmp/rel_cert_pkg (schema ' + doc.schema + ', 外设 ' + doc.peripherals.length + ')');
  process.exit(0);
} catch(e){ console.error('✗ 生成失败:', e.message.split('\n')[0]); process.exit(1); }
