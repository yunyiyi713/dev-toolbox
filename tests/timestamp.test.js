import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimestamp, dateToTimestamp } from '../src/core/timestamp.js';

test('parseTimestamp 自动识别秒级与毫秒级时间戳', () => {
  const secResult = parseTimestamp('1700000000', 1700000000000);
  assert.equal(secResult.ok, true);
  assert.equal(secResult.unit, 'seconds');
  assert.equal(secResult.milliseconds, 1700000000000);
  assert.equal(secResult.iso, '2023-11-14T22:13:20.000Z');
  assert.equal(secResult.relative, '刚刚');

  const msResult = parseTimestamp('1700000000123', 1700000000123);
  assert.equal(msResult.ok, true);
  assert.equal(msResult.unit, 'milliseconds');
  assert.equal(msResult.seconds, 1700000000);
  assert.equal(msResult.milliseconds, 1700000000123);
});

test('parseTimestamp 拒绝非法输入', () => {
  assert.equal(parseTimestamp('').ok, false);
  assert.equal(parseTimestamp('abc123').ok, false);
});

test('dateToTimestamp 转换标准日期时间字符串', () => {
  const res = dateToTimestamp('2023-11-14T22:13:20.000Z');
  assert.equal(res.ok, true);
  assert.equal(res.seconds, 1700000000);
  assert.equal(res.milliseconds, 1700000000000);

  assert.equal(dateToTimestamp('invalid-date').ok, false);
});
