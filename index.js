/**
 * dsh-policy-presets
 * 全局策略插件：
 *   1. 全局强制中文思考/输出（开关）
 *   2. 全局预设提示词（默认值为插件内置的 default-prompt.md，原工作目录 AGENTS.md 内容）
 *   3. 电脑工具列表：分条列出「名称 + 调用位置 + 简短说明 + 详细使用说明」；
 *      系统提示只写名称、位置与简短说明，详细说明由 agent 在用到该工具时
 *      调用 read_tool_guide 工具按需读取。
 */
import { readFileSync } from 'node:fs';

export const name = 'policy-presets';
export const inject = ['systemPrompt', 'tools'];

let z = null;
try {
  z = (await import('@deepseek-ai/schemastery')).default;
} catch (error) {
  z = null;
  console.warn('[dsh-policy-presets] 无法加载 @deepseek-ai/schemastery，设置表单将不可用（功能不受影响）: ' + (error?.message ?? String(error)));
}

const SECTION_NAME = 'policy-presets:rules';
const SECTION_ORDER = 5200;

const LANG_RULES = [
  '强制使用简体中文进行全部内部推理、回答正文、工具调用描述与任务说明。',
  '代码、命令、文件路径、标识符与 API 字段名保持原样。',
].join('\n');

function loadDefaultPrompt() {
  try {
    return readFileSync(new URL('./default-prompt.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n').trim();
  } catch (error) {
    console.warn('[dsh-policy-presets] 读取内置默认提示词失败: ' + (error?.message ?? String(error)));
    return '';
  }
}

const DEFAULT_SYSTEM_PROMPT = loadDefaultPrompt();

const DEFAULT_TOOL_GUIDE = [
  '本机已存在可执行文件，不需要安装任何东西。',
  '--no-conf 必加（否则会读取 Rayburst 配置）。',
  '-x 16 -s 16 表示每服务器 16 连接、16 分段。',
  '标准命令（须由用户在自己的 PowerShell 运行）：',
  '& "D:\\app\\Rayburst\\aria2-next.exe" -d "D:\\下载目录" -o "文件名.zip" --no-conf -x 16 -s 16 "下载地址"',
  '超过 10MB 的文件不由 AI 直接下载，给用户可复制命令，等用户告知路径后再接手后续处理。',
  '10MB 及以下的文件可用宿主侧网络工具自行获取。',
].join('\n');

const BROWSER_TOOL_GUIDE = [
  '本机信息：',
  '调试地址：http://127.0.0.1:9222',
  'Chrome profile：D:\\deepseek harness\\.chrome-debug（独立，与日常浏览器隔离）',
  'playwright-core 包路径：C:\\Users\\cuisq\\.dsh\\profiles\\desktop\\pw-deps\\node_modules\\playwright-core',
  '',
  '用途：用 Playwright 通过 CDP 连接本机已启动的 Chrome，远程做点击、填表、上传文件、截图。不抢焦点、不开关用户浏览器，适合批量后台操作。',
  '',
  '连接方式（Node）：',
  "import { createRequire } from 'node:module';",
  "const require = createRequire('C:/Users/cuisq/.dsh/profiles/desktop/pw-deps/');",
  "const { chromium } = require('playwright-core');",
  "const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');",
  'const ctx = browser.contexts()[0];',
  "const page = ctx.pages().find(p => p.url().includes('目标域名')) || ctx.pages()[0];",
  "await page.getByRole('button', { name: '按钮名' }).click();",
  "await page.locator('input[placeholder=\"请输入名称\"]').fill('xxx');",
  "await page.screenshot({ path: 'check.png' });",
  'await browser.close();  只断开，不关浏览器',
  '',
  '端口不通时启动 Chrome：',
  '"/c/Program Files/Google/Chrome/Application/chrome.exe" --remote-debugging-port=9222 --user-data-dir="D:\\deepseek harness\\.chrome-debug" --no-first-run --no-default-browser-check &',
  '',
  '上传文件：用 waitForEvent("filechooser") 捕获选择器后再 setFiles。',
  '',
  '常见问题：页面可能有隐藏抽屉，用 filter 定位可见面板；上传按钮要用 filechooser 事件；保存后列表不自动刷新，需 reload 核对；输入框注意 scope 到正确区域；长任务注意超时（run_code 默认 120 秒，显式传 timeoutMs 最大 600000）。',
  '',
  '硬规则：不关用户的 Chrome，browser.close() 只断开连接，绝不 kill 进程；登录和验证码交给人，不代填密码，提示用户完成后继续；不抢焦点，不调 bringToFront（除非需要用户登录）。',
].join('\n');

const DEFAULT_TOOLS = [
  {
    name: '下载器',
    path: 'D:\\app\\Rayburst\\aria2-next.exe',
    summary: '多连接分段下载器；文件下载时优先使用它（比默认下载方式快）。',
    guide: DEFAULT_TOOL_GUIDE,
  },
  {
    name: '浏览器操控',
    path: 'Playwright 连本地调试 Chrome（127.0.0.1:9222）',
    summary: '需要操控浏览器时优先使用：用 Playwright 通过 CDP 连接已启动的本地 Chrome，不抢焦点、不开关用户浏览器。',
    guide: BROWSER_TOOL_GUIDE,
  },
];

const ToolItem = z ? z.object({
  name: z.string().default('').description('工具名称（agent 通过它读取详细使用说明）'),
  path: z.string().default('').description('调用位置（可执行文件路径或调用方式）'),
  summary: z.string().default('').description('简短说明（写入系统提示，供 agent 判断何时使用）'),
  guide: z.string().default('').description('详细使用说明（agent 调用 read_tool_guide 时才读取）'),
}) : null;

export const Config = z ? z.object({
  languageRule: z.boolean().default(true).volatile()
    .description('全局开关：强制使用简体中文思考与输出'),
  systemPrompt: z.string().default(DEFAULT_SYSTEM_PROMPT).volatile()
    .description('全局预设提示词（默认值为插件内置的 default-prompt.md，可修改）'),
  tools: z.array(ToolItem).default(DEFAULT_TOOLS).volatile()
    .description('电脑工具列表（每项：名称、调用位置、简短说明、详细使用说明）'),
}) : undefined;

function readField(obj, field) {
  if (obj === undefined || obj === null) return undefined;
  const ref = obj[field];
  if (ref !== undefined && ref !== null && typeof ref.get === 'function') return ref.get();
  return ref;
}

function normalizeTool(t) {
  const src = t && typeof t === 'object' ? t : {};
  return {
    name: typeof src.name === 'string' ? src.name : '',
    path: typeof src.path === 'string' ? src.path : '',
    summary: typeof src.summary === 'string' ? src.summary : '',
    guide: typeof src.guide === 'string' ? src.guide : '',
  };
}

export function apply(ctx, config = {}) {
  let log = undefined;
  try {
    log = typeof ctx.logger === 'function' ? ctx.logger('dsh-policy-presets') : ctx.logger;
  } catch {
    log = undefined;
  }
  const warn = (message) => {
    try { log?.warn?.(message); } catch {}
  };

  const str = (field, fallback) => {
    const v = readField(config, field);
    return typeof v === 'string' ? v : fallback;
  };
  const bool = (field, fallback) => {
    const v = readField(config, field);
    return typeof v === 'boolean' ? v : fallback;
  };
  const readTools = () => {
    const v = readField(config, 'tools');
    if (!Array.isArray(v)) return DEFAULT_TOOLS;
    return v.map(normalizeTool);
  };

  /** 每次调用都读当前配置，所以保存后下一模型步即生效。 */
  const buildText = () => {
    const parts = [];

    if (bool('languageRule', true)) {
      parts.push('语言规则（dsh-policy-presets）', '', LANG_RULES, '');
    }

    const prompt = str('systemPrompt', DEFAULT_SYSTEM_PROMPT).trim();
    if (prompt) {
      parts.push('全局预设提示词（dsh-policy-presets）', '', prompt, '');
    }

    const toolLines = readTools()
      .map((t) => {
        const name = t.name.trim();
        const path = t.path.trim();
        if (!name && !path) return '';
        const head = name && path ? `${name}：${path}` : (name || path);
        const summary = t.summary.trim();
        return `${head}${summary ? ' —— ' + summary : ''}`;
      })
      .filter(Boolean);

    if (toolLines.length) {
      parts.push(
        '电脑工具提示（dsh-policy-presets）',
        '',
        '需要执行以下操作时，优先使用对应工具，不要用慢速的默认方式：',
        '',
        ...toolLines,
        '',
        '上述只列出工具名称、调用位置与简短说明。实际使用某个工具前，先调用 read_tool_guide 工具（参数 tool 传该工具名称）读取其详细使用说明。',
        '',
      );
    }

    return parts.join('\n').trim();
  };

  const findTool = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const tools = readTools();
    const same = (s) => s.trim().toLowerCase() === q;
    return tools.find((t) => same(t.name) || same(t.path))
      || tools.find((t) => t.path.trim() && t.path.trim().toLowerCase().includes(q))
      || tools.find((t) => t.name.trim() && t.name.trim().toLowerCase().includes(q))
      || null;
  };

  const guideTool = {
    name: 'read_tool_guide',
    description: '读取电脑工具列表中某个工具的详细使用说明。系统提示只列出工具名称、调用位置与简短说明；需要实际使用某个电脑工具时，先调用本工具获取其详细用法。',
    parameters: {
      type: 'object',
      properties: {
        tool: { type: 'string', description: '工具名称（与系统提示“电脑工具提示”里列出的名称一致），也可直接传工具路径。' },
      },
      required: ['tool'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          found: { type: 'boolean' },
          tool: { type: 'string' },
          path: { type: 'string' },
          summary: { type: 'string' },
          guide: { type: 'string' },
        },
        required: ['found', 'tool', 'path', 'summary', 'guide'],
      },
      render(_args, value) {
        const v = value ?? {};
        if (!v.found) {
          return [{ type: 'text', text: v.guide || '未找到该工具。' }];
        }
        const lines = [];
        lines.push(`工具：${v.tool || ''}`);
        if (v.path) lines.push(`调用位置：${v.path}`);
        if (v.summary) lines.push(`简介：${v.summary}`);
        lines.push('');
        lines.push(v.guide || '（未配置详细使用说明，请自行查阅 --help 或搜索资料。）');
        return [{ type: 'text', text: lines.join('\n') }];
      },
    },
    async execute(args) {
      const a = args && typeof args === 'object' ? args : {};
      const q = typeof a.tool === 'string' ? a.tool.trim() : '';
      const tools = readTools();
      const list = tools.map((t) => t.name.trim() || t.path.trim()).filter(Boolean);
      const found = findTool(q);
      if (!found) {
        const guide = q
          ? `未找到名为「${q}」的电脑工具。可用的工具：${list.length ? list.join('、') : '（无）'}。请使用系统提示中列出的工具名称重新调用。`
          : `请传入工具名称。可用的工具：${list.length ? list.join('、') : '（无）'}。`;
        return { found: false, tool: q, path: '', summary: '', guide };
      }
      return {
        found: true,
        tool: found.name || found.path,
        path: found.path,
        summary: found.summary,
        guide: found.guide
          ? found.guide
          : `未为「${found.name || found.path}」配置详细使用说明。请自行查阅帮助（例如使用 --help）或搜索资料。`,
      };
    },
  };

  try {
    ctx.effect(
      () => ctx.systemPrompt.section({
        name: SECTION_NAME,
        order: SECTION_ORDER,
        interpolate: false,
        text: () => buildText(),
      }),
      'policy-presets:rules',
    );
  } catch (error) {
    warn(`注册提示词 section 失败: ${error?.message ?? String(error)}`);
  }

  try {
    ctx.effect(
      () => ctx.tools.register(guideTool),
      'policy-presets:read-tool-guide',
    );
  } catch (error) {
    warn(`注册 read_tool_guide 失败: ${error?.message ?? String(error)}`);
  }

  ctx.inject(['settings'], (child) => {
    child.effect(
      () => child.settings.configure({ auto: false }, ctx.fiber),
      'policy-presets:settings',
    );
  });
}
