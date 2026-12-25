import { renderMarkdown } from '../core/markdownParser.js';

const defaultMarkdown = `# 欢迎使用 DevToolbox

这是一个 **零依赖**、安全转义的 *Markdown 实时预览* 工具。

> 所有输入都会先经过 HTML 转义，并拦截 \`javascript:\` 等危险链接协议。

## 支持语法
- 标题（\`#\` ~ \`######\`）
- **粗体**、*斜体*、~~删除线~~ 与 \`行内代码\`
- 围栏代码块与引用块
- 安全超链接：[GitHub](https://github.com)

1. 左侧编辑 Markdown
2. 右侧实时预览
3. 一键复制生成 HTML

\`\`\`js
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`
`;

export const markdownTool = {
  id: 'markdown-preview',
  name: 'Markdown 实时预览',
  category: '数据与文本',
  description: '纯 JS 安全解析 Markdown，支持防 XSS 转义与一键复制 HTML。',
  keywords: ['markdown', 'md', 'preview', 'html', '预览', '笔记'],

  render(container, ctx) {
    container.innerHTML = `
      <div class="tool-toolbar">
        <button type="button" class="btn btn-primary" id="md-copy-html-btn">复制 HTML</button>
        <button type="button" class="btn" id="md-copy-raw-btn">复制原文</button>
        <button type="button" class="btn" id="md-sample-btn">重置示例</button>
        <button type="button" class="btn" id="md-clear-btn">清空</button>
        <span class="meta-text" id="md-stats"></span>
      </div>

      <div class="split-grid">
        <div class="panel">
          <div class="panel-header">Markdown 编辑</div>
          <textarea id="md-input" class="code-area" spellcheck="false" placeholder="在这里输入 Markdown 内容"></textarea>
        </div>
        <div class="panel">
          <div class="panel-header">实时预览</div>
          <div id="md-preview" class="markdown-body"></div>
        </div>
      </div>
    `;

    const inputEl = container.querySelector('#md-input');
    const previewEl = container.querySelector('#md-preview');
    const statsEl = container.querySelector('#md-stats');
    let latestHtml = '';

    const updatePreview = () => {
      const text = inputEl.value;
      latestHtml = renderMarkdown(text);
      previewEl.innerHTML = latestHtml || '<p class="meta-text">预览内容为空</p>';
      statsEl.textContent = `${text.length} 字符`;
    };

    inputEl.addEventListener('input', updatePreview);

    container.querySelector('#md-copy-html-btn').addEventListener('click', () => {
      if (!latestHtml) {
        ctx.toast('没有可复制的 HTML');
        return;
      }
      ctx.copy(latestHtml);
      ctx.recordHistory('复制 Markdown HTML');
    });

    container.querySelector('#md-copy-raw-btn').addEventListener('click', () => {
      if (!inputEl.value) {
        ctx.toast('没有可复制的原文');
        return;
      }
      ctx.copy(inputEl.value);
    });

    container.querySelector('#md-sample-btn').addEventListener('click', () => {
      inputEl.value = defaultMarkdown;
      updatePreview();
    });

    container.querySelector('#md-clear-btn').addEventListener('click', () => {
      inputEl.value = '';
      updatePreview();
      inputEl.focus();
    });

    inputEl.value = ctx.initialInput || defaultMarkdown;
    updatePreview();
  }
};
