# dsh-policy-presets

DeepSeek Harness 插件：**全局强制中文思考、全局预设提示词、电脑工具提示**，全部可在 DSH 设置里修改，不需要改代码。

## 安装（无需手动 git clone）

在另一台电脑的 DSH 中打开 **Plugins（插件）** 页面，选择添加/安装插件，填写以下任一安装源：

- `https://github.com/izuq/dsh-policy-presets`
- `github:izuq/dsh-policy-presets`

DSH 内置的插件管理器会通过 pnpm 直接下载并安装（支持 Git 仓库规格，会自动识别仓库根目录的 `package.json`），不需要在终端执行 `git clone`。安装后按需在设置页调整工具路径等本机相关配置。

要求 DSH 版本满足 `engines.dsh: >=0.3.0-rc.3`。

## 三项设置

| 设置 | 字段 | 默认 | 说明 |
|---|---|---|---|
| 强制中文思考 | `languageRule` | `true` | 开启后全局追加简体中文思考/输出规则 |
| 全局预设提示词 | `systemPrompt` | 插件内置 `default-prompt.md`（原 `D:\deepseek harness\AGENTS.md` 内容） | 适用于每个对话与其他工作目录；在设置里编辑，保存后以此为准 |
| 电脑工具 | `tools` | `下载器 -> D:\app\Rayburst\aria2-next.exe`（含简短说明与详细使用说明） | 分条列出：名称、调用位置、简短说明写入系统提示；详细使用说明仅在 agent 调用 `read_tool_guide` 时读取 |

三项均通过 `ctx.systemPrompt.section`（name `policy-presets:rules`，order 5200，`interpolate: false`）以动态文本方式注入，每次读取当前配置，**保存后下一模型步生效**。

## 电脑工具与按需说明

- 每个工具是一条记录：`name`（名称）、`path`（调用位置/可执行文件路径或调用方式）、`summary`（简短说明，写入系统提示）、`guide`（详细使用说明）。
- 系统提示里只列出「名称：调用位置 —— 简短说明」的清单，并提示 agent 使用某工具前先调用 `read_tool_guide`（参数 `tool` 为工具名称）。
- `read_tool_guide` 是插件注册的宿主工具，执行时动态读取当前配置，返回该工具的 `guide`；未找到时返回 `found: false` 与可用工具列表。

## 设置入口

内容相同，二选一：

- 「设置」侧栏的 **策略预设**（`settings.section`，id `policy-presets`）
- 「设置 → 插件 → dsh-policy-presets」详情页的配置卡片（`plugins.bundle.config`，key `dsh-policy-presets`）

页面里可以开关全局中文规则、编辑全局预设提示词，以及分条增删/编辑电脑工具（名称、调用位置、简短说明、详细使用说明），点「保存」即写入；「还原」放弃未保存的更改。

## 默认提示词来源

`systemPrompt` 的默认值是插件目录内 `default-prompt.md` 的内容（读取时去除首尾空白），由 `index.js` 的 `loadDefaultPrompt()` 在加载时读取。该文件是原工作目录 `AGENTS.md` 的修改版（去掉“本工作目录”限定、第十一节链接改为绝对路径），因此不依赖任何工作目录下的 `AGENTS.md`，在任意工作目录都能作为默认值生效。用户一旦在设置里保存过该字段，就以保存的值为准，不再跟随文件变化；可编辑或清空后重新填入。

## 生效与限制

- 三项配置都是 volatile，保存后热生效，无需重载插件。
- 中文规则与预设提示词由插件打开 `languageRule` 或文本非空时注入；为空则不注入对应段。
- 电脑工具列表只做提示与 `read_tool_guide` 查询，不约束工具注册，也不假设工具一定存在；`guide` 为空时提示 agent 查询 `--help` 或搜索。
- 插件不安装 aria2，需本机已有可执行文件（默认路径 `D:\app\Rayburst\aria2-next.exe`）。
- 英文界面的静态字典内置在 `client.js`，locale 的 `meta` 只用于插件列表卡片。

## 文件

- `index.js` — Host 半：配置 Schema、提示词注入、`read_tool_guide` 工具注册
- `client.js` — Client 半：设置界面（`window.__ModuleLoader__.load`）
- `default-prompt.md` — 内置默认预设提示词（原 AGENTS.md 内容）
- `cordis.patch.yml` — bundle 插入条目（id/name 均为 `dsh-policy-presets`）
- `locale/zh.json`、`locale/en.json` — 插件列表的标题与描述
