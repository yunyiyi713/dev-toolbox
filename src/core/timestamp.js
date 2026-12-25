/**
 * 格式化相对时间描述
 */
function formatRelative(ms, nowMs = Date.now()) {
  const diffSec = Math.round((ms - nowMs) / 1000);
  const absSec = Math.abs(diffSec);
  const suffix = diffSec >= 0 ? '后' : '前';

  if (absSec < 5) return '刚刚';
  if (absSec < 60) return `${absSec} 秒${suffix}`;
  const absMin = Math.round(absSec / 60);
  if (absMin < 60) return `${absMin} 分钟${suffix}`;
  const absHour = Math.round(absMin / 60);
  if (absHour < 24) return `${absHour} 小时${suffix}`;
  const absDay = Math.round(absHour / 24);
  if (absDay < 30) return `${absDay} 天${suffix}`;
  const absMonth = Math.round(absDay / 30);
  if (absMonth < 12) return `${absMonth} 个月${suffix}`;
  const absYear = Math.round(absMonth / 12);
  return `${absYear} 年${suffix}`;
}

/**
 * 将本地 Date 格式化为 YYYY-MM-DD HH:mm:ss
 */
function formatLocal(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * 自动识别秒级（10 位）与毫秒级（13 位）时间戳并解析
 */
export function parseTimestamp(raw, nowMs = Date.now()) {
  const text = String(raw ?? '').trim();
  if (text === '' || !/^-?\d+(\.\d+)?$/.test(text)) {
    return { ok: false, error: '请输入有效的数字时间戳（支持秒级或毫秒级）' };
  }

  const numeric = Number(text);
  if (!Number.isFinite(numeric)) {
    return { ok: false, error: '时间戳超出有效数值范围' };
  }

  const intDigits = text.replace(/^-/, '').split('.')[0].length;
  const isSeconds = intDigits <= 10;
  const milliseconds = Math.round(isSeconds ? numeric * 1000 : numeric);
  const date = new Date(milliseconds);

  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: '无法将时间戳转换为有效日期' };
  }

  return {
    ok: true,
    unit: isSeconds ? 'seconds' : 'milliseconds',
    seconds: Math.floor(milliseconds / 1000),
    milliseconds,
    iso: date.toISOString(),
    utc: date.toUTCString(),
    local: formatLocal(date),
    relative: formatRelative(milliseconds, nowMs),
    error: null
  };
}

/**
 * 将日期时间字符串转换为秒级与毫秒级时间戳
 */
export function dateToTimestamp(dateInput) {
  const text = String(dateInput ?? '').trim();
  if (text === '') {
    return { ok: false, error: '请输入或选择日期时间' };
  }

  const normalized = text.includes('T') || text.includes('Z') ? text : text.replace(' ', 'T');
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: '日期格式无效，示例：2026-12-25 20:30:00' };
  }

  const milliseconds = date.getTime();
  return {
    ok: true,
    seconds: Math.floor(milliseconds / 1000),
    milliseconds,
    iso: date.toISOString(),
    utc: date.toUTCString(),
    local: formatLocal(date),
    error: null
  };
}
