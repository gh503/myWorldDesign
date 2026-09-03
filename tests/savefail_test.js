const elems = {};
function fakeEl(){ return { innerHTML:'', value:'', textContent:'', style:{}, files:[], click(){}, focus:{}, setSelectionRange(){}, select:{}, onchange:null }; }
global.document = { getElementById: id => (elems[id]=elems[id]||fakeEl()), createElement:()=>fakeEl(), querySelector:()=>null, body:{appendChild(){}}, execCommand:()=>true };
global.window = { scrollTo(){} };
global.URL = { createObjectURL:()=>'blob:x', revokeObjectURL(){} };
global.Blob = class {}; global.FileReader = class {};
global.confirm = () => true; global.location = { reload(){} };
let alerts = [];
global.alert = m => { alerts.push(String(m)); };

/* toast 拦截: showToast 经 document.body.appendChild 出场(.toast 类), 文本进 alerts */
(()=>{ const _ap = global.document.body.appendChild;
  global.document.body.appendChild = function(el){ try{ if(el && String(el.className||'').includes('toast')) alerts.push(String(el.textContent||'').split('\n')[0]); }catch(e){}
    return typeof _ap==='function' ? _ap.call(this, el) : undefined; }; })();
// 模拟 Safari 隐私模式: setItem 永久抛错
let quotaMode = false;
global.localStorage = { _s:{}, getItem(k){return this._s[k]||null;},
  setItem(k,v){ if(quotaMode){ const e = new Error('quota'); e.name='QuotaExceededError'; throw e; } this._s[k]=v; },
  removeItem(k){delete this._s[k];} };
const fs = require('fs');
for (const f of ['data/links.js','data/components.core.js','data/components.custom.js','data/blocks.js']) eval(fs.readFileSync(f,'utf-8'));
let src = fs.readFileSync('/tmp/hwsel_check.js','utf-8');
src += '\nglobal.__t = {get state(){return state;}, app, save:save};';
eval(src);
const T = global.__t;
let pass=0, fail=0;
const ok=(c,n)=>{ if(c){pass++;console.log('✓',n);} else {fail++;console.log('✗',n);} };
// ① 正常保存: 零告警
T.app.pExample();
ok(alerts.length===0, '① 正常保存零告警');
// ② 配额满: 第一次 save 告警一次
quotaMode = true; alerts.length = 0;
T.app.pExample();
ok(alerts.length===1 && alerts[0].includes('QuotaExceededError') && alerts[0].includes('导出'), '② 配额满告警一次(含原因+导出指引)');
// ③ 后续保存: 不重复告警
alerts.length = 0;
T.app.pExample(); T.app.pExample();
ok(alerts.length===0, '③ 后续失败不重复告警(防骚扰)');
// ④ 恢复后: 告警标志复位, 再失败重新告警
alerts.length = 0;
quotaMode = false;
T.app.pExample();
ok(alerts.length===0, '④ 恢复正常保存零告警');
alerts.length = 0;
quotaMode = true;
T.app.pExample();
ok(alerts.length===1, '④ 再次失败重新告警(标志已复位)');
console.log('\n=== 通过 '+pass+', 失败 '+fail+' ===');
process.exit(fail?1:0);
