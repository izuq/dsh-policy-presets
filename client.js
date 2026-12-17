/**
 * dsh-policy-presets —— Client 半。
 * 配置界面，三处设置：
 *   1. 全局强制中文思考（开关）
 *   2. 全局预设提示词（默认值为插件内置的 default-prompt.md）
 *   3. 电脑工具列表：分条增删；每条含名称、调用位置、简短说明、详细使用说明
 * 两个入口（内容相同）：
 *   - 「设置」侧栏的 section（slot `settings.section`）
 *   - 插件详情页的配置卡片（slot `plugins.bundle.config`）
 */

window.__ModuleLoader__.load({
  id: 'dsh-policy-presets',

  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** locale 命名空间 */
    const NS = 'policyPresets';

    /** 配置表单的 entryId：cordis 行 id === 包名 */
    const ENTRY_ID = 'dsh-policy-presets';

    const zh = {
      nav: '策略预设',
      'card.title': '策略预设',
      'card.summary': '全局中文思考、预设提示词与电脑工具',
      'card.description': '只保留三项全局设置；保存后下一模型步生效，无需改代码。',
      'state.loading': '正在读取配置…',
      'state.unavailable': '配置暂不可用（插件未启用或尚未加载完成）',
      'state.readOnly': '当前配置为只读，无法保存。',
      'field.language': '强制中文思考',
      'field.languageHint': '开启后，全局追加“强制使用简体中文进行内部推理、回答与工具调用描述”的规则。',
      'field.systemPrompt': '全局预设提示词',
      'field.systemPromptHint': '默认值为插件内置的 default-prompt.md（原工作目录 AGENTS.md 的内容），可在每个对话与其他工作目录下生效；可直接修改，保存后以此为准。',
      'field.computerTools': '电脑工具',
      'field.computerToolsHint': '分条列出给 agent 的工具：名称、调用位置与简短说明会写入系统提示；详细使用说明只在 agent 用到该工具时通过 read_tool_guide 读取。',
      'tools.empty': '尚未添加工具。点击“添加工具”新建一条。',
      'tools.item': '工具 {n}',
      'tools.name': '名称',
      'tools.path': '调用位置（可执行文件路径或调用方式）',
      'tools.summary': '简短说明（写入系统提示）',
      'tools.guide': '详细使用说明（仅 agent 调用 read_tool_guide 时读取）',
      'tools.add': '添加工具',
      'tools.remove': '删除',
      'tools.placeholderName': '例如：下载器',
      'tools.placeholderPath': '例如：D:\\app\\Rayburst\\aria2-next.exe',
      'tools.placeholderSummary': '一句话说明这个工具是什么、什么时候用',
      'tools.placeholderGuide': '详细参数、示例命令、注意事项等；agent 用到时才读取',
      'action.save': '保存',
      'action.discard': '还原',
      'status.saved': '已保存',
      'status.saving': '保存中…',
      'status.dirty': '有未保存的更改',
      'error.saveFailed': '保存失败：配置可能已变化，请重新载入后再试。',
      'error.exception': '保存失败：{message}',
      'summary': '中文思考：{lang} · 提示词：{prompt} · 电脑工具：{tools} 个',
      'summary.on': '开',
      'summary.off': '关',
      'summary.set': '已设置',
      'summary.empty': '空',
    };

    const en = {
      nav: 'Policy Settings',
      'card.title': 'Policy Settings',
      'card.summary': 'Global Chinese thinking, preset prompt and computer tools',
      'card.description': 'Only three global settings; changes take effect on the next model step after saving, with no code edits.',
      'state.loading': 'Loading configuration…',
      'state.unavailable': 'Configuration unavailable (plugin disabled or not loaded yet)',
      'state.readOnly': 'Configuration is read-only; cannot save.',
      'field.language': 'Force Chinese thinking',
      'field.languageHint': 'When on, appends a rule requiring Simplified Chinese for internal reasoning, replies and tool-call descriptions.',
      'field.systemPrompt': 'Global preset prompt',
      'field.systemPromptHint': 'Defaults to the plugin bundled default-prompt.md (the former workspace AGENTS.md), so it applies to every conversation and working directory; edit and save to override.',
      'field.computerTools': 'Computer tools',
      'field.computerToolsHint': 'Per-tool entries: name, invocation location and short summary go into the system prompt; detailed usage is only read through read_tool_guide when the agent uses that tool.',
      'tools.empty': 'No tools yet. Click "Add tool" to create one.',
      'tools.item': 'Tool {n}',
      'tools.name': 'Name',
      'tools.path': 'Invocation location (executable path or how to call it)',
      'tools.summary': 'Short summary (written into the system prompt)',
      'tools.guide': 'Detailed usage (only read when the agent calls read_tool_guide)',
      'tools.add': 'Add tool',
      'tools.remove': 'Remove',
      'tools.placeholderName': 'e.g. Downloader',
      'tools.placeholderPath': 'e.g. D:\\app\\Rayburst\\aria2-next.exe',
      'tools.placeholderSummary': 'One sentence on what this tool is and when to use it',
      'tools.placeholderGuide': 'Detailed parameters, example commands, caveats; read only when needed',
      'action.save': 'Save',
      'action.discard': 'Revert',
      'status.saved': 'Saved',
      'status.saving': 'Saving…',
      'status.dirty': 'Unsaved changes',
      'error.saveFailed': 'Save failed: configuration may have changed; reload and try again.',
      'error.exception': 'Save failed: {message}',
      'summary': 'Chinese thinking: {lang} · Prompt: {prompt} · Tools: {tools}',
      'summary.on': 'on',
      'summary.off': 'off',
      'summary.set': 'set',
      'summary.empty': 'empty',
    };

    function format(template, vars) {
      if (typeof template !== 'string') return '';
      if (!vars) return template;
      return template.replace(/\{(\w+)\}/g, (whole, name) => (
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole
      ));
    }

    function bindTranslator(locale) {
      if (locale && typeof locale.bind === 'function') {
        try {
          const bound = locale.bind(NS);
          if (typeof bound === 'function') return bound;
        } catch {}
      }
      return (key, vars) => format(zh[key] ?? key, vars);
    }

    const CSS = `
.pp-card { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid var(--dsw-alias-settings-card-stroke); border-radius: 10px; background: var(--dsw-alias-settings-card-fill); color: var(--dsw-alias-label-primary); font-size: 13px; }
.pp-summary { color: var(--dsw-alias-label-primary); font-size: 13px; }
.pp-title { margin: 0; font-size: 14px; font-weight: 600; }
.pp-desc { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.pp-field { display: flex; flex-direction: column; gap: 6px; }
.pp-label { font-size: 13px; font-weight: 500; }
.pp-textarea { width: 100%; min-height: 96px; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; resize: vertical; }
.pp-textarea-prompt { min-height: 220px; }
.pp-textarea-guide { min-height: 80px; }
.pp-input { width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; }
.pp-textarea:focus-visible, .pp-input:focus-visible, .pp-button:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.pp-hint { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.pp-check { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.pp-check input[type='checkbox'] { accent-color: var(--dsw-alias-state-business-primary); }
.pp-button { padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.pp-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.pp-button:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.pp-button-primary { border-color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-interactive-bg-hover-accent); }
.pp-actions { display: flex; justify-content: flex-end; gap: 8px; }
.pp-status { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }
.pp-error { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-state-error-primary); }
.pp-saved { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-state-success-primary); }
.pp-tools { display: flex; flex-direction: column; gap: 10px; }
.pp-tool { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; }
.pp-tool-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pp-tool-toggle { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; padding: 0; border: none; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
.pp-tool-caret { flex: none; width: 12px; font-size: 10px; line-height: 1; color: var(--dsw-alias-label-tertiary); }
.pp-tool-title { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pp-tool-body { display: flex; flex-direction: column; gap: 6px; }
`;

    // —— 配置表单读取与订阅 ——

    function readSnapshot(form) {
      if (form && typeof form.getSnapshot === 'function') {
        try {
          const snapshot = form.getSnapshot();
          if (snapshot && typeof snapshot === 'object') return snapshot;
        } catch {}
      }
      return { status: 'loading', value: undefined, writable: false };
    }

    function useFormSnapshot(form) {
      const [snapshot, setSnapshot] = React.useState(() => readSnapshot(form));
      React.useEffect(() => {
        if (!form || typeof form.subscribe !== 'function') return undefined;
        let alive = true;
        const sync = () => {
          if (alive) setSnapshot(readSnapshot(form));
        };
        sync();
        const dispose = form.subscribe(sync);
        return () => {
          alive = false;
          if (typeof dispose === 'function') dispose();
        };
      }, [form]);
      return snapshot;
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

    function draftFromValues(values) {
      const v = values && typeof values === 'object' ? values : {};
      return {
        languageRule: v.languageRule !== false,
        systemPrompt: typeof v.systemPrompt === 'string' ? v.systemPrompt : '',
        tools: Array.isArray(v.tools) ? v.tools.map(normalizeTool) : [],
      };
    }

    function buildOps(draft) {
      return [
        { op: 'set', path: ['languageRule'], value: draft.languageRule !== false },
        { op: 'set', path: ['systemPrompt'], value: typeof draft.systemPrompt === 'string' ? draft.systemPrompt : '' },
        { op: 'set', path: ['tools'], value: (Array.isArray(draft.tools) ? draft.tools : []).map(normalizeTool) },
      ];
    }

    // —— 设置卡片组件 ——

    function SettingsCard(props) {
      const t = props.t || bindTranslator(null);
      const form = props.form;
      const snapshot = useFormSnapshot(form);

      const [draft, setDraft] = React.useState(null);
      const [dirty, setDirty] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [pending, setPending] = React.useState(false);
      const [saved, setSaved] = React.useState(false);
      const [expanded, setExpanded] = React.useState(null);

      const status = snapshot && snapshot.status;
      const values = (snapshot && snapshot.value) || {};

      if (props.view === 'summary') {
        if (status === 'ready' && values && typeof values === 'object') {
          const lang = values.languageRule !== false ? t('summary.on') : t('summary.off');
          const prompt = typeof values.systemPrompt === 'string' && values.systemPrompt.trim() ? t('summary.set') : t('summary.empty');
          const tools = Array.isArray(values.tools) ? values.tools.length : 0;
          return h('div', { className: 'pp-summary' }, t('summary', { lang, prompt, tools }));
        }
        return h('div', { className: 'pp-summary' }, t('card.summary'));
      }

      if (status === 'loading') {
        return h('div', { className: 'pp-card' },
          h('style', null, CSS),
          h('p', { className: 'pp-status', role: 'status' }, t('state.loading')),
        );
      }
      if (status === 'unavailable') {
        return h('div', { className: 'pp-card' },
          h('style', null, CSS),
          h('p', { className: 'pp-status', role: 'status' }, t('state.unavailable')),
        );
      }

      const readOnly = snapshot && snapshot.writable === false;
      const view = draft || draftFromValues(values);

      const change = (patchOrFn) => {
        setSaved(false);
        setError(null);
        setDirty(true);
        setDraft((prev) => {
          const base = prev || draftFromValues(values);
          const patch = typeof patchOrFn === 'function' ? patchOrFn(base) : patchOrFn;
          return { ...base, ...patch };
        });
      };

      const updateTool = (index, patch) => change((base) => ({
        tools: base.tools.map((tool, i) => (i === index ? { ...tool, ...patch } : tool)),
      }));

      const addTool = () => {
        const nextIndex = view.tools.length;
        change((base) => ({
          tools: [...base.tools, { name: '', path: '', summary: '', guide: '' }],
        }));
        setExpanded(nextIndex);
      };

      const removeTool = (index) => {
        change((base) => ({
          tools: base.tools.filter((_, i) => i !== index),
        }));
        setExpanded((prev) => (
          prev === null ? null : prev === index ? null : prev > index ? prev - 1 : prev
        ));
      };

      const discard = () => {
        setDraft(null);
        setDirty(false);
        setError(null);
        setSaved(false);
        setExpanded(null);
      };

      const save = async () => {
        if (readOnly || pending) return;
        setError(null);
        setSaved(false);
        setPending(true);
        try {
          const ops = buildOps(view);
          let ok = false;
          if (typeof props.onMutate === 'function') {
            ok = await props.onMutate(ops);
          } else if (form && typeof form.mutate === 'function') {
            ok = await form.mutate(ops);
          }
          if (ok === false) {
            setError(t('error.saveFailed'));
            return;
          }
          setDirty(false);
          setDraft(null);
          setSaved(true);
        } catch (err) {
          const message = err && err.message ? err.message : String(err);
          setError(t('error.exception', { message }));
        } finally {
          setPending(false);
        }
      };

      const textField = (label, value, placeholder, className, onChange) => h('label', { className: 'pp-field' },
        h('span', { className: 'pp-label' }, label),
        className === 'pp-input'
          ? h('input', {
            type: 'text',
            className: 'pp-input',
            value,
            placeholder,
            disabled: readOnly,
            spellCheck: false,
            onChange: (e) => onChange(e.target.value),
          })
          : h('textarea', {
            className,
            value,
            placeholder,
            disabled: readOnly,
            spellCheck: false,
            onChange: (e) => onChange(e.target.value),
          }),
      );

      const toolCards = view.tools.map((tool, index) => {
        const open = expanded === index;
        const displayName = typeof tool.name === 'string' ? tool.name.trim() : '';
        const title = t('tools.item', { n: index + 1 }) + (displayName ? ` · ${displayName}` : '');
        return h('div', { className: 'pp-tool', key: index },
          h('div', { className: 'pp-tool-head' },
            h('button', {
              type: 'button',
              className: 'pp-tool-toggle',
              'aria-expanded': open,
              onClick: () => setExpanded(open ? null : index),
            },
              h('span', { className: 'pp-tool-caret', 'aria-hidden': true }, open ? '▾' : '▸'),
              h('span', { className: 'pp-tool-title' }, title),
            ),
            h('button', {
              type: 'button',
              className: 'pp-button',
              disabled: readOnly,
              onClick: () => removeTool(index),
            }, t('tools.remove')),
          ),
          open
            ? h('div', { className: 'pp-tool-body' },
              textField(t('tools.name'), tool.name, t('tools.placeholderName'), 'pp-input',
                (value) => updateTool(index, { name: value })),
              textField(t('tools.path'), tool.path, t('tools.placeholderPath'), 'pp-input',
                (value) => updateTool(index, { path: value })),
              textField(t('tools.summary'), tool.summary, t('tools.placeholderSummary'), 'pp-input',
                (value) => updateTool(index, { summary: value })),
              textField(t('tools.guide'), tool.guide, t('tools.placeholderGuide'), 'pp-textarea pp-textarea-guide',
                (value) => updateTool(index, { guide: value })),
            )
            : null,
        );
      });

      return h('div', { className: 'pp-card' },
        h('style', null, CSS),
        h('p', { className: 'pp-title' }, t('card.title')),
        h('p', { className: 'pp-desc' }, t('card.description')),
        readOnly ? h('p', { className: 'pp-status' }, t('state.readOnly')) : null,

        h('label', { className: 'pp-check' },
          h('input', {
            type: 'checkbox',
            checked: view.languageRule !== false,
            disabled: readOnly,
            onChange: (e) => change({ languageRule: !!e.target.checked }),
          }),
          h('span', { className: 'pp-label' }, t('field.language')),
        ),
        h('p', { className: 'pp-hint' }, t('field.languageHint')),

        h('label', { className: 'pp-field' },
          h('span', { className: 'pp-label' }, t('field.systemPrompt')),
          h('textarea', {
            className: 'pp-textarea pp-textarea-prompt',
            value: view.systemPrompt,
            disabled: readOnly,
            spellCheck: false,
            onChange: (e) => change({ systemPrompt: e.target.value }),
          }),
          h('span', { className: 'pp-hint' }, t('field.systemPromptHint')),
        ),

        h('div', { className: 'pp-field' },
          h('span', { className: 'pp-label' }, t('field.computerTools')),
          h('span', { className: 'pp-hint' }, t('field.computerToolsHint')),
          view.tools.length
            ? h('div', { className: 'pp-tools' }, toolCards)
            : h('p', { className: 'pp-hint' }, t('tools.empty')),
          h('div', { className: 'pp-actions' },
            h('button', {
              type: 'button',
              className: 'pp-button',
              disabled: readOnly,
              onClick: addTool,
            }, t('tools.add')),
          ),
        ),

        error ? h('p', { className: 'pp-error', role: 'alert' }, error) : null,
        saved ? h('p', { className: 'pp-saved', role: 'status' }, t('status.saved')) : null,
        dirty ? h('p', { className: 'pp-hint' }, t('status.dirty')) : null,

        h('div', { className: 'pp-actions' },
          h('button', {
            type: 'button',
            className: 'pp-button',
            onClick: discard,
            disabled: pending || !dirty,
          }, t('action.discard')),
          h('button', {
            type: 'button',
            className: 'pp-button pp-button-primary',
            onClick: save,
            disabled: readOnly || pending || !dirty,
          }, pending ? t('status.saving') : t('action.save')),
        ),
      );
    }

    // —— 插件入口 ——

    function apply(ctx) {
      let t = bindTranslator(null);
      if (ctx.locale && typeof ctx.locale.register === 'function') {
        try {
          ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'policy-presets: dictionaries');
        } catch {}
        try {
          const bound = ctx.locale.bind(NS);
          if (typeof bound === 'function') t = bound;
        } catch {}
      }

      if (!ctx.configForms || typeof ctx.configForms.whileServed !== 'function') {
        try {
          console.warn('[dsh-policy-presets] configForms 服务不可用：设置卡片未注册。提示词注入不受影响。');
        } catch {}
        return;
      }

      let form = null;
      try {
        form = ctx.configForms.get(ENTRY_ID);
      } catch {
        form = null;
      }

      const injectCard = () => ({
        form,
        onMutate: (ops) => (
          form && typeof form.mutate === 'function'
            ? form.mutate(ops)
            : Promise.resolve(false)
        ),
      });

      // 插件详情页的配置卡片：「设置 → 插件 → dsh-policy-presets」
      ctx.effect(
        () => ctx.configForms.whileServed([ENTRY_ID], () =>
          ctx.slots.inject('plugins.bundle.config', () =>
            ctx.slots.register(
              {
                name: 'plugins.bundle.config',
                key: ENTRY_ID,
                locale: NS,
                inject: injectCard,
              },
              SettingsCard,
            ),
          ),
        ),
        'policy-presets: settings card',
      );

      // 设置侧栏独立 section：「设置 → 策略预设」
      ctx.effect(
        () => ctx.configForms.whileServed([ENTRY_ID], () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: 'policy-presets',
                order: 100,
                label: () => t('nav'),
                locale: NS,
                inject: injectCard,
              },
              SettingsCard,
            ),
          ),
        ),
        'policy-presets: settings section',
      );
    }

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply,
    };
  },
});
