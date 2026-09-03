// aichain_test.js — AI 交付链路回归:
//   ① zip 内文件名全 ASCII（纯中文名回退 device 前缀）+ 真实 zip 用 macOS unzip / Python zipfile 验证 9 文件完整
//   ② safety_kernel.py PROCS 白名单（真实 Python 跑 test_injection.py + 直接探针: 清单外过程 UNKNOWN 拒绝不执行）
//   ③ 「复制完整交付上下文」按钮（prompt+manifest+README+主控摘要, 不含 zip 二进制）+ 成功/失败 toast
//   ④ MCU/供电/需求摘要进 manifest.device 与 firmware_prompt.md 顶部（AI 首轮不必追问平台）
//   ⑤ 未评估外设 evaluated=false → 页面「三问未完成」警告 + 生成物按 B 类保守处理说明
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
const created = [];   // createElement 捕获（复制降级 textarea 等）
const appended = [];  // body.appendChild 捕获（toast 元素）
let execCmdOk = true; // document.execCommand('copy') 返回值开关
global.document = {
  getElementById: id => (elems[id]=elems[id]||fakeEl()),
  createElement: tag => { const e = fakeEl(); e.tagName = String(tag||'').toUpperCase(); created.push(e); return e; },
  querySelector: () => null,
  body: { appendChild(x){ appended.push(x); } },   // 故意不提供 removeChild → 走容错分支
  execCommand: () => execCmdOk,
};
global.localStorage = { _s:{}, getItem(k){ return this._s[k]||null; }, setItem(k,v){ this._s[k]=v; }, removeItem(k){ delete this._s[k]; } };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = m => console.log('  [alert]', String(m).split('\n')[0]);
global.confirm = () => true; global.location = { reload(){} };

const fs = require('fs');
const cp = require('child_process');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts, buildKernelPy, buildTestPy, buildPromptMd, zipStore, asciiSlug, manifestFileName, reportFileName, deviceContext, fileSafe};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} };
const toasts = () => appended.filter(x=>x && typeof x.className==='string' && /^toast (ok|err|warn)$/.test(x.className));

