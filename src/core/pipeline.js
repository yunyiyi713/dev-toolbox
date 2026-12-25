import { formatJson, minifyJson } from './jsonFormatter.js';
import {
  encodeBase64,
  decodeBase64,
  encodeUrl,
  decodeUrl,
  escapeHtml,
  unescapeHtml
} from './codec.js';
import { parseTimestamp } from './timestamp.js';
import { renderMarkdown } from './markdownParser.js';

/**
 * 管道工作流支持的原子纯函数步骤
 */
export const PIPELINE_OPS = [
  {
    id: 'base64-decode',
    label: 'Base64 解码',
    run: (input) => decodeBase64(input)
  },
  {
    id: 'base64-encode',
    label: 'Base64 编码',
    run: (input) => encodeBase64(input)
  },
  {
    id: 'url-decode',
    label: 'URL 解码',
    run: (input) => decodeUrl(input)
  },
  {
    id: 'url-encode',
    label: 'URL 编码',
    run: (input) => encodeUrl(input)
  },
  {
    id: 'html-decode',
    label: 'HTML 反转义',
    run: (input) => unescapeHtml(input)
  },
  {
    id: 'html-encode',
    label: 'HTML 转义',
    run: (input) => escapeHtml(input)
  },
  {
    id: 'json-format',
    label: 'JSON 格式化',
    run: (input) => {
      const result = formatJson(input, { indent: 2 });
      if (!result.ok) throw new Error(result.error);
      return result.output;
    }
  },
  {
    id: 'json-format-sorted',
    label: 'JSON 格式化(排序)',
    run: (input) => {
      const result = formatJson(input, { indent: 2, sortKeys: true });
      if (!result.ok) throw new Error(result.error);
      return result.output;
    }
  },
  {
    id: 'json-minify',
    label: 'JSON 压缩',
    run: (input) => {
      const result = minifyJson(input);
      if (!result.ok) throw new Error(result.error);
      return result.output;
    }
  },
  {
    id: 'timestamp-parse',
    label: '时间戳解析',
    run: (input) => {
      const result = parseTimestamp(input);
      if (!result.ok) throw new Error(result.error);
      return `${result.local}\nISO: ${result.iso}\nUTC: ${result.utc}\n${result.relative}`;
    }
  },
  {
    id: 'markdown-html',
    label: 'Markdown 转 HTML',
    run: (input) => renderMarkdown(input)
  }
];

const opMap = new Map(PIPELINE_OPS.map((op) => [op.id, op]));

/**
 * 判断字符串是否为合法 JSON 对象或数组
 */
function isJsonStructure(text) {
  const trimmed = String(text).trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) {
    return false;
  }
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }
}

/**
 * 判断解码后的文本是否大部分为可打印字符（减少 Base64 误判）
 */
function isMostlyPrintable(text) {
  if (!text || text.includes('\uFFFD')) {
    return false;
  }
  let printable = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (
      code === 9 ||
      code === 10 ||
      code === 13 ||
      (code >= 32 && code !== 127)
    ) {
      printable += 1;
    }
  }
  return printable / text.length >= 0.85;
}

/**
 * 按顺序执行多步纯函数管道，记录每步耗时与中间结果，出错时短路并返回定位信息
 */
export function runPipeline(input, stepIds) {
  if (!Array.isArray(stepIds) || stepIds.length === 0) {
    return {
      ok: false,
      output: '',
      error: '请至少添加一个处理步骤',
      errorStepIndex: -1,
      errorStepLabel: '',
      trace: []
    };
  }

  let current = String(input ?? '');
  const trace = [];

  for (let i = 0; i < stepIds.length; i += 1) {
    const stepId = stepIds[i];
    const op = opMap.get(stepId);
    if (!op) {
      return {
        ok: false,
        output: '',
        error: `未知的处理步骤：${stepId}`,
        errorStepIndex: i,
        errorStepLabel: stepId,
        trace
      };
    }

    const start = performance.now();
    try {
      const next = op.run(current);
      const ms = Math.round((performance.now() - start) * 100) / 100;
      trace.push({ stepId: op.id, label: op.label, output: next, ms });
      current = next;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        output: '',
        error: message,
        errorStepIndex: i,
        errorStepLabel: op.label,
        trace
      };
    }
  }

  return { ok: true, output: current, trace };
}

/**
 * 智能嗅探输入文本类型，返回推荐的直达工具与管道步骤
 */
export function detectInputType(raw) {
  const text = String(raw ?? '').trim();
  if (text.length < 2) {
    return null;
  }

  // 1. JSON 对象或数组
  if (isJsonStructure(text)) {
    return {
      type: 'json',
      label: 'JSON 数据',
      suggestedToolId: 'json-formatter',
      suggestedSteps: ['json-format-sorted']
    };
  }

  // 2. Unix 时间戳（10 位秒级 / 13 位毫秒级，限定 2000–2100 年区间）
  if (/^\d{10}$/.test(text) || /^\d{13}$/.test(text)) {
    const parsed = parseTimestamp(text);
    const ms = parsed.ok ? parsed.milliseconds : NaN;
    const minMs = Date.UTC(2000, 0, 1);
    const maxMs = Date.UTC(2100, 0, 1);
    if (ms >= minMs && ms <= maxMs) {
      return {
        type: 'timestamp',
        label: 'Unix 时间戳',
        suggestedToolId: 'timestamp',
        suggestedSteps: ['timestamp-parse']
      };
    }
  }

  // 3. URL 编码文本
  if (/%[0-9A-Fa-f]{2}/.test(text)) {
    try {
      const decoded = decodeUrl(text);
      if (decoded !== text) {
        const embedsJson = isJsonStructure(decoded);
        return {
          type: 'url',
          label: embedsJson ? 'URL 编码 JSON' : 'URL 编码文本',
          suggestedToolId: 'codec',
          suggestedMode: 'url',
          suggestedSteps: embedsJson ? ['url-decode', 'json-format'] : ['url-decode']
        };
      }
    } catch {
      // 忽略无效百分号序列，继续检测其他类型
    }
  }

  // 4. Base64 编码文本（支持内嵌 JSON 识别）
  if (text.length >= 8 && text.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text)) {
    try {
      const decoded = decodeBase64(text);
      if (decoded && isMostlyPrintable(decoded)) {
        const embedsJson = isJsonStructure(decoded);
        return {
          type: 'base64',
          label: embedsJson ? 'Base64 内嵌 JSON' : 'Base64 编码',
          suggestedToolId: 'codec',
          suggestedMode: 'base64',
          suggestedSteps: embedsJson ? ['base64-decode', 'json-format-sorted'] : ['base64-decode']
        };
      }
    } catch {
      // 非合法 UTF-8 Base64，继续检测
    }
  }

  // 5. Markdown 语法特征
  if (
    /^#{1,6}\s+.+/m.test(text) ||
    text.includes('```') ||
    /\[.+\]\(https?:\/\/.+\)/.test(text)
  ) {
    return {
      type: 'markdown',
      label: 'Markdown 文本',
      suggestedToolId: 'markdown-preview',
      suggestedSteps: ['markdown-html']
    };
  }

  return null;
}
