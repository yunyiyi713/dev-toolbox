import { generatePassword, generateUuids } from '../core/idPasswordGen.js';

export const idPasswordTool = {
  id: 'id-password',
  name: '密码与 UUID 生成器',
  category: '安全与生成',
  description: '基于 Web Crypto API 的密码学安全随机密码与批量 UUID v4 生成。',
  keywords: ['password', 'uuid', 'guid', 'random', 'crypto', '密码', '随机数'],

  render(container, ctx) {
    container.innerHTML = `
      <div class="stack-grid">
        <section class="panel">
          <div class="panel-header">
            <span>安全密码生成</span>
            <span class="meta-text" id="pw-strength"></span>
          </div>
          <div class="panel-body">
            <div class="output-row">
              <input id="pw-output" class="code-input" type="text" readonly aria-label="生成的密码">
              <button type="button" class="btn btn-primary" id="pw-gen-btn">重新生成</button>
              <button type="button" class="btn" id="pw-copy-btn">复制</button>
            </div>
            <div class="control-row">
              <label class="inline-field">
                长度：<strong id="pw-length-val">16</strong>
                <input type="range" id="pw-length" min="4" max="64" value="16">
              </label>
            </div>
            <div class="checkbox-group">
              <label class="inline-check"><input type="checkbox" id="pw-upper" checked> 大写字母 (A-Z)</label>
              <label class="inline-check"><input type="checkbox" id="pw-lower" checked> 小写字母 (a-z)</label>
              <label class="inline-check"><input type="checkbox" id="pw-digits" checked> 数字 (0-9)</label>
              <label class="inline-check"><input type="checkbox" id="pw-symbols" checked> 符号 (!@#$...)</label>
              <label class="inline-check"><input type="checkbox" id="pw-ambiguous"> 排除易混淆字符 (0/O/1/l/I)</label>
            </div>
            <div class="status-banner" id="pw-status" hidden></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">批量 UUID v4 生成</div>
          <div class="panel-body">
            <div class="tool-toolbar compact">
              <label class="inline-field">
                数量
                <input type="number" id="uuid-count" class="number-input" min="1" max="50" value="5">
              </label>
              <button type="button" class="btn btn-primary" id="uuid-gen-btn">生成 UUID</button>
              <button type="button" class="btn" id="uuid-copy-btn">复制全部</button>
            </div>
            <textarea id="uuid-output" class="code-area short" readonly spellcheck="false"></textarea>
          </div>
        </section>
      </div>
    `;

    const pwOutputEl = container.querySelector('#pw-output');
    const pwStrengthEl = container.querySelector('#pw-strength');
    const pwLengthEl = container.querySelector('#pw-length');
    const pwLengthValEl = container.querySelector('#pw-length-val');
    const pwStatusEl = container.querySelector('#pw-status');

    const uuidCountEl = container.querySelector('#uuid-count');
    const uuidOutputEl = container.querySelector('#uuid-output');

    const runPassword = (record = false) => {
      try {
        const result = generatePassword({
          length: Number(pwLengthEl.value),
          upper: container.querySelector('#pw-upper').checked,
          lower: container.querySelector('#pw-lower').checked,
          digits: container.querySelector('#pw-digits').checked,
          symbols: container.querySelector('#pw-symbols').checked,
          excludeAmbiguous: container.querySelector('#pw-ambiguous').checked
        });
        pwOutputEl.value = result.password;
        pwStrengthEl.textContent = `强度：${result.strength}（约 ${result.entropyBits} bits）`;
        pwStatusEl.hidden = true;
        if (record) {
          ctx.recordHistory(`生成 ${pwLengthEl.value} 位密码（${result.strength}）`);
        }
      } catch (error) {
        pwStatusEl.hidden = false;
        pwStatusEl.className = 'status-banner is-error';
        pwStatusEl.textContent = error instanceof Error ? error.message : String(error);
      }
    };

    const runUuid = (record = false) => {
      const raw = Number(uuidCountEl.value);
      const count = Number.isInteger(raw) ? Math.min(50, Math.max(1, raw)) : 1;
      uuidCountEl.value = String(count);
      const list = generateUuids(count);
      uuidOutputEl.value = list.join('\n');
      if (record) {
        ctx.recordHistory(`生成 ${count} 个 UUID v4`);
      }
    };

    pwLengthEl.addEventListener('input', () => {
      pwLengthValEl.textContent = pwLengthEl.value;
      runPassword(false);
    });
    ['#pw-upper', '#pw-lower', '#pw-digits', '#pw-symbols', '#pw-ambiguous'].forEach((selector) => {
      container.querySelector(selector).addEventListener('change', () => runPassword(false));
    });
    container.querySelector('#pw-gen-btn').addEventListener('click', () => runPassword(true));
    container.querySelector('#pw-copy-btn').addEventListener('click', () => ctx.copy(pwOutputEl.value));

    container.querySelector('#uuid-gen-btn').addEventListener('click', () => runUuid(true));
    container.querySelector('#uuid-copy-btn').addEventListener('click', () => ctx.copy(uuidOutputEl.value));

    runPassword(false);
    runUuid(false);
  }
};
