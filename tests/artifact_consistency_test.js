// artifact_consistency_test.js — 生成物一致性审查回归:
//   ① 文件名引用: zip 条目/README/报告/提示词/代码生成页 引用的文件名与实际 ASCII 名一致（含 renderCodegen 步骤4️⃣与按钮 title 不再硬编码 manifest.json）
//   ② MCU/供电上下文: manifest.device ↔ firmware_prompt.md ↔ 设计报告 同一口径（deviceMcuLine 单一出处；未选主控时口径也一致）
//   ③ 报告 §6 测试统计 = 实际生成的 test_injection.py 逐条计数（testInjectionStats 同源），并用真实 Python 跑测试按名称分类复核
//   ④ 未评估外设说明: manifest(evaluated/permission) ↔ prompt ↔ 报告 ↔ README 四处同口径（B 类保守处理）；无未评估时不出提示
//   ⑤ README 使用步骤: 5 分钟跑通/接真实硬件步骤与产物事实一致（loopback 纯标准库可跑——真实 python3 无 mcp 环境复验）
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return null;}, setItem(){}, removeItem(){} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.alert = () => {}; global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
const cp = require('child_process');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, buildManifestDoc, buildArtifacts, buildTestPy, buildReportMd, buildPromptMd, buildReadmeMd, testInjectionStats, manifestFileName, reportFileName, deviceMcuLine, clsEff};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;} else {fail++; console.log('✗ FAIL:', n);} };

