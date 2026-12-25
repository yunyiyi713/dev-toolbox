import { tools, getToolById, searchTools } from './tools/registry.js';
import { detectInputType } from './core/pipeline.js';
import { getInitialTheme, applyTheme, toggleTheme } from './state/theme.js';
import { getHistory, addHistoryItem, clearHistory } from './state/history.js';

const navEl = document.querySelector('#tool-nav');
const searchEl = document.querySelector('#tool-search');
const sniffBarEl = document.querySelector('#smart-sniff-bar');
const titleEl = document.querySelector('#tool-title');
const descEl = document.querySelector('#tool-desc');
const containerEl = document.querySelector('#tool-container');
const themeToggleEl = document.querySelector('#theme-toggle');
const historyToggleEl = document.querySelector('#history-toggle');
const historyDrawerEl = document.querySelector('#history-drawer');
const historyCloseEl = document.querySelector('#history-close');
const historyClearEl = document.querySelector('#history-clear');
const historyListEl = document.querySelector('#history-list');
const menuToggleEl = document.querySelector('#menu-toggle');
const sidebarEl = document.querySelector('#sidebar');
const backdropEl = document.querySelector('#sidebar-backdrop');
const toastEl = document.querySelector('#toast');

let activeToolId = tools[0]?.id || '';
let toastTimer = null;
let pendingHandoff = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 1800);
}

/**
 * 复制文本到剪贴板，兼容不支持 navigator.clipboard 的环境
 */
async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    showToast('已复制到剪贴板');
  } catch {
    showToast('复制失败，请手动选中复制');
  }
}

function updateThemeButton(theme) {
  themeToggleEl.textContent = theme === 'dark' ? '浅色' : '深色';
}

function closeSidebar() {
  sidebarEl.classList.remove('is-open');
  backdropEl.hidden = true;
}

function openSidebar() {
  sidebarEl.classList.add('is-open');
  backdropEl.hidden = false;
}

function renderHistory() {
  const items = getHistory();
  historyListEl.innerHTML = '';

  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'meta-text';
    empty.textContent = '暂无操作记录';
    historyListEl.append(empty);
    return;
  }

  for (const item of items) {
    const li = document.createElement('li');
    li.className = 'history-item';
    const title = document.createElement('div');
    title.className = 'history-item-title';
    title.textContent = item.toolName;
    const summary = document.createElement('div');
    summary.className = 'history-item-summary';
    const time = new Date(item.timestamp).toLocaleTimeString('zh-CN', { hour12: false });
    summary.textContent = `${time} · ${item.summary}`;
    li.append(title, summary);
    li.addEventListener('click', () => {
      window.location.hash = `#tool/${item.toolId}`;
      historyDrawerEl.hidden = true;
      historyToggleEl.setAttribute('aria-expanded', 'false');
    });
    historyListEl.append(li);
  }
}

function renderNav(query = '') {
  const matched = searchTools(query);
  navEl.innerHTML = '';

  if (matched.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'meta-text';
    empty.style.padding = '8px';
    empty.textContent = '未找到匹配工具';
    navEl.append(empty);
    return;
  }

  const grouped = new Map();
  for (const tool of matched) {
    if (!grouped.has(tool.category)) {
      grouped.set(tool.category, []);
    }
    grouped.get(tool.category).push(tool);
  }

  for (const [category, list] of grouped.entries()) {
    const group = document.createElement('div');
    const heading = document.createElement('div');
    heading.className = 'nav-group-title';
    heading.textContent = category;
    group.append(heading);

    for (const tool of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `nav-item${tool.id === activeToolId ? ' is-active' : ''}`;
      btn.textContent = tool.name;
      btn.addEventListener('click', () => {
        window.location.hash = `#tool/${tool.id}`;
        closeSidebar();
      });
      group.append(btn);
    }

    navEl.append(group);
  }
}

