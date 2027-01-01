// npm run check: the parts that do not depend on each other run side by side, then the browser tests.
// `--without-browser` leaves those out: GitHub runs them on machines of their own.
import { spawn } from "node:child_process";

const annotation = (text: string) => text.trimEnd().slice(-3000).replaceAll("%", "%25").replaceAll("\n", "%0A");

function run(name: string, live = false): Promise<boolean> {
  return new Promise((done) => {
    const child = spawn(`npm run --silent ${name}`, { shell: true, stdio: live ? "inherit" : "pipe" });
    let output = "";
    child.stdout?.on("data", (text: Buffer) => (output += text.toString()));
    child.stderr?.on("data", (text: Buffer) => (output += text.toString()));
    child.on("close", (code) => {
      if (!live) console.log(`\n=== ${name}: ${code === 0 ? "ok" : `FAILED (${code})`}\n${output.trimEnd()}`);
      else console.log(`\n=== ${name}: ${code === 0 ? "ok" : `FAILED (${code})`}`);
      // GitHub shows such a line without signing in; its full log needs an account.
      if (code !== 0 && process.env.GITHUB_ACTIONS) console.log(`::error title=${name}::${annotation(output)}`);
      done(code === 0);
    });
  });
}

// typegen and build both write .react-router, so the type check waits for the build.
// The test of the admin server builds a copy of the site, so it waits for the build too.
const results = await Promise.all([
  run("lint"),
  run("test"),
  run("build").then(async (ok) => ok && (await Promise.all([run("typecheck"), run("test:admin")])).every(Boolean)),
]);
const withBrowser = !process.argv.includes("--without-browser");
const ok = results.every(Boolean) && (!withBrowser || ((await run("test:e2e", true)) && (await run("test:panel", true))));
console.log(ok ? `\nCHECK PASSED${withBrowser ? "" : " (without browser tests)"}` : "\nCHECK FAILED");
process.exitCode = ok ? 0 : 1;
