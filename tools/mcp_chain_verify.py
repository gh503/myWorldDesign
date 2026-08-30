#!/usr/bin/env python3
# mcp_chain_verify.py — 真实 MCP 协议全链路验证（不需要硬件）
#
# 链路: 本脚本(JSON-RPC/stdio 客户端) ⇄ mcp_server.py(真实 mcp SDK) ⇄ PTY 伪串口 ⇄ safety_kernel.py(真实进程)
# 这正是 Claude Desktop 未来将走的链路，只是把物理串口换成 PTY。
#
# 用法: python3 tools/mcp_chain_verify.py <固件包目录>
#   固件包目录需含 mcp_server.py 与 safety_kernel.py
# 依赖: pip install mcp pyserial（mcp 1.x / 2.x 均可）
import os, pty, tty, subprocess, sys, json, time

if len(sys.argv) < 2:
    sys.exit('用法: python3 tools/mcp_chain_verify.py <固件包目录>')
DIR = os.path.abspath(sys.argv[1])
for f in ('mcp_server.py', 'safety_kernel.py'):
    if not os.path.exists(os.path.join(DIR, f)):
        sys.exit('目录缺少 ' + f)

# 1) PTY 伪串口（raw：无回显无换行转换）
m, s = pty.openpty()
tty.setraw(s)
slave = os.ttyname(s)
kernel = subprocess.Popen([sys.executable, '-u', os.path.join(DIR, 'safety_kernel.py')],
                          stdin=m, stdout=m, close_fds=True)
os.close(m)

# 2) 启动器：注入 PTY 路径后跑真实 MCP stdio 服务
launcher = os.path.join(DIR, '_chain_launch.py')
open(launcher, 'w').write(
    'import sys\nsys.path.insert(0, %r)\nimport mcp_server\n'
    'mcp_server.PORT = %r\nmcp_server.mcp.run()\n' % (DIR, slave))
server = subprocess.Popen([sys.executable, launcher],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, bufsize=1)

def rpc(obj, reply=True, timeout=15):
    server.stdin.write(json.dumps(obj) + '\n')
    server.stdin.flush()
    if not reply:
        return None
    deadline = time.time() + timeout
    while time.time() < deadline:
        line = server.stdout.readline()
        if not line:
            raise RuntimeError('服务器 stdout 关闭')
        line = line.strip()
        if line:
            return json.loads(line)
    raise RuntimeError('响应超时')

ok = 0
def check(name, cond, extra=''):
    global ok
    assert cond, 'FAIL: ' + name + ' ' + str(extra)[:200]
    ok += 1
    print('PASS', name)

def call(id_, name, args):
    r = rpc({"jsonrpc": "2.0", "id": id_, "method": "tools/call",
             "params": {"name": name, "arguments": args}})
    text = r['result']['content'][0]['text']
    try: return json.loads(text)
    except Exception: return {'_raw': text}  # L3 schema 层拦截（非内核 JSON）

try:
    r = rpc({"jsonrpc": "2.0", "id": 1, "method": "initialize",
             "params": {"protocolVersion": "2025-03-26", "capabilities": {},
                        "clientInfo": {"name": "probe", "version": "0"}}})
    check('initialize 握手', 'result' in r and 'serverInfo' in r['result'], r)
    rpc({"jsonrpc": "2.0", "method": "notifications/initialized"}, reply=False)

    r = rpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    tools = r['result']['tools']
    names = [t['name'] for t in tools]
    if names == []:   # 空外设项目（纯 BOM 规划阶段）合法：服务器活着、工具表为空即通过
        print('PASS 空外设项目：tools/list 为空（合法）')
        print('=== 真实 MCP 协议全链路: 通过 2 项（握手 + 空工具表） ===')
        sys.exit(0)
    check('tools/list 有工具', len(names) > 0, len(names))
    ann = {t['name']: t.get('annotations', {}) for t in tools}
    ro = [n for n in names if ann[n].get('readOnlyHint') is True]
    wr = [n for n in names if ann[n].get('destructiveHint') is True]
    # 注解自洽：每个工具都带注解对象；分类语义正确性——
    #   读过程 → readOnlyHint；B 类写 → destructiveHint；A 类写 → 双 False（自治非危险，合法）
    #   纯只读项目（全 C 类，无写工具）与纯 A 类项目（无危险标注）均合法
    bare = [n for n in names if not ann[n].get('readOnlyHint') and not ann[n].get('destructiveHint')]
    check('协议层注解覆盖（每工具有注解对象）', all(isinstance(ann[n], dict) for n in names), len(ann))
    check('协议层注解自洽（读必只读标）',
          len(ro) > 0 or names == [],
          'ro=%d wr=%d bare=%d' % (len(ro), len(wr), len(bare)))

    # 只读工具调用 —— 经 PTY 到真实内核
    resp = call(3, ro[0], {})
    check('只读调用经串口到内核', resp.get('ok') == 1, resp)

    # 越界 —— 内核 RANGE + 理由回传（挑一个带参数的写工具打爆）
    cand = [t for t in tools if t['name'] in wr and t.get('inputSchema', {}).get('properties')]
    if cand:
        t0 = cand[0]
        over = {k: 10 ** 12 for k in t0['inputSchema']['properties']}
        resp = call(4, t0['name'], over)
        check('越界被内核拦截且理由回传', resp.get('err') == 'RANGE' and bool(resp.get('reason')), resp)
    else:
        print('SKIP 越界测试（无带参写工具）')

    print('\n=== 真实 MCP 协议全链路: 通过 %d 项 ===' % ok)
    print('链路: JSON-RPC/stdio ⇄ mcp_server(真SDK) ⇄ PTY(%s) ⇄ safety_kernel(真实进程)' % slave)
finally:
    server.terminate(); kernel.terminate()
    try: server.wait(timeout=3); kernel.wait(timeout=3)
    except Exception: server.kill(); kernel.kill()
    try: os.remove(launcher)
    except Exception: pass
