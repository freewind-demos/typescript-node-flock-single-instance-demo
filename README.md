# TypeScript Node flock 单实例排队 Demo

## 简介

演示如何用文件锁让多个进程同时启动，但同一时间只允许一个进入临界区，其余进程阻塞排队。

在 macOS / Linux 上，`proper-lockfile` 底层会调用 `flock(2)`，语义接近你给的 C 伪代码：

```c
int fd = open("/tmp/my_lock", O_CREAT | O_RDWR, 0666);
flock(fd, LOCK_EX);   // 阻塞直到获得锁
// 临界区...
flock(fd, LOCK_UN);   // 或进程退出时自动释放
```

## 快速开始

### 环境要求

- Node.js 18+
- pnpm
- macOS 或 Linux（`flock` 在这两类系统上可用）

### 运行

```bash
cd typescript-node-flock-single-instance-demo
pnpm install
```

同时启动 3 个实例，观察它们串行执行：

```bash
pnpm run spawn:3
```

也可以手动开多个终端，每个都跑：

```bash
pnpm start
```

或指定实例名：

```bash
pnpm start worker-a
pnpm start worker-b
```

调整每个实例“工作”多久（秒）：

```bash
WORK_SECONDS=3 pnpm run spawn:5
```

## 注意事项

- 锁文件默认在系统临时目录：`$TMPDIR/flock-single-instance-demo.lock`
- 进程异常退出时，内核会自动释放该进程持有的 `flock` 锁
- Windows 不走 `flock`，本 demo 主要面向 Unix 系系统

## 教程

### 1. 为什么需要文件锁

当你可能同时启动多个 CLI / 脚本 / 定时任务，但某些操作必须互斥（写同一文件、跑迁移、占 GPU 等），就需要“全局只允许一个实例运行”。

常见方案：

- 自己写 PID 文件：脆弱，进程崩溃后可能留下脏状态
- Redis 分布式锁：适合多机，但偏重
- `flock` 文件锁：单机多进程最简单，内核负责排队和释放

### 2. demo 原理

1. 所有实例竞争同一个锁文件
2. 第一个实例拿到 `LOCK_EX`（独占锁），进入临界区
3. 其余实例在 `acquireExclusiveLock()` 里阻塞等待
4. 当前实例调用 `release()` 后，内核把锁交给下一个等待者
5. 效果就是“同时启动，串行执行”

### 3. 关键代码

`src/flockLock.ts` 把伪代码封装成 TypeScript：

```ts
const release = await lockfile.lock(LOCK_FILE_PATH, {
  retries: { forever: true },
});
// 临界区...
await release();
```

`src/index.ts` 模拟临界区工作 5 秒，方便你从日志里看出排队顺序。

`src/spawn-multiple.ts` 一次性拉起多个子进程，省去你手动开多个终端。
