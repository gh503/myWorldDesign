#!/usr/bin/env bash
# setup_verify_deps.sh — 一键安装 4 层验证的③④层真实依赖（可重复执行, 幂等）
#
# ③ 真实 MicroPython 语义: @micropython/micropython-webassembly-pyscript → /tmp/mpy_verify_deps
#    (verify_all.sh / release_cert.sh 通过 MPY_DEPS=/tmp/mpy_verify_deps 解析)
# ④ 真实 MCP 协议全链路:   mcp + pyserial → /tmp/mcp_venv (PEP 668 合规, 不污染系统 Python)
#    (verify_all.sh ④层优先使用 /tmp/mcp_venv/bin/python)
#
# 说明: /tmp 重启后会被清理, 重跑本脚本即可恢复。
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "── ③ 安装 MicroPython WebAssembly → /tmp/mpy_verify_deps"
mkdir -p /tmp/mpy_verify_deps
if [ -f /tmp/mpy_verify_deps/node_modules/@micropython/micropython-webassembly-pyscript/micropython.mjs ]; then
  echo "   ✓ 已存在, 跳过"
else
  npm install --prefix /tmp/mpy_verify_deps --silent @micropython/micropython-webassembly-pyscript
  echo "   ✓ 安装完成"
fi

echo "── ④ 安装 mcp + pyserial → /tmp/mcp_venv"
if [ -x /tmp/mcp_venv/bin/python ] && /tmp/mcp_venv/bin/python -c "import mcp, serial" >/dev/null 2>&1; then
  echo "   ✓ 已存在, 跳过"
else
  python3 -m venv /tmp/mcp_venv
  /tmp/mcp_venv/bin/pip install --quiet mcp pyserial
  echo "   ✓ 安装完成"
fi

echo "── 自检: node tools/mpy_verify.mjs 与 ④层 import"
command -v node >/dev/null || { echo "✗ 未安装 node"; exit 1; }
/tmp/mcp_venv/bin/python -c "import mcp, serial"
echo "✓ ③④层依赖就绪 — bash tests/release_cert.sh 将执行全部 4 层验证"
