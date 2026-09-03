# 智能硬件 AI 控制工作台

从**需求**到 **AI 可安全控制的硬件**：一个纯本地、零依赖、双击即用的完整管道。

```
需求输入 → 器件选型 → 功耗核算 → BOM → 外设 Manifest → 代码生成 → AI 安全控制
```

## 快速开始（3 分钟）

1. **双击打开** `硬件选型与BOM工具.html`（无需安装任何东西，无需联网）
2. 总览页点 **「试试演示项目」** —— 自动填好一个含 A/B/C 三级外设的例子
3. 按左侧导航两块（**设计工作流 1~9** → **数据 / 项目**）从上到下走一遍，最后在第 9 页 **打包下载 9 个产物（zip）**

## 分层架构（一句话版）

> **能力全部暴露给 AI，约束全部下沉到 AI 够不着的地方，观察全部打开。**

| 层 | 谁 | 职责 |
|---|---|---|
| L4 Agent | Claude 等 AI | 理解意图、编排调用、从拒绝理由中学习 |
| L3 MCP 能力层 | `mcp_server.py` | 工具注解告知边界（readOnly/destructive） |
| L2 Safety Kernel | `safety_kernel.py` | **确定性拦截**：越界/缺参/状态/速率/互斥/只读，拒绝必附理由 |
| L1 HAL 驱动 | Claude Code 按 `firmware_prompt.md` 补全 | 总线时序、校准 |
| L0 硬件互锁 | 原理图层面 | 物理上软件不可旁路（C 类红线外设必须有） |

**三问法则**给每个外设定级：**可逆吗？多快会出事？看得见吗？**
→ A 全权委托（只读传感）/ B 委托+护栏（执行器）/ C 只读红线（充电、市电继电器）。

## 本地验证（不需要任何硬件）

> 首次跑完整 4 层验证前，先一键装真实验证依赖（可重复执行）：
> `bash tools/setup_verify_deps.sh`
> —— ③层装真实 MicroPython(WebAssembly)，④层装真实 MCP SDK+pyserial（PEP 668 合规，装在 /tmp/mcp_venv）。

**一条命令全跑**（缺依赖的层自动跳过，已执行层必须全过）：

```bash
bash tools/verify_all.sh <固件包目录>
```

或逐层手动：

```bash
cd 下载的固件包目录
python3 loopback_demo.py     # ① 全栈演练：真实加载 MCP 桥 + 固件主循环，须 100% PASS
python3 test_injection.py    # ② 故障注入：所有违规必须 100% 被拦截
```

两个脚本只用 Python 标准库（3.8+），过不了的包不要往板上刷。

**③ 刷板前可选加验——真实 MicroPython 语义**（内核在 ESP32/STM32 上的运行时不是 CPython）：

```bash
npm install @micropython/micropython-webassembly-pyscript   # 一次性，或装到别处用 MPY_DEPS 指过来
node tools/mpy_verify.mjs safety_kernel.py test_injection.py
```

**④ 注册 Claude 前可选加验——真实 MCP 协议全链路**（PTY 伪串口代替硬件，走的正是 Claude Desktop 未来的链路）：

```bash
pip install mcp pyserial    # mcp 1.x / 2.x 均已兼容
python3 tools/mcp_chain_verify.py <固件包目录>
```

## 接真实硬件（4 步）

1. `safety_kernel.py` 刷入开发板（MicroPython：mpremote / Thonny）
   - 选了 Linux 主控（RK3566 等）则直接用 CPython 跑本机服务
2. 把 `firmware_prompt.md` + `<产品名>_manifest.json` 发给 Claude Code，补全 L1 驱动（`# TODO(L1)` 标记处）
3. 主机 `pip install mcp pyserial`，改 `mcp_server.py` 里串口路径
4. 把 `claude_mcp_注册片段.json` 并入 Claude 配置，开始自然语言控制

## 8 个生成产物

| 文件 | 作用 |
|---|---|
| `safety_kernel.py` | L2 安全内核（跨平台：MicroPython/CPython 均可） |
| `<产品名>_manifest.json` | 外设机器可读 Manifest（`pmanifest/0.1`） |
| `mcp_server.py` | L3 MCP 桥（工具签名含参数范围，注解含只读/破坏性提示） |
| `test_injection.py` | 故障注入测试（越界/缺参/状态/速率/互斥/只读） |
| `loopback_demo.py` | 无硬件全栈演练（子进程管道模拟串口） |
| `firmware_prompt.md` | 给 Claude Code 的 L1 驱动实现提示词 |
| `<产品名>_设计报告.md` | 7 段式设计报告（含验证清单） |
| `claude_mcp_注册片段.json` | Claude Desktop/Code 注册片段 |

## 目录结构

```
硬件自动化/
├─ README.md                   ← 本文件
├─ 硬件选型与BOM工具.html       ← 应用本体（单文件 SPA，~2300 行）
├─ data/                       ← 器件库（本地文件管理，详见 data/器件库使用说明.md）
│   ├─ components.core.js        核心库 61 件（勿手改）
│   ├─ components.custom.js      ★ 你的扩展/覆盖（同 id 覆盖核心库）
│   └─ links.js                  官方资料链接
└─ docs/                       ← datasheet PDF 等本地资料（可选）
```

## 器件库怎么改

- **加自己的器件**：编辑 `data/components.custom.js`，照抄核心库格式
- **改官方件的参数**：custom 里写同 id 条目即可覆盖
- **隐藏不用的件**：custom 里写 `{id:'xxx', deleted:true}`
- 工具第 7 页也可在线编辑（存浏览器 localStorage，优先级最高）

## 设计原则（为什么 AI 搞不坏硬件）

1. **约束永远在确定性代码里**，从不在提示词里"嘱咐"AI
2. **拒绝必附理由** —— 理由就是 AI 的学习信号（`RANGE: duty_pct 最大 100`）
3. **C 类双端只读**：固件层 `ReadOnlyPeripheral` + MCP 层不生成写工具，注解再声明一次
4. **观察全打开**：每个外设带遥测（状态/最近参数/调用间隔），零硬件也有真实数据面

## 项目文件

- 项目自动保存在浏览器 localStorage（`hwsel-v1`）
- 页头右上角可 **导出/导入 JSON**（跨浏览器/备份；旧版本文件自动迁移补全）
- 第 6 页（BOM）可存 **方案快照 A/B/C** 横向对比（成本/功耗/续航差异高亮）

---

*迭代记录见 `git log`（13+ 次提交，341 项自动测试 + 7 套端到端验证全绿）*