function renderActiveTool(toolId) {
  const tool = getToolById(toolId) || tools[0];
  if (!tool) return;

  activeToolId = tool.id;
  titleEl.textContent = tool.name;
  descEl.textContent = tool.description;
  containerEl.innerHTML = '';

  const handoff = pendingHandoff && pendingHandoff.toolId === tool.id ? pendingHandoff : null;
  pendingHandoff = null;

  tool.render(containerEl, {
    copy: copyText,
    toast: showToast,
    initialInput: handoff?.input,
    initialSteps: handoff?.steps,
    initialMode: handoff?.mode,
    recordHistory(summary) {
      addHistoryItem(tool.id, tool.name, summary);
      if (!historyDrawerEl.hidden) {
        renderHistory();
      }
    }
  });

  renderNav(searchEl.value);
}

function getToolIdFromHash() {
  const match = window.location.hash.match(/^#tool\/(.+)$/);
  return match ? match[1] : tools[0]?.id;
}

// 初始化主题
const initialTheme = applyTheme(getInitialTheme());
updateThemeButton(initialTheme);

themeToggleEl.addEventListener('click', () => {
  updateThemeButton(toggleTheme());
});

function navigateWithHandoff(handoff) {
  pendingHandoff = handoff;
  searchEl.value = '';
  renderSniffHint('');
  renderNav('');
  closeSidebar();
  const targetHash = `#tool/${handoff.toolId}`;
  if (window.location.hash === targetHash) {
    renderActiveTool(handoff.toolId);
  } else {
    window.location.hash = targetHash;
  }
}

function renderSniffHint(rawValue) {
  const detected = detectInputType(rawValue);
  sniffBarEl.innerHTML = '';
  if (!detected) {
    sniffBarEl.hidden = true;
    return;
  }

  sniffBarEl.hidden = false;
  const label = document.createElement('div');
  label.className = 'smart-sniff-label';
  label.textContent = `识别为：${detected.label}`;

  const actions = document.createElement('div');
  actions.className = 'smart-sniff-actions';

  const openToolBtn = document.createElement('button');
  openToolBtn.type = 'button';
  openToolBtn.className = 'btn btn-sm btn-primary';
  openToolBtn.textContent = '直达工具';
  openToolBtn.addEventListener('click', () => {
    navigateWithHandoff({
      toolId: detected.suggestedToolId,
      input: rawValue.trim(),
      mode: detected.suggestedMode
    });
  });

  const pipeBtn = document.createElement('button');
  pipeBtn.type = 'button';
  pipeBtn.className = 'btn btn-sm';
  pipeBtn.textContent = '管道运行';
  pipeBtn.addEventListener('click', () => {
    navigateWithHandoff({
      toolId: 'pipeline',
      input: rawValue.trim(),
      steps: detected.suggestedSteps
    });
  });

  actions.append(openToolBtn, pipeBtn);
  sniffBarEl.append(label, actions);
}

searchEl.addEventListener('input', () => {
  renderNav(searchEl.value);
  renderSniffHint(searchEl.value);
});

historyToggleEl.addEventListener('click', () => {
  const nextHidden = !historyDrawerEl.hidden;
  historyDrawerEl.hidden = nextHidden;
  historyToggleEl.setAttribute('aria-expanded', String(!nextHidden));
  if (!nextHidden) {
    renderHistory();
  }
});

historyCloseEl.addEventListener('click', () => {
  historyDrawerEl.hidden = true;
  historyToggleEl.setAttribute('aria-expanded', 'false');
});

historyClearEl.addEventListener('click', () => {
  clearHistory();
  renderHistory();
  showToast('已清空历史记录');
});

menuToggleEl.addEventListener('click', openSidebar);
backdropEl.addEventListener('click', closeSidebar);

window.addEventListener('hashchange', () => {
  renderActiveTool(getToolIdFromHash());
});

window.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchEl.focus();
    searchEl.select();
  } else if (event.key === 'Escape') {
    historyDrawerEl.hidden = true;
    historyToggleEl.setAttribute('aria-expanded', 'false');
    closeSidebar();
  }
});

renderActiveTool(getToolIdFromHash());
