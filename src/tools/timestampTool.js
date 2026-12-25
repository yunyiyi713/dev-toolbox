import { parseTimestamp, dateToTimestamp } from '../core/timestamp.js';

export const timestampTool = {
  id: 'timestamp',
  name: '时间戳转换',
  category: '编码与转换',
  description: '自动识别 10 位秒级与 13 位毫秒级时间戳，支持本地时间 / UTC / ISO 互转。',
  keywords: ['timestamp', 'unix', 'date', 'time', '时间戳', '日期'],

  render(container, ctx) {
    const now = Date.now();
    container.innerHTML = `
      <div class="stack-grid">
        <section class="panel">
          <div class="panel-header">
            <span>当前 Unix 时间戳</span>
            <button type="button" class="btn btn-sm" id="ts-now-refresh">刷新</button>
          </div>
          <div class="panel-body kv-grid">
            <div class="kv-item">
              <span class="kv-label">秒级 (10 位)</span>
              <code id="ts-now-sec">${Math.floor(now / 1000)}</code>
              <button type="button" class="btn btn-sm" id="ts-copy-sec">复制</button>
            </div>
            <div class="kv-item">
              <span class="kv-label">毫秒级 (13 位)</span>
              <code id="ts-now-ms">${now}</code>
              <button type="button" class="btn btn-sm" id="ts-copy-ms">复制</button>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">时间戳 → 日期时间</div>
          <div class="panel-body">
            <div class="output-row">
              <input id="ts-input" class="code-input" type="text" placeholder="输入 10 位秒级或 13 位毫秒级时间戳" value="${Math.floor(now / 1000)}">
              <button type="button" class="btn btn-primary" id="ts-parse-btn">转换</button>
            </div>
            <div class="status-banner" id="ts-parse-status" hidden></div>
            <div id="ts-parse-result" class="kv-grid"></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">日期时间 → 时间戳</div>
          <div class="panel-body">
            <div class="output-row">
              <input id="date-input" class="code-input" type="text" placeholder="例如：2026-12-25 20:30:00">
              <button type="button" class="btn btn-primary" id="date-convert-btn">转换</button>
            </div>
            <div class="status-banner" id="date-convert-status" hidden></div>
            <div id="date-convert-result" class="kv-grid"></div>
          </div>
        </section>
      </div>
    `;

    const nowSecEl = container.querySelector('#ts-now-sec');
    const nowMsEl = container.querySelector('#ts-now-ms');
    const tsInputEl = container.querySelector('#ts-input');
    const tsStatusEl = container.querySelector('#ts-parse-status');
    const tsResultEl = container.querySelector('#ts-parse-result');
    const dateInputEl = container.querySelector('#date-input');
    const dateStatusEl = container.querySelector('#date-convert-status');
    const dateResultEl = container.querySelector('#date-convert-result');

    const renderKvRows = (targetEl, rows) => {
      targetEl.innerHTML = '';
      for (const [label, value] of rows) {
        const row = document.createElement('div');
        row.className = 'kv-item';
        const labelEl = document.createElement('span');
        labelEl.className = 'kv-label';
        labelEl.textContent = label;
        const codeEl = document.createElement('code');
        codeEl.textContent = String(value);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-sm';
        btn.textContent = '复制';
        btn.addEventListener('click', () => ctx.copy(String(value)));
        row.append(labelEl, codeEl, btn);
        targetEl.append(row);
      }
    };

    const runParse = (record = false) => {
      const result = parseTimestamp(tsInputEl.value);
      if (!result.ok) {
        tsStatusEl.hidden = false;
        tsStatusEl.className = 'status-banner is-error';
        tsStatusEl.textContent = result.error;
        tsResultEl.innerHTML = '';
        return;
      }
      tsStatusEl.hidden = false;
      tsStatusEl.className = 'status-banner is-success';
      tsStatusEl.textContent = `已识别为${result.unit === 'seconds' ? '秒级' : '毫秒级'}时间戳（${result.relative}）`;
      renderKvRows(tsResultEl, [
        ['本地时间', result.local],
        ['ISO 8601', result.iso],
        ['UTC 时间', result.utc],
        ['秒级 / 毫秒级', `${result.seconds} / ${result.milliseconds}`]
      ]);
      if (record) {
        ctx.recordHistory(`时间戳 ${tsInputEl.value} → ${result.local}`);
      }
    };

    const runDateConvert = (record = false) => {
      const result = dateToTimestamp(dateInputEl.value);
      if (!result.ok) {
        dateStatusEl.hidden = false;
        dateStatusEl.className = 'status-banner is-error';
        dateStatusEl.textContent = result.error;
        dateResultEl.innerHTML = '';
        return;
      }
      dateStatusEl.hidden = false;
      dateStatusEl.className = 'status-banner is-success';
      dateStatusEl.textContent = `转换成功：${result.local}`;
      renderKvRows(dateResultEl, [
        ['秒级时间戳', result.seconds],
        ['毫秒级时间戳', result.milliseconds],
        ['ISO 8601', result.iso]
      ]);
      if (record) {
        ctx.recordHistory(`日期 ${dateInputEl.value} → ${result.seconds}`);
      }
    };

    const refreshNow = () => {
      const current = Date.now();
      nowSecEl.textContent = String(Math.floor(current / 1000));
      nowMsEl.textContent = String(current);
    };

    container.querySelector('#ts-now-refresh').addEventListener('click', refreshNow);
    container.querySelector('#ts-copy-sec').addEventListener('click', () => ctx.copy(nowSecEl.textContent));
    container.querySelector('#ts-copy-ms').addEventListener('click', () => ctx.copy(nowMsEl.textContent));
    container.querySelector('#ts-parse-btn').addEventListener('click', () => runParse(true));
    container.querySelector('#date-convert-btn').addEventListener('click', () => runDateConvert(true));

    const initialParsed = parseTimestamp(now);
    dateInputEl.value = initialParsed.local;
    if (ctx.initialInput) {
      tsInputEl.value = ctx.initialInput;
    }
    runParse(false);
    runDateConvert(false);
  }
};
