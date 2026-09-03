const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {state, app, buildManifestDoc, buildArtifacts, buildMcpCfgJson, crc32, zipStore};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
function ok(c,n){ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} }

// crc32 正确性（python 基准 "hello" = 0x3610A686）
ok(T.crc32(new TextEncoder().encode('hello'))===0x3610A686, 'crc32 基准值');

// zipStore 结构 + 中文文件名
const zip = T.zipStore([{name:'a.txt', text:'hello'},{name:'设计报告.md', text:'# 标题\n内容'}]);
ok(zip.length>22 && zip[0]===0x50 && zip[1]===0x4B, 'ZIP 魔数');
fs.writeFileSync('/tmp/test_zip.zip', Buffer.from(zip));

// 注册片段
T.app.pExample();
const doc = T.buildManifestDoc();
const cfg = JSON.parse(T.buildMcpCfgJson(doc));
ok(cfg.mcpServers && Object.keys(cfg.mcpServers).length===1, '注册片段结构');
const slug = Object.keys(cfg.mcpServers)[0];
ok(cfg.mcpServers[slug].command==='python3' && cfg.mcpServers[slug].args[0].includes('mcp_server.py'), '注册片段命令');

// 8 个产物
const arts = T.buildArtifacts(doc, {port:'/dev/x', baud:115200});
ok(Object.keys(arts).length===9, '9 个产物(含README)');
ok(arts.config.file==='mcp_registration.json', '注册片段产物(ASCII)');

// 全量打包（含 8 个产物）→ 写出供 python 校验
const fullZip = T.zipStore(Object.keys(arts).map(k=>({name:arts[k].file, text:arts[k].text})));
fs.writeFileSync('/tmp/test_artifacts.zip', Buffer.from(fullZip));

// cgZip 不抛异常
T.app.goto(8);
T.app.cgZip();
ok(true, 'cgZip 执行');
ok(elems['main'].innerHTML.includes('🗜 打包下载'), '页面含打包按钮');
ok(elems['main'].innerHTML.includes('claude_desktop_config.json'), '注册指引路径');
ok(elems['main'].innerHTML.includes('Claude 注册片段'), '注册片段 tab');

console.log(`\n=== 通过 ${pass} 项, 失败 ${fail} 项 ===`);
process.exit(fail>0?1:0);
