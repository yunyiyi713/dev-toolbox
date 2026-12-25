import { formatJson, minifyJson } from '../core/jsonFormatter.js';

const sampleJson = `{"project":"DevToolbox","version":"1.0.0","features":["JSON 格式化","Base64 编解码","Markdown 预览","密码/UUID 生成","时间戳转换"],"author":{"name":"Software Eng Student","grade":"大一"}}`;

export const jsonTool = {
  id: 'json-formatter',
  name: 'JSON 格式化与校验',
  category: '数据与文本',
  description: '美化、压缩、按键名排序并实时检测语法错误行列位置。',
  keywords: ['json', 'format', 'minify', 'validate', '格式化', '校验', '压缩'],

  render(container, ctx) {
    container.innerHTML = `
      <div class="tool-toolbar">
        <label class="inline-field">
          缩进
          <select id="json-indent" class="select">
            <option value="2" selected>2 空格</option>
            <option value="4">4 空格</option>
          </select>
        </label>
        <label class="inline-check">
          <input type="checkbox" id="json-sort-keys">
          按键名排序
        </label>
        <button type="button" class="btn btn-primary" id="json-format-btn">格式化</button>
        <button type="button" class="btn" id="json-minify-btn">压缩</button>
        <button type="button" class="btn" id="json-sample-btn">填充示例</button>
        <button type="button" class="btn" id="json-clear-btn">清空</button>
        <button type="button" class="btn" id="json-copy-btn">复制结果</button>
      </div>

      <div class="status-banner" id="json-status" hidden></div>

      <div class="split-grid">
        <div class="panel">
          <div class="panel-header">输入 JSON</div>
          <textarea id="json-input" class="code-area" spellcheck="false" placeholder='粘贴 JSON 内容，例如 {"hello": "world"}'></textarea>
        </div>
        <div class="panel">
          <div class="panel-header">
            <span>输出结果</span>
            <span class="meta-text" id="json-stats"></span>
          </div>
          <textarea id="json-output" class="code-area" spellcheck="false" readonly placeholder="处理结果将显示在这里"></textarea>
        </div>
      </div>
    `;

    const inputEl = container.querySelector('#json-input');
    const outputEl = container.querySelector('#json-output');
    const indentEl = container.querySelector('#json-indent');
    const sortKeysEl = container.querySelector('#json-sort-keys');
    const statusEl = container.querySelector('#json-status');
    const statsEl = container.querySelector('#json-stats');

    const showResult = (result, actionLabel) => {
      if (!result.ok) {
        statusEl.hidden = false;
        statusEl.className = 'status-banner is-error';
        statusEl.textContent = result.error;
        outputEl.value = '';
        statsEl.textContent = '';
        return;
      }
      statusEl.hidden = false;
      statusEl.className = 'status-banner is-success';
      statusEl.textContent = `校验通过：已${actionLabel}`;
      outputEl.value = result.output;
      statsEl.textContent = `${result.stats.bytes} B · ${result.stats.keys} 键 · 深度 ${result.stats.depth}`;
      ctx.recordHistory(`${actionLabel} (${result.stats.keys} 键)`);
    };

    container.querySelector('#json-format-btn').addEventListener('click', () => {
      const result = formatJson(inputEl.value, {
        indent: Number(indentEl.value),
        sortKeys: sortKeysEl.checked
      });
      showResult(result, '格式化');
    });

    container.querySelector('#json-minify-btn').addEventListener('click', () => {
      const result = minifyJson(inputEl.value);
      showResult(result, '压缩');
    });

    container.querySelector('#json-sample-btn').addEventListener('click', () => {
      inputEl.value = sampleJson;
      const result = formatJson(sampleJson, {
        indent: Number(indentEl.value),
        sortKeys: sortKeysEl.checked
      });
      showResult(result, '格式化');
    });

    container.querySelector('#json-clear-btn').addEventListener('click', () => {
      inputEl.value = '';
      outputEl.value = '';
      statsEl.textContent = '';
      statusEl.hidden = true;
      inputEl.focus();
    });

    container.querySelector('#json-copy-btn').addEventListener('click', () => {
      if (!outputEl.value) {
        ctx.toast('没有可复制的结果');
        return;
      }
      ctx.copy(outputEl.value);
    });

    inputEl.value = ctx.initialInput || sampleJson;
    showResult(formatJson(inputEl.value, { indent: 2 }), '格式化');
  }
};
