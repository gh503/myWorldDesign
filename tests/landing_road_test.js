/* landing_road_test.js — 评审补盲回归: 控制架构页 ROADMAP 扩到 12 项含落地关键词 /
   代码生成页新增「产物之后怎么走（首项目）」紧凑卡 / 10 页全渲染不崩。
   依赖 /tmp/hwsel_check.js(run.sh ① 提取的内联 JS); 单独运行前先跑 bash tests/run.sh 或其中提取步骤。 */
const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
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
src += '\nglobal.__t = {ROADMAP, app, get state(){return state;}};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

/* ① ROADMAP 扩到 12 项且含落地关键词(数据层) */
ok(Array.isArray(T.ROADMAP) && T.ROADMAP.length===12, 'ROADMAP 共 12 项(原 9 + 落地 3)');
const roadText = T.ROADMAP.join('\n');
for (const kw of ['立创EDA','KiCad','SMT','SRRC','EOL']) ok(roadText.includes(kw), 'ROADMAP 含关键词 '+kw);
/* 渲染层: 第 7 页(控制架构) 12 个可勾选项, 关键词经 esc() 后可见 */
T.app.goto(6);
const archHtml = elems['main'].innerHTML;
ok((archHtml.match(/toggleRoad\(/g)||[]).length===12, '控制架构页渲染 12 个可勾选路线图项');
for (const kw of ['立创EDA','KiCad','SMT','SRRC','EOL']) ok(archHtml.includes(kw), '控制架构页渲染含 '+kw);
/* 新增 3 项追加在原 9 项之后: 老用户已勾选的 0~8 索引不漂移 */
ok(T.ROADMAP[8].indexOf('整机验证')===0 && T.ROADMAP[9].indexOf('原理图/PCB')===0 && T.ROADMAP[11].indexOf('认证')===0, '新增 3 项顺序追加在原 9 项之后');

/* ② 代码生成页含「产物之后怎么走」紧凑卡(3 行 msg info) */
T.app.goto(8);
const cgHtml = elems['main'].innerHTML;
ok(cgHtml.indexOf('产物之后怎么走')>-1, '代码生成页渲染含「产物之后怎么走」');
const cardSeg = (cgHtml.split('产物之后怎么走')[1]||'').split('使用步骤')[0]||'';
ok(cardSeg.length>0, '「产物之后怎么走」位于下载卡之后、使用步骤之前');
ok((cardSeg.match(/class="msg info"/g)||[]).length===3, '紧凑卡内恰 3 行 msg info');
ok(cardSeg.indexOf('面包板联调')>-1 && cardSeg.indexOf('loopback_demo.py')>-1 && cardSeg.indexOf('firmware_prompt.md')>-1, '① 面包板联调: loopback_demo + firmware_prompt');
ok(cardSeg.indexOf('画板打样')>-1 && cardSeg.indexOf('立创EDA')>-1 && cardSeg.indexOf('参考设计')>-1, '② 画板打样: 立创EDA + 模组参考设计');
ok(cardSeg.indexOf('现货')>-1 && cardSeg.indexOf('EOL')>-1 && cardSeg.indexOf('改版')>-1, '③ 现货/EOL 核对 + 改版预算');

/* ③ 10 页全渲染不崩 */
let crash='';
for(let i=0;i<=9;i++){ try{ T.app.goto(i); }catch(e){ crash+='第'+(i+1)+'页:'+e.message.split('\n')[0]+'; '; } }
ok(!crash, '10 页全渲染不崩'+(crash?'（'+crash+'）':''));

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
