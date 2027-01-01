import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { formSchema } from "../../content-check/schema.ts";
import type { Change, Content, Job, Version } from "../api.ts";
import { nameOf } from "../ui/logic/labels.ts";
import { Failure, Files, conflict, dataDir, publicDir, names, hash, parseJson } from "./files.ts";
import { mediaPath, references } from "./media.ts";

const run = promisify(execFile);
interface Field {
  title?: string;
  description?: string;
  properties?: Record<string, Field>;
  items?: Field;
  prefixItems?: Field[];
}
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const show = (v: unknown): string => (v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v));
/** As it is written for a person. */
const readable = (v: unknown) => (v === true ? "Açık" : v === false ? "Kapalı" : show(v));
/** Measured from the picture itself, not a change of its own. */
const MEASURED = new Set(["width", "height"]);
const identity = (v: unknown) => (object(v) && typeof v.id === "string" ? v.id : undefined);
/** The name of an entry in a list. */
function called(v: unknown): string {
  const item = v as { id?: string; name?: { tr?: string }; title?: { tr?: string } };
  return item.name?.tr || item.title?.tr || nameOf(item.id ?? "");
}
function difference(before: unknown, after: unknown, place: string, field: Field, changes: Change[]) {
  if (show(before) === show(after)) return;
  if (Array.isArray(before) || Array.isArray(after)) {
    // A new or deleted entry brings or takes whole lists.
    const left: unknown[] = Array.isArray(before) ? before : [],
      right: unknown[] = Array.isArray(after) ? after : [];
    if ([...left, ...right].every(identity)) {
      const ids = Array.from(new Set([...left, ...right].map(identity)));
      if (show(left.map(identity)) !== show(right.map(identity)))
        changes.push({
          place: place + " › Sıra",
          before: left.map(called).join(", "),
          after: right.map(called).join(", "),
        });
      for (const id of ids) {
        const a = left.find((v) => identity(v) === id),
          b = right.find((v) => identity(v) === id);
        difference(a, b, place + " › " + called(b ?? a), field.items ?? {}, changes);
      }
    } else if ([...left, ...right].every((v) => typeof v === "string")) {
      const list = (all: unknown[]) => all.map((v) => nameOf(show(v))).join(", ");
      changes.push({ place, before: list(left), after: list(right) });
    } else
      for (let i = 0; i < Math.max(left.length, right.length); i++)
        difference(left[i], right[i], place + " › " + (i + 1), field.items ?? field.prefixItems?.[i] ?? {}, changes);
  } else if (object(before) || object(after)) {
    const a = object(before) ? before : {},
      b = object(after) ? after : {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (MEASURED.has(key)) continue;
      const child = field.properties?.[key] ?? {};
      difference(
        a[key],
        b[key],
        [place, nameOf(key, child)].filter(Boolean).join(" › "),
        child,
        changes,
      );
    }
  } else if (show(before) || show(after)) changes.push({ place, before: readable(before), after: readable(after) });
}
const keys = names.map((n) => dataDir + "/" + n + ".json");
const remote = "refs/remotes/origin/develop";
const options = {
  maxBuffer: 8 * 1024 * 1024,
  windowsHide: true,
  timeout: 120000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
};
const denied = () =>
  new Failure(
    409,
    "Proje klasörü şu an göndermeye hazır değil: başka bir dalda, içinde içerik dışında değişiklik var ya da GitHub’daki sürüm daha yeni. Yazdıkların duruyor. Claude’a “develop dalına geç ve güncelle” de, sonra yeniden dene.",
  );