const CFG = {port:'/dev/cu.usbserial-ACX', baud:115200};
function writePkg(arts, dir){
  fs.rmSync(dir, {recursive:true, force:true});
  fs.mkdirSync(dir, {recursive:true});
  Object.keys(arts).forEach(k=>fs.writeFileSync(dir+'/'+arts[k].file, arts[k].text, 'utf-8'));
}
/* 报告 §6 统计表解析 → {类型: 用例数} */
function parseReportStats(report){
  const sec = report.split('## 6. 验证清单')[1] || '';
  const body = sec.split('### 本地验证')[0] || sec;
  const map = {};
  body.split('\n').forEach(line=>{
    const m = /^\| (.+?) \| (\*{0,2})(\d+)\2 \|/.exec(line.trim());
    if(m) map[m[1].replace(/\*/g,'').trim()] = parseInt(m[3]);
  });
  return map;
}
/* 真实 Python 跑 test_injection.py，按 PASS 行名称归类（名称由 buildTestPy 生成，与报告行同源映射） */
function runPythonStats(dir){
  const out = cp.execFileSync('python3', ['test_injection.py'], {cwd:dir}).toString();
  const total = (out.match(/通过 (\d+)\/(\d+)/)||[])[1];
  const cnt = {range:0, state:0, rate:0, mutex:0, readonly:0, whitelist:0, unknown:0, ok:0};
  out.split('\n').filter(l=>/^PASS /.test(l)).forEach(l=>{
    const name = l.slice(5);
    if(/→ RANGE/.test(name)) cnt.range++;
    else if(/→ RATE/.test(name)) cnt.rate++;
    else if(/→ MUTEX/.test(name)) cnt.mutex++;
    else if(/红线/.test(name)) cnt.readonly++;                       // READONLY(红线) / UNKNOWN(白名单,红线)
    else if(/→ UNKNOWN\(白名单\)/.test(name)) cnt.whitelist++;
    else if(/→ STATE/.test(name) || /@状态/.test(name)) cnt.state++; // state_guard 名称无 '→ STATE' 后缀, 以 '@状态' 兜底
    else if(/^未知外设/.test(name)) cnt.unknown++;
    else cnt.ok++;                                                    // 正常值放行 + 遥测读取
  });
  return {total: parseInt(total), cnt, lines: out.split('\n').filter(l=>/^PASS /.test(l)).length};
}
function cmpStats(tag, report, stats, py){
  const rs = parseReportStats(report);
  ok(rs['参数越界']+rs['缺必传参数']===py.cnt.range, tag+' 报告 参数越界+缺必传参数('+rs['参数越界']+'+'+rs['缺必传参数']+')=实际 RANGE('+py.cnt.range+')');
  ok((rs['状态/条件违规']||0)===py.cnt.state, tag+' 报告 状态/条件违规('+rs['状态/条件违规']+')=实际 STATE('+py.cnt.state+')');
  ok((rs['超速调用']||0)===py.cnt.rate, tag+' 报告 超速调用('+rs['超速调用']+')=实际 RATE('+py.cnt.rate+')');
  ok((rs['互斥违规']||0)===py.cnt.mutex, tag+' 报告 互斥违规('+rs['互斥违规']+')=实际 MUTEX('+py.cnt.mutex+')');
  ok((rs['C 类红线（写/清单外）']||0)===py.cnt.readonly, tag+' 报告 C类红线('+rs['C 类红线（写/清单外）']+')=实际红线('+py.cnt.readonly+')');
  ok((rs['正常路径+遥测']||0)===py.cnt.ok, tag+' 报告 正常路径+遥测('+rs['正常路径+遥测']+')=实际放行('+py.cnt.ok+')');
  ok((rs['清单外过程（每外设 1 条）']||0)===py.cnt.whitelist, tag+' 报告 清单外('+rs['清单外过程（每外设 1 条）']+')=实际白名单('+py.cnt.whitelist+')');
  ok((rs['未知外设']||0)===py.cnt.unknown, tag+' 报告 未知外设('+rs['未知外设']+')=实际('+py.cnt.unknown+')');
  ok((rs['合计']||0)===py.total && py.total===py.lines, tag+' 报告 合计('+rs['合计']+')=Python 通过总数('+py.total+'/'+py.lines+')');
  const s = stats, sum = s.rangeParam+s.rangeMissing+s.state+s.rate+s.mutex+s.readonly+s.ok+s.whitelist+s.deviceUnknown;
  ok(sum===py.total, tag+' testInjectionStats 合计('+sum+')=实际用例('+py.total+')');
  ok(s.rangeParam+s.rangeMissing===py.cnt.range && s.state===py.cnt.state && s.rate===py.cnt.rate && s.mutex===py.cnt.mutex
     && s.readonly===py.cnt.readonly && s.ok===py.cnt.ok && s.whitelist===py.cnt.whitelist && s.deviceUnknown===py.cnt.unknown,
     tag+' testInjectionStats 分类逐项=实际分类');
}
function cmpMcuPower(tag, doc, prompt, report){
  const mcuCell = /^\| 目标主控 \| (.+?) \|$/m.exec(report);
  const mcuPrompt = /^- 目标主控: (.+)$/m.exec(prompt);
  ok(!!mcuCell && !!mcuPrompt && mcuCell[1]===mcuPrompt[1] && mcuCell[1]===T.deviceMcuLine(doc.device),
     tag+' 目标主控: 报告/提示词/manifest 同一口径 ('+(mcuCell?mcuCell[1]:'缺失')+')');
  const pwrCell = /^\| 供电方式 \| (.+?) \|$/m.exec(report);
  const pwrPrompt = /^- 供电: (.+)$/m.exec(prompt);
  ok(!!pwrCell && !!pwrPrompt && pwrCell[1]===pwrPrompt[1] && pwrCell[1]===doc.device.power,
     tag+' 供电: 报告/提示词/manifest 同一口径 ('+(pwrCell?pwrCell[1]:'缺失')+')');
}

