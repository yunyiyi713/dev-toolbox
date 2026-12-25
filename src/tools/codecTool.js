import {
  encodeBase64,
  decodeBase64,
  encodeUrl,
  decodeUrl,
  escapeHtml,
  unescapeHtml
} from '../core/codec.js';

const modeConfig = {
  base64: {
    label: 'Base64 (UTF-8)',
    encode: encodeBase64,
    decode: decodeBase64,
    sample: '你好，软件工程！Hello DevToolbox 🚀'
  },
  url: {
    label: 'URL 编码',
    encode: encodeUrl,
    decode: decodeUrl,
    sample: 'https://example.com/search?q=数据结构&page=1'
  },
  html: {
    label: 'HTML 实体',
    encode: escapeHtml,
    decode: unescapeHtml,
    sample: '<div class="card">5 > 3 & "safe"</div>'
  }
};

export const codecTool = {
  id: 'codec',
  name: 'Base64 / URL / HTML 编解码',
  category: '编码与转换',
  description: '支持完整 UTF-8 中文与 emoji 的 Base64、URL 及 HTML 实体双向转换。',
  keywords: ['base64', 'url', 'html', 'encode', 'decode', '编解码', '转义'],

  render(container, ctx) {
    container.innerHTML = `
      <div class="tool-toolbar">
        <div class="segmented" role="tablist" aria-label="编码模式">
          <button type="button" class="seg-btn is-active" data-mode="base64">Base64</button>
          <button type="button" class="seg-btn" data-mode="url">URL</button>
          <button type="button" class="seg-btn" data-mode="html">HTML 实体</button>
        </div>
        <button type="button" class="btn btn-primary" id="codec-encode-btn">编码 →</button>
        <button type="button" class="btn" id="codec-decode-btn">← 解码</button>
        <button type="button" class="btn" id="codec-swap-btn">交换内容</button>
        <button type="button" class="btn" id="codec-copy-btn">复制结果</button>
      </div>

      <div class="status-banner" id="codec-status" hidden></div>

      <div class="split-grid">
        <div class="panel">
          <div class="panel-header">原文 / 输入</div>
          <textarea id="codec-input" class="code-area" spellcheck="false" placeholder="输入需要编码或解码的内容"></textarea>
        </div>
        <div class="panel">
          <div class="panel-header">转换结果</div>
          <textarea id="codec-output" class="code-area" spellcheck="false" readonly placeholder="转换结果将显示在这里"></textarea>
        </div>
      </div>
    `;

    let currentMode = 'base64';
    const inputEl = container.querySelector('#codec-input');
    const outputEl = container.querySelector('#codec-output');
    const statusEl = container.querySelector('#codec-status');
    const modeButtons = container.querySelectorAll('.seg-btn');

    const run = (direction) => {
      const cfg = modeConfig[currentMode];
      try {
        const result = direction === 'encode' ? cfg.encode(inputEl.value) : cfg.decode(inputEl.value);
        outputEl.value = result;
        statusEl.hidden = false;
        statusEl.className = 'status-banner is-success';
        statusEl.textContent = `${cfg.label} ${direction === 'encode' ? '编码' : '解码'}完成`;
        ctx.recordHistory(`${cfg.label} ${direction === 'encode' ? '编码' : '解码'}`);
      } catch (error) {
        outputEl.value = '';
        statusEl.hidden = false;
        statusEl.className = 'status-banner is-error';
        statusEl.textContent = error instanceof Error ? error.message : String(error);
      }
    };

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentMode = btn.dataset.mode;
        modeButtons.forEach((item) => item.classList.toggle('is-active', item === btn));
        inputEl.value = modeConfig[currentMode].sample;
        run('encode');
      });
    });

    container.querySelector('#codec-encode-btn').addEventListener('click', () => run('encode'));
    container.querySelector('#codec-decode-btn').addEventListener('click', () => run('decode'));
    container.querySelector('#codec-swap-btn').addEventListener('click', () => {
      const temp = inputEl.value;
      inputEl.value = outputEl.value;
      outputEl.value = temp;
    });
    container.querySelector('#codec-copy-btn').addEventListener('click', () => {
      if (!outputEl.value) {
        ctx.toast('没有可复制的结果');
        return;
      }
      ctx.copy(outputEl.value);
    });

    if (ctx.initialMode && modeConfig[ctx.initialMode]) {
      currentMode = ctx.initialMode;
      modeButtons.forEach((item) => item.classList.toggle('is-active', item.dataset.mode === currentMode));
    }
    if (ctx.initialInput) {
      inputEl.value = ctx.initialInput;
      run('decode');
    } else {
      inputEl.value = modeConfig[currentMode].sample;
      run('encode');
    }
  }
};
