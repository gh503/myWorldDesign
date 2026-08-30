#!/usr/bin/env node
// mpy_verify.mjs — 在真实 MicroPython 语义里验证生成的 safety_kernel + 故障注入测试
// 刷板前的最后一步信心验证：不需要硬件，用的不是 CPython 而是官方 MicroPython（WebAssembly 构建）
//
// 一次性准备:  npm install @micropython/micropython-webassembly-pyscript
// 用法:        node tools/mpy_verify.mjs <safety_kernel.py> <test_injection.py>
// 退出码:      与注入测试一致（0 = 全部 PASS）
import fs from 'fs';

const [kernelPath, testPath] = process.argv.slice(2);
if (!kernelPath || !testPath) {
  console.error('用法: node tools/mpy_verify.mjs <safety_kernel.py> <test_injection.py>');
  process.exit(2);
}
// 依赖解析：优先脚本相邻 node_modules，其次 MPY_DEPS 指定目录
let loadMicroPython = null;
const tries = [
  '@micropython/micropython-webassembly-pyscript',
  process.env.MPY_DEPS ? process.env.MPY_DEPS.replace(/\/$/,'') + '/node_modules/@micropython/micropython-webassembly-pyscript/micropython.mjs' : null,
].filter(Boolean);
for (const spec of tries) {
  try { ({ loadMicroPython } = await import(spec)); break; } catch {}
}
if (!loadMicroPython) {
  console.error('缺少依赖。任选其一：');
  console.error('  ① 在本目录执行:  npm install @micropython/micropython-webassembly-pyscript');
  console.error('  ② 装到别处后:    MPY_DEPS=/路径 node tools/mpy_verify.mjs ...');
  process.exit(2);
}

const kernel = fs.readFileSync(kernelPath, 'utf-8');
const test = fs.readFileSync(testPath, 'utf-8');

let out = '';
const mp = await loadMicroPython({ stdout: t => { out += t; } });

// 内核经 base64 分块写入 MicroPython 虚拟文件系统（真实 import 路径）
const b64 = Buffer.from(kernel, 'utf-8').toString('base64');
mp.runPython("import ubinascii\nf = open('/safety_kernel.py','wb')\n");
for (let i = 0; i < b64.length; i += 3000) {
  mp.runPython(`f.write(ubinascii.a2b_base64('${b64.slice(i, i + 3000)}'))`);
}
mp.runPython('f.close()');

let code = 0;
try { mp.runPython(test); }
catch (e) {
  const m = /SystemExit: (\d+)/.exec(e.message);
  if (m) code = parseInt(m[1]);
  else {
    console.error(out);
    console.error('MicroPython 异常:\n' + e.message.split('\n').slice(-8).join('\n'));
    process.exit(2);
  }
}
process.stdout.write(out.replace(/(PASS|FAIL) /g, '\n$1 '));
console.log('\n[MicroPython 退出码]', code, code === 0 ? '✓ 内核在真实 MicroPython 语义下全部通过' : '✗ 存在失败用例');
process.exit(code);
