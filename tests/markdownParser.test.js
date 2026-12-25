import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../src/core/markdownParser.js';

test('renderMarkdown 支持基础块级与行内语法', () => {
  const md = [
    '# 标题',
    '',
    '普通文本 **加粗** *斜体* ~~删除~~ `code`',
    '',
    '> 引用内容',
    '',
    '- 项 1',
    '- 项 2',
    '',
    '```js',
    'const x = 1 < 2;',
    '```'
  ].join('\n');

  const html = renderMarkdown(md);
  assert.match(html, /<h1>标题<\/h1>/);
  assert.match(html, /<strong>加粗<\/strong>/);
  assert.match(html, /<em>斜体<\/em>/);
  assert.match(html, /<del>删除<\/del>/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /<blockquote><p>引用内容<\/p><\/blockquote>/);
  assert.match(html, /<ul>\n<li>项 1<\/li>\n<li>项 2<\/li>\n<\/ul>/);
  assert.match(html, /&lt; 2;/);
});

test('renderMarkdown 拦截 script 标签和 javascript: 链接', () => {
  const html = renderMarkdown('<script>alert(1)</script> [点击](javascript:alert(1)) [安全](https://github.com)');
  assert.doesNotMatch(html, /<script>/i);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /href="javascript:/i);
  assert.match(html, /href="https:\/\/github\.com"/);
});
