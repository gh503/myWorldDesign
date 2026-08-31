#!/usr/bin/env bash
# 一键回归: 提取 HTML 内联 JS → 语法检查 → 跑全部套件(功能套件 + 敌意/边界套件, 数量动态统计)
# 用法: bash tests/run.sh   (须在仓库根目录执行)
set -u
cd "$(dirname "$0")/.." || exit 2

# ① 提取内联 JS 到临时文件(套件通过 /tmp/hwsel_check.js 引用)
python3 - <<'PY' || exit 2
import re
html = open('硬件选型与BOM工具.html', encoding='utf-8').read()
m = re.search(r'<script>\n\x27use strict\x27;([\s\S]*?)</script>', html)
assert m, '未找到内联脚本'
open('/tmp/hwsel_check.js', 'w', encoding='utf-8').write(m.group(1))
PY
node --check /tmp/hwsel_check.js || { echo '✗ 内联 JS 语法错误'; exit 2; }

# ② 功能套件 hwsel_test2..23
PASS=0; FAIL=0
for t in tests/hwsel_test*.js; do
  if node "$t" > /dev/null 2>&1; then PASS=$((PASS+1)); else FAIL=$((FAIL+1)); echo "✗ $t"; fi
done

# ③ 敌意/边界套件(除 hwsel_test 与非套件脚本外全部)
for t in tests/*.js; do
  case "$t" in tests/hwsel_test*) continue;; tests/gen_pkg_cert.js) continue;; tests/release_cert.sh) continue;; esac
  if node "$t" > /dev/null 2>&1; then PASS=$((PASS+1)); else FAIL=$((FAIL+1)); echo "✗ $t"; fi
done

echo "═══ tests/run.sh: 通过 $PASS, 失败 $FAIL ═══"
[ "$FAIL" -eq 0 ]
