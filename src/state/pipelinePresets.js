const STORAGE_KEY = 'dev-toolbox-pipeline-presets';

/**
 * 内置常用管道预设
 */
export const BUILTIN_PRESETS = [
  {
    id: 'builtin-b64-json',
    name: 'Base64 → JSON 格式化(排序)',
    steps: ['base64-decode', 'json-format-sorted'],
    builtin: true
  },
  {
    id: 'builtin-url-json',
    name: 'URL 解码 → JSON 格式化',
    steps: ['url-decode', 'json-format'],
    builtin: true
  },
  {
    id: 'builtin-json-b64',
    name: 'JSON 压缩 → Base64 编码',
    steps: ['json-minify', 'base64-encode'],
    builtin: true
  }
];

/**
 * 读取用户保存的自定义管道预设
 */
export function getSavedPresets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * 保存新管道预设到本地存储
 */
export function savePreset(name, steps) {
  const cleanName = String(name || '').trim();
  if (!cleanName || !Array.isArray(steps) || steps.length === 0) {
    return null;
  }
  const preset = {
    id: `custom-${Date.now()}`,
    name: cleanName.slice(0, 40),
    steps: [...steps],
    builtin: false
  };
  const next = [preset, ...getSavedPresets()].slice(0, 20);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 忽略隐私模式或配额限制
  }
  return preset;
}

/**
 * 删除指定 ID 的自定义管道预设
 */
export function deletePreset(id) {
  const next = getSavedPresets().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 忽略存储异常
  }
  return next;
}
