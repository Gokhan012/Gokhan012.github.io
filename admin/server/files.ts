import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import type { Content, ContentName, Problem } from "../api.ts";
import { check } from "../../content-check/check.ts";
import { schema } from "../../content-check/schema.ts";

export class Failure extends Error {
  status: number;
  problems?: readonly Problem[];
  constructor(status: number, message: string, problems?: readonly Problem[]) {
    super(message);
    this.status = status;
    this.problems = problems;
  }
}

export const names = Object.keys(schema.shape) as ContentName[];
export const dataDir = "src/content/data";
export const publicDir = "public/media";
export const draftsDir = "admin/drafts";
export const privateDir = "admin/drafts/media";
type Folder = typeof dataDir | typeof publicDir | typeof draftsDir | typeof privateDir;
export const hash = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");
export const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
export const badPath = () => new Failure(400, "Dosya yolu geçersiz veya bağlantı içeriyor.");
export const conflict = () => new Failure(409, "Dosyalar bu panel dışında değişmiş. Güncel halini alıp yazdıklarını koruyabilirsin.");

export function parseJson(body: string): unknown {
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new Failure(400, "JSON okunamadı.");
  }
}

/** All filesystem access for the API goes through fixed folders and single file names. */
export class Files {
  readonly root: string;
  constructor(root: string) {
    this.root = realpathSync(root);
  }
  folder(dir: Folder) {
    let path = this.root;
    for (const part of dir.split("/")) {
      path = join(path, part);
      const stat = lstatSync(path, { throwIfNoEntry: false });
      if (!stat) mkdirSync(path);
      else if (!stat.isDirectory() || stat.isSymbolicLink() || realpathSync(path) !== resolve(path)) throw badPath();
    }
    return path;
  }
  path(dir: Folder, name: string) {
    if (!/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*\.[a-z0-9]+$/u.test(name) || name.includes("..") || name.length > 180)
      throw badPath();
    const path = join(this.folder(dir), name);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (stat && (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || realpathSync(path) !== path))
      throw badPath();
    return path;
  }
  list(dir: Folder) {
    return readdirSync(this.folder(dir))
      .filter((name) => !(dir === draftsDir && name === "media"))
      .map((name) => {
        this.path(dir, name);
        return name;
      });
  }
  read(dir: Folder, name: string) {
    const path = this.path(dir, name);
    if (!existsSync(path)) throw new Failure(404, "Dosya bulunamadı.");
    return readFileSync(path);
  }
  remove(dir: Folder, name: string) {
    const path = this.path(dir, name);
    if (!existsSync(path)) throw new Failure(404, "Dosya bulunamadı.");
    unlinkSync(path);
  }
  write(dir: Folder, name: string, bytes: string | Buffer) {
    const path = this.path(dir, name);
    const temp = this.path(dir, randomUUID() + ".tmp");
    writeFileSync(temp, bytes, { flag: "wx", mode: 0o600 });
    try {
      renameSync(temp, path);
    } finally {
      if (existsSync(temp)) unlinkSync(temp);
    }
  }
  snapshot(version?: string) {
    const files = names.map((key) => [key, this.read(dataDir, key + ".json").toString("utf8")] as const);
    const current = hash(JSON.stringify(files));
    if (version !== undefined && version !== current) throw conflict();
    const content = Object.fromEntries(files.map(([key, value]) => [key, parseJson(value)])) as Content;
    return { content, version: current };
  }
  problems(data: unknown, mediaDir = this.folder(publicDir)): Problem[] {
    this.list(publicDir);
    const { errors, gaps } = check(data, mediaDir);
    return [
      ...errors.map((p) => ({ kind: "error" as const, path: p.segments, message: p.message })),
      ...gaps.map((p) => ({ kind: "gap" as const, path: p.segments, message: p.message })),
    ];
  }
  validate(data: unknown, strict = false) {
    const problems = this.problems(data);
    if (problems.some((p) => strict || p.kind === "error"))
      throw new Failure(422, "İçerikteki işaretli alanları düzeltin.", problems);
    return problems;
  }
  save(content: Content, version: string) {
    const before = this.snapshot(version);
    const problems = this.validate(content);
    const changed = names.filter((key) => json(content[key]) !== json(before.content[key]));
    const backups = changed.map((key) => this.read(dataDir, key + ".json"));
    this.snapshot(version);
    let count = 0;
    try {
      for (const key of changed) {
        if (!this.read(dataDir, key + ".json").equals(backups[count] ?? Buffer.alloc(0))) throw conflict();
        this.write(dataDir, key + ".json", json(content[key]));
        count++;
      }
    } catch (error) {
      for (const [i, key] of changed.slice(0, count).entries())
        this.write(dataDir, key + ".json", backups[i] as Buffer);
      throw error;
    }
    return { version: this.snapshot().version, problems };
  }
}
