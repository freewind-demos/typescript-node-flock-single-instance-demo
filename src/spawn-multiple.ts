// 引入子进程能力，用来同时启动多个 demo 实例
import { spawn } from "node:child_process";
// 引入 path，用来定位当前项目的入口脚本
import { join } from "node:path";
// 引入 url，用来根据当前文件位置反推项目根目录
import { fileURLToPath } from "node:url";

// 当前文件所在目录
const currentDir = fileURLToPath(new URL(".", import.meta.url));
// demo 入口脚本路径
const entryPath = join(currentDir, "index.ts");

// 从命令行读要启动几个实例，默认 3 个
const count = Number(process.argv[2] ?? "3");

// 校验数量必须是正整数
if (!Number.isInteger(count) || count <= 0) {
  console.error("实例数量必须是正整数");
  process.exit(1);
}

// 记录所有子进程，方便最后一起等待结束
const children: ReturnType<typeof spawn>[] = [];

// 按数量启动多个实例
for (let i = 1; i <= count; i += 1) {
  // 给每个实例一个可读编号
  const instanceId = `worker-${i}`;

  // 用 tsx 启动同一个入口脚本，但传入不同实例编号
  const child = spawn("pnpm", ["exec", "tsx", entryPath, instanceId], {
    stdio: "inherit",
    env: process.env,
  });

  // 子进程启动失败时打印错误
  child.on("error", (error) => {
    console.error(`实例 ${instanceId} 启动失败:`, error);
  });

  // 收集子进程引用
  children.push(child);
}

// 等所有子进程都跑完
await Promise.all(
  children.map(
    (child) =>
      new Promise<void>((resolve) => {
        child.on("close", () => resolve());
      }),
  ),
);