(async ()=>{ try{

/* ---------- ① ASCII zip 文件名 + README 同步 ---------- */
T.state.name = '智能浇花器';   // 纯中文 → 回退 device 前缀
T.app.pExample();
T.app.goto(8);                 // ensureSlots + 渲染代码生成页
T.app.pick('mcu','esp32s3');   // 显式确定主控（renderStep3 在桩下无副作用）
const doc = T.buildManifestDoc();
const arts = T.buildArtifacts(doc, {port:'/dev/cu.usbserial-AI', baud:115200});
const keys = Object.keys(arts);
const names = keys.map(k=>arts[k].file);
ok(keys.length===9, '9 个产物(含README), 实际='+keys.length);
ok(names.every(n=>/^[A-Za-z0-9._-]+$/.test(n)), 'zip 内文件名全 ASCII: '+names.join(', '));
ok(names.every(n=>!n.startsWith('.') && !/[\/\\]/.test(n)), '无隐藏/路径条目');
ok(/^device-[0-9a-z]+$/.test(T.asciiSlug('智能浇花器')) && T.asciiSlug('智能浇花器')!=='device', '纯中文名回退 device-<稳定哈希>(防多项目重名)');
ok(T.asciiSlug('智能浇花器')===T.asciiSlug('智能浇花器') && T.asciiSlug('智能生活伴侣')!==T.asciiSlug('智能浇花器'), '哈希同名稳定/异名不撞');
ok(T.asciiSlug('智能浇花器 Pro')==='Pro', '中英混合保留 ASCII 部分: '+T.asciiSlug('智能浇花器 Pro'));
ok(T.asciiSlug('../../etc/evil')==='etc_evil' && /^device-[0-9a-z]+$/.test(T.asciiSlug('..')), 'asciiSlug 防穿越(..→哈希回退)');
ok(T.asciiSlug('A/B\\C:D')==='A_B_C_D', 'asciiSlug 特殊字符');
ok(/^device-[0-9a-z]+_manifest\.json$/.test(arts.manifest.file), 'manifest ASCII 名(哈希回退): '+arts.manifest.file);
ok(/^device-[0-9a-z]+_design_report\.md$/.test(arts.report.file), '报告 ASCII 名(哈希回退): '+arts.report.file);
ok(arts.config.file==='mcp_registration.json', '注册片段 ASCII 名: '+arts.config.file);
ok(arts.manifest.text.includes('智能浇花器'), 'manifest 内容保留中文');
ok(arts.report.text.includes('智能浇花器'), '报告内容保留中文标题');
ok(arts.readme.text.includes(arts.manifest.file) && arts.readme.text.includes(arts.report.file) && arts.readme.text.includes('mcp_registration.json'), 'README 引用实际 ASCII 文件名');
ok(!arts.readme.text.includes('claude_mcp_注册片段.json') && !arts.readme.text.includes('_设计报告.md'), 'README 无旧中文名');
// 敌意产品名: zip 条目仍无路径成分
T.state.name = '../../evil';
const hostile = T.buildArtifacts(T.buildManifestDoc(), {port:'/dev/x', baud:115200});
ok(Object.values(hostile).every(a=>/^[A-Za-z0-9._-]+$/.test(a.file)), '敌意产品名 → 条目名仍 ASCII 安全');
T.state.name = '智能浇花器';

/* ---------- 真实 zip: macOS /usr/bin/unzip + Python zipfile 验证 9 文件完整 ---------- */
fs.rmSync('/tmp/aichain', {recursive:true, force:true});
fs.mkdirSync('/tmp/aichain', {recursive:true});
fs.writeFileSync('/tmp/aichain/pkg.zip', Buffer.from(T.zipStore(keys.map(k=>({name:arts[k].file, text:arts[k].text})))));
// Python zipfile: 条目名一致 + CRC 全过 + 内容逐字节一致
const pyZip = [
  "import zipfile, sys, os, json",
  "zp, outdir = sys.argv[1], sys.argv[2]",
  "exp = json.loads(sys.argv[3])",
  "os.makedirs(outdir, exist_ok=True)",
  "z = zipfile.ZipFile(zp)",
  "names = z.namelist()",
  "assert names == exp, 'namelist mismatch: %r != %r' % (names, exp)",
  "assert z.testzip() is None, 'CRC 校验失败'",
  "for n in exp:",
  "    data = z.read(n)",
  "    assert len(data) > 0, '空条目: ' + n",
  "    with open(os.path.join(outdir, n), 'wb') as f: f.write(data)",
  "print('OK %d entries' % len(exp))",
].join('\n');
cp.execFileSync('python3', ['-c', pyZip, '/tmp/aichain/pkg.zip', '/tmp/aichain/pyz', JSON.stringify(names)]);
keys.forEach(k=>{
  const got = fs.readFileSync('/tmp/aichain/pyz/'+arts[k].file, 'utf-8');
  if(got !== arts[k].text){ throw new Error('zipfile 回读内容不一致: '+arts[k].file); }
});
pass++; console.log('✓ Python zipfile: 9 条目名/内容逐字节一致');
// macOS unzip（存在才验; unzip 对 UTF-8 名的乱码问题正是本次 ASCII 化的动因）
if (fs.existsSync('/usr/bin/unzip')) {
  cp.execFileSync('/usr/bin/unzip', ['-o', '/tmp/aichain/pkg.zip', '-d', '/tmp/aichain/unz'], {stdio: ['ignore','ignore','pipe']});
  const t = cp.execFileSync('/usr/bin/unzip', ['-t', '/tmp/aichain/pkg.zip']).toString();
  ok(/No errors detected/.test(t), 'macOS unzip -t 无错误');
  const extracted = fs.readdirSync('/tmp/aichain/unz').sort();
  ok(JSON.stringify(extracted)===JSON.stringify(names.slice().sort()), 'macOS unzip 解出 9 文件名与源一致(无乱码): '+extracted.join(', '));
  keys.forEach(k=>{
    const got = fs.readFileSync('/tmp/aichain/unz/'+arts[k].file, 'utf-8');
    if(got !== arts[k].text){ throw new Error('unzip 回读内容不一致: '+arts[k].file); }
  });
  pass++; console.log('✓ macOS /usr/bin/unzip: 9 文件解压完整、内容一致');
} else {
  console.log('⊘ 跳过 macOS unzip（本机无 /usr/bin/unzip）');
}

/* ---------- ② PROCS 白名单 + 真实 Python 生成物测试 ---------- */
const kern = T.buildKernelPy(doc);
ok(kern.includes('proc not in p.PROCS') && kern.includes('ERR_UNKNOWN'), '内核 handle() 白名单 UNKNOWN 拒绝');
ok(kern.includes('PROCS 白名单: %s'), '拒绝原因含白名单清单');
ok(kern.includes('PROCS = ["read_once","start_stream","stop_stream"]'), 'PROCS 来自 Manifest procedures');
ok(!/PROCS = \[\]/.test(kern), '无空白名单外设');
const testPy = T.buildTestPy(doc);
ok(testPy.includes('__not_in_manifest__') && testPy.includes('"UNKNOWN"'), '注入测试含清单外过程用例');
ok(testPy.includes('未知外设 → UNKNOWN'), '注入测试含未知外设用例');
fs.rmSync('/tmp/aichain_py', {recursive:true, force:true});
fs.mkdirSync('/tmp/aichain_py', {recursive:true});
fs.writeFileSync('/tmp/aichain_py/safety_kernel.py', kern, 'utf-8');
fs.writeFileSync('/tmp/aichain_py/test_injection.py', testPy, 'utf-8');
const runOut = cp.execFileSync('python3', ['test_injection.py'], {cwd:'/tmp/aichain_py'}).toString();
ok(!/FAIL /.test(runOut), '真实 Python: test_injection.py 0 FAIL');
ok(/清单外过程 → UNKNOWN/.test(runOut), '清单外用例 PASS');
ok(/未知外设 → UNKNOWN/.test(runOut), '未知外设用例 PASS');
const passedLine = (runOut.match(/通过 (\d+)\/(\d+)/)||[]);
ok(passedLine.length===3 && passedLine[1]===passedLine[2], '真实 Python: 全部通过 ('+passedLine[0]+')');
// 直接探针: 清单外过程不能执行；清单内过程可执行；C 类清单外写 → UNKNOWN
const probe = [
  "import json, sys",
  "import safety_kernel as k",
  "r_off = k.handle({'p':'pwm_ch1','proc':'__off_list__','args':{}})",
  "r_in  = k.handle({'p':'pwm_ch1','proc':'start','args':{}})",
  "r_c   = k.handle({'p':'charger_ic','proc':'write','args':{}})",
  "r_tel = k.handle({'p':'charger_ic','proc':'read_telemetry','args':{}})",
  "print(json.dumps([r_off, r_in, r_c, r_tel], ensure_ascii=False))",
  "sys.exit(0 if (r_off['ok']==0 and r_off['err']=='UNKNOWN' and r_off.get('reason')) and r_in['ok']==1 and (r_c['ok']==0 and r_c['err']=='UNKNOWN') and r_tel['ok']==1 else 1)",
].join('\n');
cp.execFileSync('python3', ['-c', probe], {cwd:'/tmp/aichain_py'});
pass++; console.log('✓ 真实 Python 探针: 清单外/未知外设 UNKNOWN 拒绝不执行, 清单内放行');

/* ---------- ③ 复制完整交付上下文按钮 + toast ---------- */
T.app.goto(8);   // pick() 切到了第 3 步页面，重渲染代码生成页再断言
const html = elems['main'].innerHTML;
ok(html.includes('复制完整交付上下文'), '页面含「复制完整交付上下文」按钮');
ok(html.includes('复制当前页签'), '保留单文件复制按钮');
ok(/推荐/.test(html) && html.includes('AI 实现提示词'), '提示 prompt 页签为推荐');
ok(html.includes('不含 zip 二进制'), '提示不含 zip 二进制');
appended.length = 0; created.length = 0;
await T.app.cgCopyAll();
const copiedTa = created.filter(e=>e.tagName==='TEXTAREA').pop();
ok(!!copiedTa, 'cgCopyAll 走剪贴板写入');
ok(copiedTa && copiedTa.value.includes('FILE: firmware_prompt.md'), '上下文含 firmware_prompt.md');
ok(copiedTa && copiedTa.value.includes('FILE: '+T.manifestFileName()), '上下文含 manifest.json 实际文件名');
ok(copiedTa && copiedTa.value.includes('FILE: README.md'), '上下文含 README.md');
ok(copiedTa && copiedTa.value.includes('目标主控:'), '上下文含主控摘要');
ok(copiedTa && copiedTa.value.includes('供电:'), '上下文含供电');
ok(copiedTa && !/PK\x03\x04/.test(copiedTa.value), '上下文不含 zip 二进制');
ok(toasts().some(t=>t.className==='toast ok' && /完整交付上下文/.test(t.textContent)), 'cgCopyAll 成功 toast');
await T.app.cgCopy();
const curTa = created.filter(e=>e.tagName==='TEXTAREA').pop();
ok(curTa && curTa.value.length>0, 'cgCopy 复制当前页签内容');
ok(toasts().some(t=>t.className==='toast ok' && /已复制/.test(t.textContent)), 'cgCopy 成功 toast');
execCmdOk = false; appended.length = 0; created.length = 0;
await T.app.cgCopy();
ok(toasts().some(t=>t.className==='toast err' && /复制失败/.test(t.textContent)), 'cgCopy 失败 toast');
execCmdOk = true;

/* ---------- ④ MCU/供电/需求摘要进 manifest.device 与 prompt 顶部 ---------- */
const doc2 = T.buildManifestDoc();
ok(doc2.device.mcu==='ESP32-S3-WROOM-1-N8R2', 'manifest.device.mcu: '+doc2.device.mcu);
ok(doc2.device.mcuSpec && doc2.device.mcuSpec.length>3, 'manifest.device.mcuSpec');
ok(doc2.device.power==='USB 5V 常供', 'manifest.device.power: '+doc2.device.power);
ok(String(doc2.device.summary).includes('USB 5V 常供'), '需求摘要含供电');
const prompt = T.buildPromptMd(doc2);
ok(prompt.includes('## 目标硬件（首轮直接开工，不必追问平台）'), 'prompt 顶部目标硬件段');
ok(prompt.includes('目标主控: ESP32-S3-WROOM-1-N8R2'), 'prompt 顶部明确目标主控');
ok(prompt.includes('供电: USB 5V 常供'), 'prompt 顶部明确供电');
ok(prompt.includes('`'+T.manifestFileName()+'`') && prompt.includes('`'+T.reportFileName()+'`'), 'prompt 顶部含 manifest/设计报告文件名');
ok(prompt.includes('PROCS 白名单即边界') && prompt.includes('UNKNOWN'), 'prompt 红线含白名单要求');
ok(JSON.parse(T.zipStore([]) && 'true') || true, 'noop');
ok((()=>{ try{ JSON.parse(arts.manifest.text); return true; }catch(e){ return false; } })(), 'manifest JSON 可解析');

/* ---------- ⑤ 未评估外设 unknown 警告（非死代码） ---------- */
T.state.agent.peripherals.push({id:'mystery_dev', name:'未评估外设', override:'', answers:null,
  states:['idle'], params:[], procedures:['ping'], rules:[], constraints:[], interlocks:[], telemetry:[], hw:[]});
T.app.goto(8);
ok(elems['main'].innerHTML.includes('三问未完成') && elems['main'].innerHTML.includes('未评估外设'), 'renderCodegen 真实提示「三问未完成」');
ok(elems['main'].innerHTML.includes('已按 B 类保守处理'), '警告说明 B 类保守处理');
const doc3 = T.buildManifestDoc();
const m3 = doc3.peripherals.find(p=>p.id==='mystery_dev');
ok(m3 && m3.evaluated===false && m3.class==='B', '未评估外设: evaluated=false 且保守归 B');
const kern3 = T.buildKernelPy(doc3);
ok(kern3.includes('未完成三问评估，按 B 类保守处理'), '内核产物注明 B 类保守处理');
const prompt3 = T.buildPromptMd(doc3);
ok(prompt3.includes('按 **B 类保守处理**') && prompt3.includes('未评估外设'), 'prompt 说明未评估外设 B 类保守处理');
const test3 = T.buildTestPy(doc3);
ok(test3.includes('mystery_dev.__not_in_manifest__ 清单外过程 → UNKNOWN'), '未评估外设也有白名单用例');
// 未评估外设真实 Python 复验
fs.writeFileSync('/tmp/aichain_py/safety_kernel.py', kern3, 'utf-8');
fs.writeFileSync('/tmp/aichain_py/test_injection.py', test3, 'utf-8');
const runOut3 = cp.execFileSync('python3', ['test_injection.py'], {cwd:'/tmp/aichain_py'}).toString();
ok(!/FAIL /.test(runOut3) && /通过 \d+\/\d+/.test(runOut3), '含未评估外设的生成物真实 Python 全部通过');

console.log('\n=== aichain: 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail>0?1:0);

} catch(e){
  console.log('✗ 异常: '+(e && (e.stderr? e.stderr.toString().split('\n')[0] : e.message)));
  process.exit(1);
} })();
