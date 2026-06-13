// 引入我们自己封装的 flock 锁工具
import { acquireExclusiveLock, LOCK_FILE_PATH } from "./flockLock";

// 从命令行参数里读第 1 个位置参数，没有就用默认值
const instanceId = process.argv[2] ?? `pid-${process.pid}`;

// 从环境变量读工作时长，默认 5 秒，用来模拟“临界区”耗时
const workSeconds = Number(process.env.WORK_SECONDS ?? "5");

// 把秒数格式化成日志里好读的时间文本
function formatNow(): string {
  // 取当前时间并转成本地可读字符串
  return new Date().toLocaleTimeString("zh-CN", { hour12: false });
}

// 睡眠指定毫秒数，用来模拟临界区里的真实工作
function sleep(ms: number): Promise<void> {
  // 返回一个在 ms 毫秒后 resolve 的 Promise
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 程序主流程
async function main(): Promise<void> {
  // 启动时先告诉用户：这个实例来了，但还没拿到锁
  console.log(
    `[${formatNow()}] 实例 ${instanceId} 启动，等待锁：${LOCK_FILE_PATH}`,
  );

  // 阻塞直到拿到独占锁，别的实例会在这里排队
  const release = await acquireExclusiveLock();

  // 拿到锁后进入临界区
  console.log(
    `[${formatNow()}] 实例 ${instanceId} 获得锁，开始工作 ${workSeconds}s`,
  );

  // 模拟临界区里的业务逻辑
  await sleep(workSeconds * 1000);

  // 工作完成，主动释放锁，让排队中的下一个实例继续
  await release();

  // 告诉用户这个实例已经结束
  console.log(`[${formatNow()}] 实例 ${instanceId} 完成并释放锁`);
}

// 启动主流程；未捕获异常时打印错误并返回非 0 退出码
main().catch((error: unknown) => {
  console.error("运行失败:", error);
  process.exitCode = 1;
});
