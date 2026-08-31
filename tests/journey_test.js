const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.setTimeout = fn=>0;
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
global.localStorage = { _s:{}, getItem(){return null;}, setItem(){}, removeItem(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc:buildManifestDoc, buildArtifacts:buildArtifacts};';
eval(src);
const T = global.__t;
const steps = ['walk10','req-th','req-usb','goto2','pExample','doc','arts','serialize'];
try {
  for(let i=0;i<10;i++){ T.app.goto(i); } console.log('walk10 OK');
  T.app.req('funcs','th'); console.log('req-th OK');
  T.app.req('power','usb'); console.log('req-usb OK');
  T.app.goto(2); console.log('goto2 OK, slots=', T.state.slots.length);
  T.app.pExample(); console.log('pExample OK');
  const doc = T.buildManifestDoc(); console.log('doc OK', doc.peripherals.length);
  const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200}); console.log('arts OK', Object.keys(arts).length);
  JSON.stringify(T.state); console.log('serialize OK');
} catch(e){ console.log('崩:', e.message.split('\n')[0], '|', (e.stack.split('\n')[1]||'').trim().slice(0,80)); }
