// 忽略 HTTPS 自签名证书导致的 UNABLE_TO_VERIFY_LEAF_SIGNATURE 错误
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

/**
 * 检测单个 URL 是否可访问
 * @param url 目标地址
 * @param timeoutMs 超时时间（毫秒），默认 2000ms
 */
async function checkUrl(url: string, timeoutMs: number = 2000): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    // 尝试发起请求，使用 HEAD 方法减少数据传输
    // 注意：如果服务端不支持 HEAD，可以改为 'GET'
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    // 网络错误或超时均视为不可访问
    return false;
  }
}

/**
 * 检测指定的网络地址，返回第一个可访问的地址
 */
export async function getAvailableNetwork(): Promise<string | null> {
  const targetUrls = [
    'http://192.168.2.100:8006',
    'http://192.168.1.100:8006'
  ];

  // 并发检测所有地址
  const checks = targetUrls.map(async (url) => {
    const isAvailable = await checkUrl(url);
    return { url, isAvailable };
  });

  const results = await Promise.all(checks);
  const available = results.find((r) => r.isAvailable);

  if (available) {
    console.log(`检测到可访问地址: ${available.url}`);
    return available.url;
  } else {
    console.warn('未检测到可访问的地址');
    return null;
  }
}