/* ---------- 场景 1: 标准示例项目（A/B/C 齐全, C 类带参数无写过程）+ 选定主控 ---------- */
T.state.name = '一致性检查设备';
T.app.pExample();
T.app.pick('mcu','esp32s3');
const doc = T.buildManifestDoc();
const arts = T.buildArtifacts(doc, CFG);
const names = Object.keys(arts).map(k=>arts[k].file);
const nameSet = new Set(names);
ok(names.every(n=>/^[A-Za-z0-9._-]+$/.test(n)), '① zip 条目名全 ASCII: '+names.join(', '));
ok(arts.prompt.text.includes('`'+arts.manifest.file+'`') && arts.prompt.text.includes('`'+arts.report.file+'`'), '① prompt 引用实际 manifest/报告文件名');
ok(['safety_kernel.py','mcp_server.py','test_injection.py'].every(f=>arts.prompt.text.includes(f)), '① prompt 引用的 py 文件均在包内');
(arts.report.text.match(/`([^`]+)`/g)||[]).map(s=>s.slice(1,-1)).forEach(ref=>{
  if(/^[\w.-]+$/.test(ref) && /\.(py|json|md)$/.test(ref)) ok(nameSet.has(ref), '① 报告引用的文件在包内: '+ref);
});
(arts.readme.text.match(/`([^`]+)`/g)||[]).map(s=>s.slice(1,-1)).forEach(ref=>{
  if(/^[\w.-]+$/.test(ref) && /\.(py|json|md)$/.test(ref) && ref!=='README.md') ok(nameSet.has(ref), '① README 引用的文件在包内: '+ref);
});
ok(!arts.readme.text.includes('claude_mcp_注册片段.json') && !arts.readme.text.includes('_设计报告.md'), '① README 无旧中文名残留');
ok(names.filter(n=>n!=='README.md').every(n=>arts.readme.text.includes(n)), '① README 文件说明表覆盖全部产物');
ok(arts.report.text.includes('`README.md`'), '① 报告产物清单含 README.md');

T.app.goto(8);
const html = elems['main'].innerHTML;
ok(!html.includes('+ manifest.json 发给 Claude Code') && html.includes('+ '+arts.manifest.file+' 发给 Claude Code'), '① 使用步骤4️⃣ 引用实际 manifest 文件名');
ok(!html.includes('title="firmware_prompt.md + manifest.json') && html.includes('title="firmware_prompt.md + '+arts.manifest.file), '① 复制上下文按钮 title 引用实际文件名');
ok(!/外设统计<\/div><div>A 类 0 ｜ B 类 0 ｜ C 类 0/.test(html), '① 外设统计不再是恒 0 死代码');
ok(html.includes('A 类 1 ｜ B 类 1 ｜ C 类 1'), '① 外设统计真实计数 A1/B1/C1');

cmpMcuPower('② ', doc, arts.prompt.text, arts.report.text);
ok(doc.device.mcu==='ESP32-S3-WROOM-1-N8R2', '② manifest.device.mcu 已选定');
ok(!arts.report.text.includes('未完成三问评估') && !arts.readme.text.includes('未完成三问评估'), '④ 无未评估外设时报告/README 不出保守处理提示');

