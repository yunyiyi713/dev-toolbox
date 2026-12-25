const HISTORY_STORAGE_KEY = 'dev-toolbox-history';
const MAX_HISTORY_ITEMS = 20;

/**
 * 读取最近操作历史列表
 */
export function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * 添加一条历史记录（自动去重相邻同类摘要并限制上限）
 */
export function addHistoryItem(toolId, toolName, summary) {
  const trimmed = String(summary || '').trim();
  if (!trimmed) return getHistory();

  const items = getHistory();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    toolId,
    toolName,
    summary: trimmed.slice(0, 80),
    timestamp: Date.now()
  };

  const filtered = items.filter((item) => !(item.toolId === toolId && item.summary === entry.summary));
  const next = [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);

  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 忽略存储异常
  }
  return next;
}

/**
 * 清空历史记录
 */
export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // 忽略存储异常
  }
  return [];
}
