import test from 'node:test';
import assert from 'node:assert/strict';
import { formatJson, minifyJson } from '../src/core/jsonFormatter.js';

test('formatJson 正常格式化并计算统计信息', () => {
  const result = formatJson('{"b":1,"a":{"c":2}}', { indent: 2 });
  assert.equal(result.ok, true);
  assert.equal(result.error, null);
  assert.equal(result.stats.keys, 3);
  assert.equal(result.stats.depth, 2);
  assert.match(result.output, /\n  "b": 1/);
});

test('formatJson 支持递归按键名排序', () => {
  const result = formatJson('{"z":1,"a":{"d":4,"b":2}}', { sortKeys: true });
  assert.equal(result.ok, true);
  const keysOrder = result.output.indexOf('"a"') < result.output.indexOf('"z"');
  const innerOrder = result.output.indexOf('"b"') < result.output.indexOf('"d"');
  assert.equal(keysOrder, true);
  assert.equal(innerOrder, true);
});

test('minifyJson 压缩为单行', () => {
  const result = minifyJson('{\n  "hello": "world",\n  "n": 1\n}');
  assert.equal(result.ok, true);
  assert.equal(result.output, '{"hello":"world","n":1}');
});

test('非法或空 JSON 返回错误', () => {
  assert.equal(formatJson('').ok, false);
  const bad = formatJson('{"a": 1, }');
  assert.equal(bad.ok, false);
  assert.match(bad.error, /JSON 解析失败/);
});