const py1 = (writePkg(arts, '/tmp/artifact_consistency'), runPythonStats('/tmp/artifact_consistency'));
cmpStats('③[标准示例]', arts.report.text, T.testInjectionStats(doc), py1);
ok(/^check\(/m.test(T.buildTestPy(doc)) && T.buildTestPy(doc).split('\n').filter(l=>/^check\(/.test(l)).length===py1.total, '③ 生成文本 check( 行数=Python 用例总数');

/* ---------- 场景 2: 边界形状 — C 类带写过程(READONLY)、state_guard 全状态放行(跳过)、value_guard 范围内无违规值(跳过)、未评估外设、无参数外设 ---------- */
T.state.agent.peripherals.push(
  {id:'gas_valve', name:'燃气阀', override:'C', answers:{reversible:'no',timescale:'us',observable:'partial'},
   states:['closed','open'], params:[{name:'level', type:'u32', min:0, max:100, unit:'%', proc:'shut_off'}],
   procedures:['shut_off','get_status'], rules:[], constraints:['只能本地旋钮操作'], interlocks:['机械阀位限位'], telemetry:['pos'], hw:[]},
  {id:'fan_unit', name:'风扇', override:'', answers:{reversible:'yes',timescale:'s',observable:'full'},
   states:['off','on'], params:[{name:'rpm', type:'u32', min:100, max:5000, unit:'rpm', proc:'set_rpm'}],
   procedures:['set_rpm'], rules:[{type:'state_guard', proc:'set_rpm', allowed:['off','on']},
     {type:'value_guard', proc:'set_rpm', param:'rpm', op:'>', limit:5000, requires_state:'off'}],
   constraints:[], interlocks:[], telemetry:['rpm'], hw:[]},
  {id:'mystery_dev', name:'未评估外设', override:'', answers:null,
   states:['idle'], params:[], procedures:['ping'], rules:[], constraints:[], interlocks:[], telemetry:[], hw:[]}
);
const doc2 = T.buildManifestDoc();
const arts2 = T.buildArtifacts(doc2, CFG);
const g = doc2.peripherals.find(p=>p.id==='gas_valve');
const m = doc2.peripherals.find(p=>p.id==='mystery_dev');
ok(g && g.class==='C' && m && m.evaluated===false && m.class==='B' && /未评估/.test(m.permission), '④ manifest: C 类保留 + 未评估归 B 且注明');
ok(arts2.prompt.text.includes('未完成三问评估') && arts2.prompt.text.includes('未评估外设') && arts2.prompt.text.includes('B 类保守处理'), '④ prompt 未评估说明');
ok(arts2.report.text.includes('未完成三问评估') && arts2.report.text.includes('未评估外设（mystery_dev）') && /B \*\*类保守处理|B 类保守处理/.test(arts2.report.text), '④ 报告未评估说明（与 prompt 同口径）');
ok(arts2.readme.text.includes('未完成三问评估') && arts2.readme.text.includes('未评估外设') && arts2.readme.text.includes('B 类保守处理'), '④ README 未评估说明');
ok(arts2.readme.text.includes('计入上面的 B 类数量'), '④ README 分级计数口径含未评估说明');
ok(arts2.report.text.includes('READONLY'), '③ 场景2 C 类带写过程 → 报告含 READONLY 红线行');

const py2 = (writePkg(arts2, '/tmp/artifact_consistency'), runPythonStats('/tmp/artifact_consistency'));
cmpStats('③[边界形状]', arts2.report.text, T.testInjectionStats(doc2), py2);
ok(py2.cnt.readonly>=2, '③ 边界形状: 红线用例含 READONLY 与 UNKNOWN 两条路径 ('+py2.cnt.readonly+')');
ok(arts2.prompt.text.includes('`'+arts2.manifest.file+'`') && arts2.prompt.text.includes('`'+arts2.report.file+'`'), '① 场景2 prompt 文件名引用仍一致');

/* ---------- 场景 3: 未选主控 → 提示词/报告同一兜底口径 ---------- */
const mcuSlot = T.state.slots.find(s=>s.key==='mcu');
mcuSlot.skip = true;
const doc3 = T.buildManifestDoc();
const arts3 = T.buildArtifacts(doc3, CFG);
ok(!doc3.device.mcu, '③ 未选主控 → manifest.device.mcu 为空');
cmpMcuPower('③未选主控 ', doc3, arts3.prompt.text, arts3.report.text);
ok(arts3.prompt.text.includes('以实际板子为准') && arts3.report.text.includes('以实际板子为准'), '③ 未选主控兜底口径一致');
mcuSlot.skip = false;

/* ---------- ⑤ README 使用步骤事实校准 + 真实环境复验 ---------- */
const rd = arts2.readme.text;
ok(rd.includes('python3 loopback_demo.py') && rd.includes('python3 test_injection.py'), '⑤ README 5分钟跑通步骤');
ok(rd.includes('只需 Python 3.8+ 标准库') && !rd.includes('报缺 `mcp` 包'), '⑤ README 排错已校准（loopback 纯标准库，不再谎称报缺 mcp）');
ok(rd.includes('pip install mcp pyserial'), '⑤ README 保留真实硬件/直接运行场景的依赖说明');
ok(rd.includes('串口参数在') && rd.includes('`mcp_server.py` 头部') && rd.includes('/dev/cu.usbserial-ACX @ 115200'), '⑤ README 串口参数与 cfg 一致');
ok(rd.includes(arts2.manifest.file), '⑤ README 接硬件步骤引用实际 manifest 文件名');
const loopOut = cp.execFileSync('python3', ['loopback_demo.py'], {cwd:'/tmp/artifact_consistency'}).toString();
ok(/通过 \d+\/\d+/.test(loopOut) && !/FAIL /.test(loopOut), '⑤ 真实 python3(无 mcp 包): loopback_demo.py 100% PASS（README 步骤可复现）');
const injOut = cp.execFileSync('python3', ['test_injection.py'], {cwd:'/tmp/artifact_consistency'}).toString();
ok(!/FAIL /.test(injOut) && /通过 (\d+)\/\1/.test(injOut), '⑤ 真实 python3: test_injection.py 全部通过');

console.log('\n=== artifact_consistency: 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail>0?1:0);
