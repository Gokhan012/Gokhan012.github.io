// npm run check: the parts that do not depend on each other run side by side, then the browser tests.
import { spawn } from "node:child_process";

function run(name: string, live = false): Promise<boolean> {
  return new Promise((done) => {
    const child = spawn(`npm run --silent ${name}`, { shell: true, stdio: live ? "inherit" : "pipe" });
    let output = "";
    child.stdout?.on("data", (text: Buffer) => (output += text.toString()));
    child.stderr?.on("data", (text: Buffer) => (output += text.toString()));
    child.on("close", (code) => {
      if (!live) console.log(`\n=== ${name}: ${code === 0 ? "ok" : `FAILED (${code})`}\n${output.trimEnd()}`);
      else console.log(`\n=== ${name}: ${code === 0 ? "ok" : `FAILED (${code})`}`);
      done(code === 0);
    });
  });
}

// typegen and build both write .react-router, so the type check waits for the build.
const results = await Promise.all([run("lint"), run("test"), run("build").then((ok) => ok && run("typecheck"))]);
const ok = results.every(Boolean) && (await run("test:e2e", true));
console.log(ok ? "\nCHECK PASSED" : "\nCHECK FAILED");
process.exitCode = ok ? 0 : 1;
