import { open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// One lock for every worktree on this machine: only one browser test runs at a time.
const file = join(tmpdir(), "gokhan012-browser-test.lock");
const WAIT_MS = 1000;

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** Waits for the machine-wide browser test lock. Returns the function that gives it back. */
export async function browserLock(name: string): Promise<() => Promise<void>> {
  for (let told = false; ; ) {
    try {
      const handle = await open(file, "wx");
      await handle.writeFile(`${process.pid} ${name}`);
      await handle.close();
      return () => rm(file, { force: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    const owner = await readFile(file, "utf8").catch(() => "");
    const pid = Number.parseInt(owner, 10);
    // A crashed run leaves its file behind. An empty file is still being written.
    if (pid && !alive(pid)) await rm(file, { force: true });
    else if (!told) {
      told = true;
      console.log(`Waiting for another browser test to finish (${owner || "starting"})`);
    }
    await new Promise((done) => setTimeout(done, WAIT_MS));
  }
}
