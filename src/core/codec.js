const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

const htmlEscapeMap = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

const htmlUnescapeMap = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'"
};

/**
 * UTF-8 安全 Base64 编码（支持中文与 emoji）
 */
export function encodeBase64(text) {
  const bytes = textEncoder.encode(String(text));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * UTF-8 安全 Base64 解码，非法输入抛出错误
 */
export function decodeBase64(base64) {
  const cleaned = String(base64).replace(/\s+/g, '');
  if (cleaned === '') {
    return '';
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned) || cleaned.length % 4 === 1) {
    throw new Error('Base64 格式无效：包含非法字符或长度不正确');
  }
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return textDecoder.decode(bytes);
  } catch {
    throw new Error('Base64 解码失败：输入不是有效的 UTF-8 字节序列');
  }
}

/**
 * URL 组件编码
 */
export function encodeUrl(text) {
  return encodeURIComponent(String(text));
}

/**
 * URL 组件解码
 */
export function decodeUrl(text) {
  try {
    return decodeURIComponent(String(text));
  } catch {
    throw new Error('URL 解码失败：存在不完整的百分号转义序列');
  }
}

/**
 * 转义 HTML 特殊字符
 */
export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => htmlEscapeMap[char]);
}

/**
 * 反转义常见 HTML 实体
 */
export function unescapeHtml(text) {
  return String(text).replace(/&(amp|lt|gt|quot|#39|#x27);/g, (entity) => htmlUnescapeMap[entity] || entity);
}
