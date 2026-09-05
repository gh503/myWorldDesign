#!/usr/bin/env bash
# 发布认证: 全新生成 → 全门验证 → 全套件回归, 一条命令出放行结论
set -u -o pipefail
cd "$(dirname "$0")" >/dev/null 2>&1 || cd "/Users/gh503/Documents/硬件自动化"
ROOT="/Users/gh503/Documents/硬件自动化"
fails=0
SUITE_COUNT=$({ ls "$ROOT/tests"/hwsel_test*.js 2>/dev/null; ls "$ROOT/tests"/*.js | grep -v hwsel_test | grep -v gen_pkg_cert.js; } | wc -l | tr -d ' ')
echo "════ ① ${SUITE_COUNT} 套件回归 ════"
bash "$ROOT/tests/run.sh" 2>&1 | tail -1 || fails=$((fails+1))

echo "════ ② 全新生成(标准示例项目) ════"
node "$ROOT/tests/gen_pkg_cert.js" || fails=$((fails+1))

echo "════ ③ 产物包 4 层验证 ════"
PKG=/tmp/rel_cert_pkg
if [ -d "$PKG" ]; then
  MPY_DEPS=/tmp/mpy_verify_deps PYTHONPATH=/tmp/mcp_sdk bash "$ROOT/tools/verify_all.sh" "$PKG" 2>&1 | tail -2 || fails=$((fails+1))
else
  echo "✗ 包未生成"; fails=$((fails+1))
fi
echo "════════ 发布认证: $fails 处失败 $([ $fails -eq 0 ] && echo '——✅ 放行' || echo '——❌ 阻断') ══════"
exit $fails
