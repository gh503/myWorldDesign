#!/bin/bash
# verify_all.sh — 一键全层验证固件包（无需硬件）
#
# 用法: bash tools/verify_all.sh <固件包目录>
# 四层: ① CPython 全栈 loopback  ② 故障注入  ③ 真实 MicroPython 语义  ④ 真实 MCP 协议全链路
# 缺依赖的层自动跳过并提示（不视为失败）；已执行的层必须全过。
if [ $# -ne 1 ] || [ ! -d "$1" ]; then echo "用法: bash tools/verify_all.sh <存在的固件包目录>"; exit 2; fi
DIR="$(cd "$1" && pwd)"
TOOLS="$(cd "$(dirname "$0")" && pwd)"
fail=0; ran=0

echo "════════════════ 固件包全层验证: $DIR"

echo "── ① CPython 全栈 loopback"
if (cd "$DIR" && python3 loopback_demo.py >/tmp/_vfy_lb.log 2>&1); then
  echo "   ✓ $(grep -o '通过 [0-9]*/[0-9]*' /tmp/_vfy_lb.log | tail -1)"; ran=$((ran+1))
else echo "   ✗ 失败（见 /tmp/_vfy_lb.log）"; fail=$((fail+1)); fi

echo "── ② 故障注入（CPython）"
if (cd "$DIR" && python3 test_injection.py >/tmp/_vfy_inj.log 2>&1); then
  echo "   ✓ $(grep -o '通过 [0-9]*/[0-9]*' /tmp/_vfy_inj.log | tail -1)"; ran=$((ran+1))
else echo "   ✗ 失败（见 /tmp/_vfy_inj.log）"; fail=$((fail+1)); fi

echo "── ③ 真实 MicroPython 语义"
if command -v node >/dev/null 2>&1; then
  if node "$TOOLS/mpy_verify.mjs" "$DIR/safety_kernel.py" "$DIR/test_injection.py" >/tmp/_vfy_mpy.log 2>&1; then
    echo "   ✓ $(tail -1 /tmp/_vfy_mpy.log)"; ran=$((ran+1))
  elif grep -q "缺少依赖" /tmp/_vfy_mpy.log; then
    echo "   ⊘ 跳过（npm i @micropython/micropython-webassembly-pyscript，或 MPY_DEPS=路径）"
  else echo "   ✗ 失败（见 /tmp/_vfy_mpy.log）"; fail=$((fail+1)); fi
else echo "   ⊘ 跳过（未安装 node）"; fi

echo "── ④ 真实 MCP 协议全链路（PTY 模拟串口）"
# 解释器解析: /tmp/mcp_venv(含真实 mcp+pyserial) 优先, 否则系统 python3
MCP_PY=python3
[ -x /tmp/mcp_venv/bin/python ] && MCP_PY=/tmp/mcp_venv/bin/python
if "$MCP_PY" -c "import mcp, serial" >/dev/null 2>&1; then
  if "$MCP_PY" "$TOOLS/mcp_chain_verify.py" "$DIR" >/tmp/_vfy_mcp.log 2>&1; then
    echo "   ✓ $(grep '===' /tmp/_vfy_mcp.log | tail -1)"; ran=$((ran+1))
  else echo "   ✗ 失败（见 /tmp/_vfy_mcp.log）"; fail=$((fail+1)); fi
else echo "   ⊘ 跳过（bash tools/setup_verify_deps.sh 一键安装 mcp+pyserial）"; fi

echo "════════════════ 结果: $ran 层执行, $fail 层失败"
[ $fail -eq 0 ] && echo "✓ 已执行层全部通过——可以刷板" || { echo "✗ 存在失败层——不要刷板"; exit 1; }
