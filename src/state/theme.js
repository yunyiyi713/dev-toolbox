const THEME_STORAGE_KEY = 'dev-toolbox-theme';

/**
 * 读取初始主题（优先本地存储，其次跟随系统偏好）
 */
export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // 忽略隐私模式下 localStorage 访问受限
  }
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}

/**
 * 应用并持久化主题
 */
export function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // 忽略存储异常
  }
  return next;
}

/**
 * 切换浅色/深色主题
 */
export function toggleTheme() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  return applyTheme(current === 'dark' ? 'light' : 'dark');
}
