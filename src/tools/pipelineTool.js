import { PIPELINE_OPS, runPipeline } from '../core/pipeline.js';
import {
  BUILTIN_PRESETS,
  getSavedPresets,
  savePreset,
  deletePreset
} from '../state/pipelinePresets.js';

const opLabelMap = new Map(PIPELINE_OPS.map((op) => [op.id, op.label]));
const defaultInput = 'eyJwcm9qZWN0IjoiRGV2VG9vbGJveCIsInBpcGVsaW5lIjp0cnVlLCJzdGVwcyI6WyJiYXNlNjQiLCJqc29uIl19';
const defaultSteps = ['base64-decode', 'json-format-sorted'];

export const pipelineTool = {
  id: 'pipeline',
  name: '管道工作流',
  category: '工作流',
  description: '将多个纯函数工具串联成多步数据处理流水线，支持预设保存与中间结果追踪。',
  keywords: ['pipeline', 'workflow', '管道', '串联', '工作流', '批处理', '组合'],

  render(container, ctx) {
    let steps = Array.isArray(ctx.initialSteps) && ctx.initialSteps.length > 0
      ? [...ctx.initialSteps]
      : [...defaultSteps];

    container.innerHTML = `
      <section class="panel">
        <div class="panel-header">
          <span>常用预设</span>
          <span class="meta-text">点击一键载入并运行</span>
        </div>
        <div class="panel-body">
          <div class="tool-toolbar" id="pipe-presets"></div>
          <div class="output-row">
            <input id="pipe-preset-name" class="code-input" type="text" placeholder="输入名称保存当前步骤组合（例如：JWT 载荷查看）">
            <button type="button" class="btn btn-sm" id="pipe-save-preset-btn">保存当前管道</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <span>处理步骤</span>
          <span class="meta-text" id="pipe-step-count"></span>
        </div>
        <div class="panel-body">
          <div class="pipeline-steps" id="pipe-steps"></div>
          <div class="tool-toolbar">
            <select id="pipe-add-select" class="select" aria-label="选择要添加的步骤"></select>
            <button type="button" class="btn" id="pipe-add-btn">添加步骤</button>
            <button type="button" class="btn btn-primary" id="pipe-run-btn">运行管道</button>
            <button type="button" class="btn" id="pipe-copy-btn">复制最终结果</button>
            <button type="button" class="btn" id="pipe-clear-btn">清空输入</button>
          </div>
        </div>
      </section>

      <div class="status-banner" id="pipe-status" hidden></div>

      <div class="split-grid">
        <div class="panel">
          <div class="panel-header">原始输入</div>
          <textarea id="pipe-input" class="code-area" spellcheck="false" placeholder="粘贴需要多步处理的文本"></textarea>
        </div>
        <div class="panel">
          <div class="panel-header">
            <span>最终输出</span>
            <span class="meta-text" id="pipe-total-ms"></span>
          </div>
          <textarea id="pipe-output" class="code-area" spellcheck="false" readonly placeholder="管道输出将显示在这里"></textarea>
        </div>
      </div>

      <section class="panel">
        <div class="panel-header">中间结果追踪</div>
        <div class="panel-body pipeline-trace" id="pipe-trace"></div>
      </section>
    `;

    const presetsEl = container.querySelector('#pipe-presets');
    const presetNameEl = container.querySelector('#pipe-preset-name');
    const stepsEl = container.querySelector('#pipe-steps');
    const stepCountEl = container.querySelector('#pipe-step-count');
    const addSelectEl = container.querySelector('#pipe-add-select');
    const inputEl = container.querySelector('#pipe-input');
    const outputEl = container.querySelector('#pipe-output');
    const statusEl = container.querySelector('#pipe-status');
    const totalMsEl = container.querySelector('#pipe-total-ms');
    const traceEl = container.querySelector('#pipe-trace');

    for (const op of PIPELINE_OPS) {
      const option = document.createElement('option');
      option.value = op.id;
      option.textContent = op.label;
      addSelectEl.append(option);
    }

    const execute = (record = false) => {
      const result = runPipeline(inputEl.value, steps);
      traceEl.innerHTML = '';

      if (!result.ok) {
        statusEl.hidden = false;
        statusEl.className = 'status-banner is-error';
        const prefix = result.errorStepIndex >= 0
          ? `步骤 ${result.errorStepIndex + 1}（${result.errorStepLabel}）执行失败：`
          : '';
        statusEl.textContent = `${prefix}${result.error}`;
        outputEl.value = '';
        totalMsEl.textContent = '';
      } else {
        statusEl.hidden = false;
        statusEl.className = 'status-banner is-success';
        statusEl.textContent = `管道执行成功：共 ${result.trace.length} 步`;
        outputEl.value = result.output;
        const totalMs = result.trace.reduce((sum, item) => sum + item.ms, 0);
        totalMsEl.textContent = `总耗时 ${totalMs.toFixed(2)} ms`;
        if (record) {
          const summary = steps.map((id) => opLabelMap.get(id) || id).join(' → ');
          ctx.recordHistory(`管道：${summary}`);
        }
      }

      if (result.trace.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'meta-text';
        empty.textContent = '暂无中间结果';
        traceEl.append(empty);
        return;
      }

      result.trace.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'trace-item';
        const head = document.createElement('div');
        head.className = 'trace-head';
        const title = document.createElement('strong');
        title.textContent = `步骤 ${index + 1} · ${item.label}`;
        const ms = document.createElement('span');
        ms.className = 'meta-text';
        ms.textContent = `${item.ms.toFixed(2)} ms`;
        head.append(title, ms);

        const pre = document.createElement('pre');
        pre.className = 'trace-preview';
        const preview = item.output.length > 260 ? `${item.output.slice(0, 260)}…` : item.output;
        pre.textContent = preview || '(空字符串)';
        card.append(head, pre);
        traceEl.append(card);
      });
    };

    const renderSteps = () => {
      stepsEl.innerHTML = '';
      stepCountEl.textContent = `${steps.length} 步`;

      if (steps.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'meta-text';
        empty.textContent = '当前没有步骤，请从下方添加。';
        stepsEl.append(empty);
        return;
      }

      steps.forEach((stepId, index) => {
        const row = document.createElement('div');
        row.className = 'pipeline-step';

        const badge = document.createElement('span');
        badge.className = 'step-index';
        badge.textContent = String(index + 1);

        const label = document.createElement('span');
        label.className = 'step-label';
        label.textContent = opLabelMap.get(stepId) || stepId;

        const actions = document.createElement('div');
        actions.className = 'step-actions';

        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'btn btn-sm';
        upBtn.textContent = '上移';
        upBtn.disabled = index === 0;
        upBtn.addEventListener('click', () => {
          [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]];
          renderSteps();
        });

        const downBtn = document.createElement('button');
        downBtn.type = 'button';
        downBtn.className = 'btn btn-sm';
        downBtn.textContent = '下移';
        downBtn.disabled = index === steps.length - 1;
        downBtn.addEventListener('click', () => {
          [steps[index], steps[index + 1]] = [steps[index + 1], steps[index]];
          renderSteps();
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-sm';
        removeBtn.textContent = '删除';
        removeBtn.addEventListener('click', () => {
          steps.splice(index, 1);
          renderSteps();
        });

        actions.append(upBtn, downBtn, removeBtn);
        row.append(badge, label, actions);
        stepsEl.append(row);
      });
    };

    const renderPresets = () => {
      presetsEl.innerHTML = '';
      const allPresets = [...BUILTIN_PRESETS, ...getSavedPresets()];
      for (const preset of allPresets) {
        const wrap = document.createElement('div');
        wrap.className = 'preset-chip';

        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.className = 'btn btn-sm';
        applyBtn.textContent = preset.name;
        applyBtn.addEventListener('click', () => {
          steps = [...preset.steps];
          renderSteps();
          execute(true);
        });
        wrap.append(applyBtn);

        if (!preset.builtin) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn btn-sm';
          delBtn.textContent = '×';
          delBtn.setAttribute('aria-label', `删除预设 ${preset.name}`);
          delBtn.addEventListener('click', () => {
            deletePreset(preset.id);
            renderPresets();
            ctx.toast('已删除预设');
          });
          wrap.append(delBtn);
        }

        presetsEl.append(wrap);
      }
    };

    container.querySelector('#pipe-save-preset-btn').addEventListener('click', () => {
      const name = presetNameEl.value.trim();
      if (!name) {
        ctx.toast('请先输入预设名称');
        presetNameEl.focus();
        return;
      }
      if (steps.length === 0) {
        ctx.toast('请先添加至少一个步骤');
        return;
      }
      savePreset(name, steps);
      presetNameEl.value = '';
      renderPresets();
      ctx.toast('已保存管道预设');
    });

    container.querySelector('#pipe-add-btn').addEventListener('click', () => {
      steps.push(addSelectEl.value);
      renderSteps();
    });

    container.querySelector('#pipe-run-btn').addEventListener('click', () => execute(true));

    container.querySelector('#pipe-copy-btn').addEventListener('click', () => {
      if (!outputEl.value) {
        ctx.toast('没有可复制的结果');
        return;
      }
      ctx.copy(outputEl.value);
    });

    container.querySelector('#pipe-clear-btn').addEventListener('click', () => {
      inputEl.value = '';
      outputEl.value = '';
      statusEl.hidden = true;
      traceEl.innerHTML = '';
      totalMsEl.textContent = '';
      inputEl.focus();
    });

    inputEl.value = ctx.initialInput || defaultInput;
    renderPresets();
    renderSteps();
    execute(false);
  }
};
