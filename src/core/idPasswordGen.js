const charSets = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?'
};

const ambiguousChars = new Set(['0', 'O', 'o', '1', 'l', 'I']);

/**
 * 使用密码学安全随机数生成 [0, max) 范围内的均匀随机整数（避免取模偏差）
 */
function randomInt(max) {
  if (max <= 0 || !Number.isInteger(max)) {
    throw new Error('随机上限必须为正整数');
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let value;
  do {
    globalThis.crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

/**
 * 使用 Fisher-Yates 算法打乱字符数组
 */
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const temp = items[i];
    items[i] = items[j];
    items[j] = temp;
  }
  return items;
}

function filterAmbiguous(str, excludeAmbiguous) {
  if (!excludeAmbiguous) {
    return str;
  }
  return [...str].filter((ch) => !ambiguousChars.has(ch)).join('');
}

/**
 * 估算密码熵值（比特）与强度等级
 */
export function estimateEntropyBits(length, poolSize) {
  if (length <= 0 || poolSize <= 1) {
    return 0;
  }
  return Math.round(length * Math.log2(poolSize) * 10) / 10;
}

export function getStrengthLabel(entropyBits) {
  if (entropyBits < 40) return '弱';
  if (entropyBits < 60) return '中';
  if (entropyBits < 80) return '强';
  return '极强';
}

/**
 * 生成安全随机密码
 */
export function generatePassword(options = {}) {
  const {
    length = 16,
    upper = true,
    lower = true,
    digits = true,
    symbols = true,
    excludeAmbiguous = false
  } = options;

  if (!Number.isInteger(length) || length < 4 || length > 128) {
    throw new Error('密码长度必须是 4 到 128 之间的整数');
  }

  const activePools = [];
  if (upper) activePools.push(filterAmbiguous(charSets.upper, excludeAmbiguous));
  if (lower) activePools.push(filterAmbiguous(charSets.lower, excludeAmbiguous));
  if (digits) activePools.push(filterAmbiguous(charSets.digits, excludeAmbiguous));
  if (symbols) activePools.push(filterAmbiguous(charSets.symbols, excludeAmbiguous));

  const validPools = activePools.filter((pool) => pool.length > 0);
  if (validPools.length === 0) {
    throw new Error('请至少选择一种字符类型');
  }

  const combinedPool = validPools.join('');
  const chars = [];

  // 保证每种已勾选的字符集至少出现一次
  for (const pool of validPools) {
    chars.push(pool[randomInt(pool.length)]);
  }
  while (chars.length < length) {
    chars.push(combinedPool[randomInt(combinedPool.length)]);
  }

  const password = shuffle(chars).join('');
  const entropyBits = estimateEntropyBits(length, combinedPool.length);

  return {
    password,
    entropyBits,
    strength: getStrengthLabel(entropyBits),
    poolSize: combinedPool.length
  };
}

/**
 * 批量生成 UUID v4
 */
export function generateUuids(count = 1) {
  if (!Number.isInteger(count) || count < 1 || count > 50) {
    throw new Error('生成数量必须是 1 到 50 之间的整数');
  }
  const results = [];
  for (let i = 0; i < count; i += 1) {
    results.push(globalThis.crypto.randomUUID());
  }
  return results;
}
