const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus(){}, setSelectionRange(){}, select(){}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;}, setItem(k,v){this._s[k]=v;}, removeItem(k){delete this._s[k];} };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
const alerts = [];
global.alert = m => alerts.push(String(m));

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
global.confirm = () => true; global.location = { reload(){} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, findP};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };

T.app.pExample();
const p = T.findP('pwm_ch1');
// 现状: params[0]=freq? params[1]=duty。找 duty 参数索引
const di = p.params.findIndex(pm=>/duty/.test(pm.name));
const dname = p.params[di].name;

// ① 参数改名 → value_guard.param 级联
p.rules = [{type:'value_guard', proc:'set_duty', param:dname, op:'>', limit:90, requires_state:'boost'}];
T.app.pParamField('pwm_ch1', di, 'name', dname+'_v2');
ok(p.rules[0].param===dname+'_v2', '① 参数改名级联 value_guard: '+p.rules[0].param);

// ② 删参数 → 引用规则移除 + 告警
alerts.length = 0;
T.app.pParamDel('pwm_ch1', di);
ok(p.rules.length===0, '② 删参数移除悬空规则');
ok(alerts.some(a=>a.includes('value_guard')), '② 告警已提示: '+alerts[0].slice(0,30));

// ③ 过程列表替换删 proc → 悬空规则移除
p.rules = [
  {type:'state_guard', proc:'set_freq', allowed:['idle']},
  {type:'rate_limit', proc:'gone_proc', min_ms:50}
];
const keepProcs = p.procedures.filter(x=>x!=='gone_proc').join('\n');
T.app.pList('pwm_ch1', 'procedures', keepProcs);
ok(p.rules.length===1 && p.rules[0].proc==='set_freq', '③ 过程替换清理悬空规则, 保留合法');
ok(alerts.some(a=>a.includes('已同步移除 1 条引用已删过程')), '③ 告警计数');

// ④ 状态列表替换 → requires_state 悬空规则移除 + allowed 过滤
p.rules = [
  {type:'state_guard', proc:'set_freq', allowed:['idle','gone_state']},
  {type:'value_guard', proc:'set_freq', param:'freq_hz', op:'>', limit:1000, requires_state:'gone_state'}
];
T.app.pList('pwm_ch1', 'states', p.states.filter(s=>s!=='gone_state').join('\n'));
ok(p.rules.length===1, '④ 状态替换: requires_state悬空规则移除');
ok(p.rules[0].allowed.length===1 && p.rules[0].allowed[0]==='idle', '④ state_guard.allowed 已过滤');

console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
