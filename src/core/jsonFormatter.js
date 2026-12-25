/**
 * 递归按键名排序 JSON 对象
 */
function sortValueKeys(value) {
  if (Array.isArray(value)) {
    return value.map(sortValueKeys);
  }
  if (value !== null && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = sortValueKeys(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * 统计 JSON 数据中的键数量和最大嵌套深度
 */
function inspectValue(value, currentDepth = 1) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return { keys: 0, depth: currentDepth };
    }
    let totalKeys = 0;
    let maxDepth = currentDepth;
    for (const item of value) {
      const info = inspectValue(item, currentDepth + 1);
      totalKeys += info.keys;
      if (info.depth > maxDepth) {
        maxDepth = info.depth;
      }
    }
    return { keys: totalKeys, depth: maxDepth };
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return { keys: 0, depth: currentDepth };
    }
    let totalKeys = entries.length;
    let maxDepth = currentDepth;
    for (const [, child] of entries) {
      const info = inspectValue(child, currentDepth + 1);
      totalKeys += info.keys;
      if (info.depth > maxDepth) {
        maxDepth = info.depth;
      }
    }
    return { keys: totalKeys, depth: maxDepth };
  }

  return { keys: 0, depth: 0 };
}

/**
 * 将 JSON 解析错误中的字符偏移量转换为行列信息
 */
function formatParseError(input, error) {
  const message = error instanceof Error ? error.message : String(error);
  const posMatch = message.match(/position\s+(\d+)/i);
  if (!posMatch) {
    return `JSON 解析失败：${message}`;
  }
  const pos = Number(posMatch[1]);
  const snippet = input.slice(0, pos);
  const lines = snippet.split('\n');
  const line = lines.length;
  const column = lines[lines.length - 1].length + 1;
  return `JSON 解析失败（第 ${line} 行，第 ${column} 列）：${message}`;
}

/**
 * 格式化并校验 JSON 字符串
 */
export function formatJson(input, options = {}) {
  const { indent = 2, sortKeys = false } = options;
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, output: '', stats: null, error: '请输入需要处理的 JSON 内容' };
  }

  try {
    const parsed = JSON.parse(input);
    const normalized = sortKeys ? sortValueKeys(parsed) : parsed;
    const output = JSON.stringify(normalized, null, indent);
    const stats = inspectValue(normalized);
    const bytes = new TextEncoder().encode(output).length;
    return {
      ok: true,
      output,
      stats: { bytes, keys: stats.keys, depth: stats.depth },
      error: null
    };
  } catch (error) {
    return { ok: false, output: '', stats: null, error: formatParseError(input, error) };
  }
}

/**
 * 压缩 JSON 为单行字符串
 */
export function minifyJson(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, output: '', stats: null, error: '请输入需要压缩的 JSON 内容' };
  }

  try {
    const parsed = JSON.parse(input);
    const output = JSON.stringify(parsed);
    const stats = inspectValue(parsed);
    const bytes = new TextEncoder().encode(output).length;
    return {
      ok: true,
      output,
      stats: { bytes, keys: stats.keys, depth: stats.depth },
      error: null
    };
  } catch (error) {
    return { ok: false, output: '', stats: null, error: formatParseError(input, error) };
  }
}
