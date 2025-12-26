import { getAvailableNetwork } from './networkCheck';
import { promises as fs } from 'fs';

// Windows hosts 文件默认路径
const HOSTS_PATH = 'C:\\Windows\\System32\\drivers\\etc\\hosts';

/**
 * 读取 hosts 文件，查找包含 "kcp" 的行并更新其 IP
 */
async function updateHostsKcpIp(newIp: string) {
  try {
    console.log(`正在读取 hosts 文件: ${HOSTS_PATH}`);
    const content = await fs.readFile(HOSTS_PATH, 'utf-8');
    const lines = content.split(/\r?\n/);
    let updated = false;

    const newLines = lines.map((line) => {
      // 忽略注释行(#开头)，查找包含 kcp 的行
      if (!line.trim().startsWith('#') && line.indexOf('kcp') !== -1) {
        // 不使用正则，手动解析字符串
        // 1. 跳过行首空白，找到 IP 起始位置
        let start = 0;
        while (start < line.length && (line[start] === ' ' || line[start] === '\t')) {
          start++;
        }

        // 2. 从 IP 起始位置往后找，找到 IP 结束位置（第一个空白字符）
        let end = start;
        while (end < line.length && line[end] !== ' ' && line[end] !== '\t') {
          end++;
        }

        // 确保找到了有效的 IP 片段（长度 > 0）且后面还有内容
        if (end > start && end < line.length) {
          updated = true;
          // 拼接：原缩进 + 新IP + 剩余内容
          return line.substring(0, start) + newIp + line.substring(end);
        }
      }
      return line;
    });

    if (updated) {
      await fs.writeFile(HOSTS_PATH, newLines.join('\r\n'), 'utf-8');
      console.log(`>>> Hosts 文件更新成功! kcp 域名已指向: ${newIp}`);
    } else {
      // 如果没找到，自动追加一行
      newLines.push(`${newIp}\tkcp`);
      await fs.writeFile(HOSTS_PATH, newLines.join('\r\n'), 'utf-8');
      console.log(`>>> 未找到包含 "kcp" 的配置行，已自动添加: ${newIp} kcp`);
    }
  } catch (error: any) {
    console.error(`>>> 更新 Hosts 文件失败: ${error.message}`);
    if (error.code === 'EPERM' || error.code === 'EACCES') {
      console.error('!!! 权限不足：请以【管理员身份】运行此程序 !!!');
    }
  }
}

async function main() {
  console.log('正在检测可用服务器地址...');

  // 调用检测函数
  const activeUrl = await getAvailableNetwork();

  if (activeUrl) {
    console.log(`>>> 检测成功! 将使用地址: ${activeUrl}`);
    
    try {
      // 从 URL (如 http://192.168.2.100:8006) 中提取 IP (192.168.2.100)
      const detectedIp = new URL(activeUrl).hostname;
      
      // 将 IP 的最后一段修改为 98 (例如 192.168.2.100 -> 192.168.2.98)
      const ipParts = detectedIp.split('.');
      if (ipParts.length === 4) {
        ipParts[3] = '98';
        const targetIp = ipParts.join('.');
        await updateHostsKcpIp(targetIp);
      }
    } catch (error) {
      console.error('解析 IP 地址出错:', error);
    }
  } else {
    console.error('>>> 检测失败! 无法连接到 192.168.2.100:8006 或 192.168.1.100:8006');
  }

  console.log('\n按任意键退出...');
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }
  process.stdin.resume();
  process.stdin.on('data', () => process.exit(0));
}

// 执行主函数
main();