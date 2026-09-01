// 左侧导航两块划分: 设计工作流(1-9) + 数据/项目(10) — 索引/序号/goto 全不变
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
src += '\nglobal.__t = {get state(){return state;}, app};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

T.app.goto(0);
const nav = elems['nav'].innerHTML;
const groups = [...nav.matchAll(/class="navgrp">([^<]+)</g)].map(m=>m[1]);
const items = [...nav.matchAll(/class="step[^"]*"[^>]*onclick="app\.goto\((\d)\)"[^>]*><span class="num">(\d+)<\/span>([^<]+)</g)].map(m=>({goto:+m[1], num:+m[2], name:m[3].trim()}));

// ① 两块组头, 顺序: 工作流在前, 数据在后
ok(groups.length===2, '① 恰好 2 个组头 (实际 '+groups.length+')');
ok(groups[0]==='设计工作流' && groups[1]==='数据 / 项目', '① 组头顺序: '+groups.join(' | '));

// ② 10 项齐全, goto↔序号映射不变
ok(items.length===10, '② 10 项齐全 (实际 '+items.length+')');
ok(items.every((it,i)=>it.goto===i && it.num===i+1), '② goto(i)↔序号(i+1) 映射不变');
const NAMES = ['总览','需求输入','功能块规划','器件选型','功耗与降额核算','BOM 清单','控制架构','外设 Manifest','代码生成','器件数据库'];
ok(items.every((it,i)=>it.name===NAMES[i]), '② 项名与顺序不变');

// ③ 分块归属: 工作流=1-9(总览..代码生成), 数据/项目=10(器件数据库)
const grp1 = nav.slice(0, nav.indexOf('数据 / 项目'));
const grp2 = nav.slice(nav.indexOf('数据 / 项目'));
ok(['总览','需求输入','功能块规划','器件选型','功耗与降额核算','BOM 清单','控制架构','外设 Manifest','代码生成'].every(n=>grp1.includes(n)), '③ 工作流组=第1~9项');
ok(!grp2.includes('需求输入') && grp2.includes('器件数据库'), '③ 数据/项目组=仅第10项(器件数据库)');

// ④ 组头不可点击(无 goto), 无重复渲染
ok(!/<div class="navgrp"[^>]*onclick/.test(nav), '④ 组头无 onclick');

// ⑤ 高亮落位: 总览高亮在工作流组, 器件库高亮在数据组
T.app.goto(0);
let n5 = elems['nav'].innerHTML;
ok(n5.indexOf('step active') < n5.indexOf('数据 / 项目'), '⑤ 首页高亮在工作流组');
T.app.goto(9);
n5 = elems['nav'].innerHTML;
ok(n5.indexOf('step active') > n5.indexOf('数据 / 项目'), '⑤ 器件库页高亮在数据组');

// ⑥ 逐页切换后导航仍两组十项(无渲染劣化)
let bad = [];
for(let i=0;i<10;i++){ T.app.goto(i);
  const n6 = elems['nav'].innerHTML;
  if((n6.match(/class="navgrp"/g)||[]).length!==2 || (n6.match(/class="step[ "]/g)||[]).length!==10) bad.push(i+1);   // step 空串/active 两态都计(done 已随伪完成态移除)
}
ok(bad.length===0, '⑥ 逐页切换导航结构稳定'+(bad.length?' 异常页:'+bad.join(','):''));

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
