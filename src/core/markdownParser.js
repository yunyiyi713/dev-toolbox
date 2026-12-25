import { escapeHtml } from './codec.js';

/**
 * 校验链接协议，仅放行安全协议以防 XSS
 */
function sanitizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

/**
 * 解析行内 Markdown 语法（输入必须已完成 HTML 转义）
 */
function renderInline(escapedText) {
  const codeSpans = [];
  let text = escapedText.replace(/`([^`\n]+)`/g, (_, code) => {
    const index = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `\u0000CODE${index}\u0000`;
  });

  // 安全链接渲染：拒绝 javascript: 等危险协议
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const safeUrl = sanitizeUrl(url);
    if (!safeUrl) {
      return label;
    }
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  return text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)]);
}

/**
 * 纯 JS 安全 Markdown 转 HTML 渲染器
 */
export function renderMarkdown(markdown) {
  const source = String(markdown || '').replace(/\r\n/g, '\n');
  if (source.trim() === '') {
    return '';
  }

  const lines = source.split('\n');
  const htmlParts = [];
  let inCodeBlock = false;
  let codeLang = '';
  let codeLines = [];
  let listType = null;
  let quoteLines = [];

  const flushList = () => {
    if (listType) {
      htmlParts.push(`</${listType}>`);
      listType = null;
    }
  };

  const flushQuote = () => {
    if (quoteLines.length > 0) {
      const inner = quoteLines.map((line) => renderInline(escapeHtml(line))).join('<br>');
      htmlParts.push(`<blockquote><p>${inner}</p></blockquote>`);
      quoteLines = [];
    }
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      if (inCodeBlock) {
        const classAttr = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : '';
        htmlParts.push(`<pre><code${classAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCodeBlock = false;
        codeLang = '';
        codeLines = [];
      } else {
        flushList();
        flushQuote();
        inCodeBlock = true;
        codeLang = fenceMatch[1];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (line.trim() === '') {
      flushList();
      flushQuote();
      continue;
    }

    const quoteMatch = line.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      flushList();
      quoteLines.push(quoteMatch[1]);
      continue;
    }
    flushQuote();

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      flushList();
      htmlParts.push('<hr>');
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${renderInline(escapeHtml(headingMatch[2].trim()))}</h${level}>`);
      continue;
    }

    const unorderedMatch = line.match(/^[-*+]\s+(.+)$/);
    if (unorderedMatch) {
      if (listType !== 'ul') {
        flushList();
        htmlParts.push('<ul>');
        listType = 'ul';
      }
      htmlParts.push(`<li>${renderInline(escapeHtml(unorderedMatch[1]))}</li>`);
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listType !== 'ol') {
        flushList();
        htmlParts.push('<ol>');
        listType = 'ol';
      }
      htmlParts.push(`<li>${renderInline(escapeHtml(orderedMatch[1]))}</li>`);
      continue;
    }

    flushList();
    htmlParts.push(`<p>${renderInline(escapeHtml(line))}</p>`);
  }

  if (inCodeBlock) {
    const classAttr = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : '';
    htmlParts.push(`<pre><code${classAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  flushList();
  flushQuote();

  return htmlParts.join('\n');
}
