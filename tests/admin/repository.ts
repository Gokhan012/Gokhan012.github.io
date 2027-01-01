import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/** A copy of the site in a temporary folder with its own "GitHub", also a folder. Nothing reaches the real one. */
export function repository() {
  const dir = mkdtempSync(join(tmpdir(), "portfolio-admin-"));
  const root = join(dir, "work"),
    remote = join(dir, "remote.git");
  mkdirSync(root);
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  git("init", "--bare", "-b", "develop", remote);
  git("init", "-b", "develop");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("remote", "add", "origin", remote);
  assert.equal(git("remote", "get-url", "--push", "origin"), remote);
  // Use the actual app and build in an isolated checkout. Browser tests run separately in the worktree.
  for (const name of [
    "src",
    "public",
    "content-check",
    "vite.config.ts",
    "react-router.config.ts",
    "package.json",
    "tsconfig.json",
    ".gitignore",
    ".gitattributes",
  ]) {
    cpSync(name, join(root, name), { recursive: true });
  }
  for (const path of ["admin/server", "admin/api.ts", "admin/ui"]) {
    if (existsSync(path)) cpSync(path, join(root, path), { recursive: true });
  }
  git("add", ".");
  git("commit", "-m", "Initial content");
  git("push", "-u", "origin", "develop");
  // On Linux the link is a file for git, which "node_modules/" in .gitignore does not cover.
  appendFileSync(join(root, ".git/info/exclude"), "node_modules\n");
  symlinkSync(resolve("node_modules"), join(root, "node_modules"), "junction");
  return { root, git, dir, remote };
}
