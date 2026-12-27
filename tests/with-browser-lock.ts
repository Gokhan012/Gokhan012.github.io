// node tests/with-browser-lock.ts <command...>
// Runs a command while no other worktree on this machine runs a browser test.
import { spawnSync } from "node:child_process";

import { browserLock } from "./baseline/lock.ts";

const command = process.argv.slice(2).join(" ");
const release = await browserLock(command);
try {
  process.exitCode = spawnSync(command, { stdio: "inherit", shell: true }).status ?? 1;
} finally {
  await release();
}