export class Repository {
  files: Files;
  job: Job | null = null;
  constructor(files: Files) {
    this.files = files;
  }
  private async git(...args: string[]) {
    try {
      return (await run("git", args, { ...options, cwd: this.files.root })).stdout.trimEnd();
    } catch {
      throw new Failure(409, "Git işlemi tamamlanamadı. İnternet bağlantını kontrol edip yeniden dene.");
    }
  }
  private async base() {
    if (!(await this.git("branch", "--list", "-r", "origin/develop"))) return "HEAD";
    return (await this.git("ls-tree", "--name-only", remote, "--", dataDir)) ? remote : "HEAD";
  }
  private async at(commit: string) {
    const items = await Promise.all(
      names.map(async (name) => [
        name,
        parseJson(await this.git("show", commit + ":" + dataDir + "/" + name + ".json")),
      ]),
    );
    return Object.fromEntries(items) as Content;
  }
  private async changed(base: string) {
    const changed = await this.git("diff", "--name-only", "-z", "--no-renames", base, "--", dataDir, publicDir);
    const added = await this.git("ls-files", "--others", "--exclude-standard", "-z", "--", dataDir, publicDir);
    return [...new Set((changed + added).split("\0").filter(Boolean))];
  }
  async unsent() {
    const base = await this.base();
    return (
      !!(await this.changed(base)).length ||
      (base !== "HEAD" && (await this.git("rev-parse", "HEAD")) !== (await this.git("rev-parse", base)))
    );
  }
  async changes() {
    // Says before the list whether it could be sent at all.
    await this.guard();
    const base = await this.base();
    const files = await this.changed(base);
    const changes: Change[] = [];
    const old = await this.at(base);
    difference(old, this.files.snapshot().content, "", formSchema as Field, changes);
    return { files, changes };
  }
  async history(): Promise<Version[]> {
    const log = await this.git("log", "--format=%x1e%H%x00%aI%x00%s", "--name-only", "--", dataDir, publicDir);
    return log
      .split("\x1e")
      .filter(Boolean)
      .map((row) => {
        const [head = "", ...paths] = row.trim().split("\n");
        const [commit = "", date = "", summary = ""] = head.split("\0");
        const places = paths
          .filter(Boolean)
          .map((p) => (p.startsWith(publicDir + "/") ? "Medya" : nameOf(p.slice(dataDir.length + 1, -5))));
        return { commit, date, summary, places: [...new Set(places)] };
      });
  }
  private allowed(path: string) {
    if (keys.includes(path)) return;
    if (!path.startsWith(publicDir + "/")) throw denied();
    mediaPath(path.slice(6));
  }
  private async guard(fetch = false) {
    if ((await this.git("branch", "--show-current")) !== "develop") throw denied();
    if (fetch) await this.git("fetch", "--no-tags", "origin", "refs/heads/develop:" + remote);
    await this.git("merge-base", "--is-ancestor", remote, "HEAD").catch(() => {
      throw denied();
    });
    const staged = await this.git("diff", "--cached", "--name-only", "--no-renames", "-z");
    const pending = await this.git("log", "--format=", "--name-only", "--no-renames", remote + "..HEAD");
    for (const p of [...staged.split("\0"), ...pending.split("\n")].filter(Boolean)) this.allowed(p);
    this.files.list(dataDir).forEach((n) => this.allowed(dataDir + "/" + n));
    this.files.list(publicDir).forEach((n) => this.allowed(publicDir + "/" + n));
  }
  private async commit(summary: string) {
    const changed = await this.changed("HEAD");
    if (!changed.length) return;
    for (const name of changed) this.allowed(name);
    await this.git("add", "-A", "--", ...changed);
    await this.git("commit", "--only", "-m", summary, "--", ...changed);
  }
  private fingerprint(version: string) {
    this.files.validate(this.files.snapshot(version).content, true);
    return this.files
      .list(publicDir)
      .sort()
      .map((n) => n + ":" + hash(this.files.read(publicDir, n)))
      .join("|");
  }
  async send(version: string): Promise<Job> {
    if (this.job && !this.job.finished) throw conflict();
    const fingerprint = this.fingerprint(version);
    await this.guard(true);
    if (!(await this.unsent())) throw new Failure(409, "Gönderilecek değişiklik yok.");
    const job: Job = {
      id: randomUUID(),
      finished: false,
      steps: ["İçeriği denetle ve siteyi derle", "Değişiklikleri kaydet", "GitHub’a gönder"].map((name) => ({
        name,
        state: "waiting",
      })),
    };
    this.job = job;
    const execute = async () => {
      const npm = process.env.npm_execpath;
      if (!npm) throw new Failure(500, "Paneli npm run admin ile başlat.");
      // The build checks the content itself. The long tests run on GitHub after the push.
      await run(process.execPath, [npm, "run", "build"], { ...options, timeout: 600000, cwd: this.files.root });
    };
    const actions = [
      execute,
      async () => {
        await this.guard(true);
        if (this.fingerprint(version) !== fingerprint) throw conflict();
        await this.commit("Update portfolio content");
      },
      async () => {
        await this.guard();
        const commit = await this.git("rev-parse", "HEAD");
        await this.git("push", "origin", commit + ":refs/heads/develop");
        job.commit = commit.slice(0, 12);
      },
    ];
    const work = async () => {
      for (const [i, step] of job.steps.entries()) {
        step.state = "running";
        try {
          await actions[i]?.();
          step.state = "done";
        } catch (error) {
          step.state = "failed";
          job.error =
            error instanceof Failure
              ? error.message
              : "Site bu içerikle derlenemedi. Ayrıntı için terminalde npm run build çalıştır.";
          step.detail = job.error;
          break;
        }
      }
      job.finished = true;
    };
    void work();
    return job;
  }
  async restore(commit: string, version: string) {
    if (!/^[a-f0-9]{40}$/.test(commit) || !(await this.history()).some((v) => v.commit === commit))
      throw new Failure(422, "Bu sürüm geçmişte yok.");
    await this.guard();
    if ((await this.changed("HEAD")).length) throw new Failure(409, "Önce kaydettiğin değişiklikleri gönder.");
    const before = this.files.snapshot(version);
    const content = await this.at(commit);
    const added: string[] = [];
    try {
      for (const src of references(content, "").keys()) {
        const { name, draft } = mediaPath(src);
        if (draft) throw denied();
        if (this.files.list(publicDir).includes(name)) continue;
        const { stdout } = await run("git", ["show", commit + ":" + publicDir + "/" + name], {
          ...options,
          cwd: this.files.root,
          encoding: "buffer",
          maxBuffer: 100 * 1024 * 1024,
        });
        this.files.write(publicDir, name, stdout);
        added.push(name);
      }
      this.files.validate(content, true);
      this.files.save(content, version);
    } catch (error) {
      for (const name of added) this.files.remove(publicDir, name);
      throw error;
    }
    if (!added.length && this.files.snapshot().version === before.version)
      throw new Failure(409, "Bu sürüm zaten açık.");
    await this.commit("Restore portfolio content from " + commit.slice(0, 12));
  }
}
