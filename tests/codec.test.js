import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeBase64,
  decodeBase64,
  encodeUrl,
  decodeUrl,
  escapeHtml,
  unescapeHtml
} from '../src/core/codec.js';

test('Base64 支持中文和 emoji 往返', () => {
  const original = '你好，软件工程 🚀 DevToolbox';
  const encoded = encodeBase64(original);
  assert.equal(decodeBase64(encoded), original);
});

test('Base64 非法输入抛出异常', () => {
  assert.throws(() => decodeBase64('@@@not-base64@@@'), /Base64 格式无效/);
});

test('URL 编解码往返', () => {
  const raw = 'https://example.com/search?q=数据结构&page=1';
  const encoded = encodeUrl(raw);
  assert.equal(decodeUrl(encoded), raw);
  assert.throws(() => decodeUrl('%E0%A4%A'), /URL 解码失败/);
});

test('HTML 实体转义与反转义', () => {
  const raw = `<script>alert("x" & 'y')</script>`;
  const escaped = escapeHtml(raw);
  assert.equal(escaped, '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;');
  assert.equal(unescapeHtml(escaped), raw);
});
