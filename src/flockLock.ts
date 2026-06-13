// 引入 proper-lockfile，它在 macOS / Linux 底层会走 flock(2) 文件锁
import lockfile from "proper-lockfile";
// 引入 Node 内置 path，用来拼锁文件路径
import { join } from "node:path";
// 引入 Node 内置 os，用来拿到系统临时目录
import { tmpdir } from "node:os";

// 锁文件路径，等价于伪代码里的 open("/tmp/my_lock", ...)
export const LOCK_FILE_PATH = join(tmpdir(), "flock-single-instance-demo.lock");

// 释放锁的函数类型，拿到锁后返回，用完调用它即可 unlock
export type ReleaseLock = () => Promise<void>;

// 阻塞等待直到拿到独占锁，等价于 flock(fd, LOCK_EX)
export async function acquireExclusiveLock(): Promise<ReleaseLock> {
  // 调用 lock，forever: true 表示一直重试，直到别的进程释放锁
  const release = await lockfile.lock(LOCK_FILE_PATH, {
    // 锁文件不存在时自动创建
    realpath: false,
    // 一直排队等待，不超时放弃
    retries: {
      forever: true,
      // 两次重试之间的最短等待时间（毫秒）
      minTimeout: 100,
      // 两次重试之间的最长等待时间（毫秒）
      maxTimeout: 500,
    },
  });

  // 把 release 返回给调用方，用完再主动 unlock
  return release;
}
