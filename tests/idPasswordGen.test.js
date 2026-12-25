import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePassword,
  estimateEntropyBits,
  getStrengthLabel,
  generateUuids
} from '../src/core/idPasswordGen.js';

test('generatePassword 满足长度、字符集和易混淆过滤要求', () => {
  const res = generatePassword({
    length: 24,
    upper: true,
    lower: true,
    digits: true,
    symbols: false,
    excludeAmbiguous: true
  });
  assert.equal(res.password.length, 24);
  assert.match(res.password, /[A-Z]/);
  assert.match(res.password, /[a-z]/);
  assert.match(res.password, /[0-9]/);
  assert.doesNotMatch(res.password, /[0Oo1lI]/);
  assert.ok(res.entropyBits > 80);
  assert.equal(res.strength, '极强');
});

test('generatePassword 校验非法参数', () => {
  assert.throws(() => generatePassword({ length: 2 }), /4 到 128/);
  assert.throws(
    () => generatePassword({ upper: false, lower: false, digits: false, symbols: false }),
    /至少选择一种/
  );
});

test('熵值与强度等级估算', () => {
  assert.equal(getStrengthLabel(estimateEntropyBits(6, 10)), '弱');
  assert.equal(getStrengthLabel(estimateEntropyBits(12, 62)), '强');
});

test('generateUuids 返回合法 UUID v4 列表', () => {
  const list = generateUuids(3);
  assert.equal(list.length, 3);
  const uuidV4Pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  for (const id of list) {
    assert.match(id, uuidV4Pattern);
  }
  assert.throws(() => generateUuids(0), /1 到 50/);
});
