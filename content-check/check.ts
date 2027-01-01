import { realpathSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { formSchema, schema, knownProjects } from "./schema.ts";

export interface Finding {
  file: string;
  path: string;
  segments: (string | number)[];
  message: string;
}

interface Field {
  localized?: boolean;
  optional?: boolean;
  properties?: Record<string, Field>;
  prefixItems?: Field[];
  items?: Field;
}

function validLink(value: string) {
  if (!/^(https:\/\/|mailto:)/i.test(value) || /[\s\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? !!url.hostname : /^[^@]+@[^@]+$/.test(url.pathname);
  } catch {
    return false;
  }
}

/** Checks unsaved panel data too. mediaDir is the directory corresponding to /media/. */
export function check(input: unknown, mediaDir = resolve("public/media")) {
  const errors: Finding[] = [];
  const gaps: Finding[] = [];
  function report(path: string, message: string, list = errors) {
    const segments = (path.match(/[^.[\]]+/g) ?? []).map((key) => (/^\d+$/.test(key) ? Number(key) : key));
    list.push({ file: String(segments[0]) + ".json", path, segments, message });
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path
        .map((key, i) => (typeof key === "number" ? `[${key}]` : (i ? "." : "") + String(key)))
        .join("");
      if (issue.code === "unrecognized_keys") {
        for (const key of issue.keys) report(path ? path + "." + key : key, "Bilinmeyen alan.");
      } else if (issue.code === "too_big") {
        report(path, `Üst sınır ${String(issue.maximum)} aşıldı.`);
      } else if (issue.code === "too_small") {
        report(path, `Alt sınır ${String(issue.minimum)} karşılanmadı.`);
      } else if (issue.code === "invalid_value") {
        report(path, "İzin verilen değerler: " + issue.values.join(", ") + ".");
      } else if (/\.(start|end|date)$/.test(path)) {
        report(path, "Tarihi YYYY veya YYYY-AA biçiminde girin.");
      } else report(path || "site", "Alan eksik veya veri biçimi yanlış.");
    }
    return { errors, gaps };
  }
  const { site, projects, skills, phone } = parsed.data;
  function media(path: string, src: string) {
    if (!src) return;
    if (/^\/media\/[\p{L}\p{N}_-][\p{L}\p{N}_. -]*$/u.test(src)) {
      try {
        const file = realpathSync(resolve(mediaDir, src.slice(7)));
        if (dirname(file) === realpathSync(mediaDir) && statSync(file).isFile()) return;
      } catch {
        // A missing directory and a missing file need the same correction.
      }
    }
    report(path, "Dosya bulunamadı veya /media/ klasörünün dışında.");
  }

  function walk(value: unknown, field: Field, path: string) {
    if (Array.isArray(value)) {
      const seen = new Set<string>();
      value.forEach((entry: unknown, i) => {
        const child = path + "[" + i + "]";
        if (entry && typeof entry === "object" && "id" in entry) {
          const id = String(entry.id);
          if (seen.has(id)) report(child + ".id", "Bu kimlik zaten kullanılıyor.");
          seen.add(id);
        }
        walk(entry, field.prefixItems?.[i] ?? field.items ?? {}, child);
      });
    } else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (field.localized) {
        const tr = String(record.tr).trim();
        const en = String(record.en).trim();
        if (!tr && !en && !field.optional) report(path, "Metin boş olamaz.");
        if (!!tr !== !!en) report(path + (tr ? ".en" : ".tr"), "Çeviri eksik.", gaps);
        return;
      }
      if (record.end && !record.start) report(path + ".start", "Bitiş tarihi için başlangıç da gerekli.");
      if (record.start && record.end && String(record.end) < String(record.start)) {
        // A year alone includes its last month.
        if (!String(record.start).startsWith(String(record.end)))
          report(path + ".end", "Bitiş başlangıçtan önce olamaz.");
      }
      for (const [key, child] of Object.entries(record)) {
        const next = path ? path + "." + key : key;
        if (typeof child === "string") {
          if (child && ["href", "linkedin", "githubHref"].includes(key) && !validLink(child))
            report(next, "HTTPS veya mailto bağlantısı girin.");
          if (["src", "poster", "file"].includes(key)) media(next, child);
        }
        walk(child, field.properties?.[key] ?? {}, next);
      }
    }
  }
  walk(parsed.data, formSchema as Field, "");
  const ids = new Set(projects.map((p) => p.id));
  function unique(list: string[], path: string, refs = true) {
    list.forEach((id, i) => {
      if (list.indexOf(id) !== i) report(path + "[" + i + "]", "Aynı değer birden fazla kullanılmış.");
      if (refs && !ids.has(id)) report(path + "[" + i + "]", "Böyle bir proje yok.");
    });
  }
  for (const key of ["quickOrder", "skillOrder", "slideOrder"] as const) unique(site[key], "site." + key);
  skills.forEach((item, i) => unique(item.projects, `skills[${i}].projects`));
  for (const id of Object.keys(phone.apps)) if (!ids.has(id)) report("phone.apps." + id, "Uygulamanın projesi eksik.");
  if (site.sections.at(-1)?.id !== "iletisim") report("site.sections", "İletişim son bölüm olmalıdır.");
  for (const lang of ["tr", "en"] as const) {
    media("site.profile.cv." + lang, site.profile.cv[lang]);
    const slugs = new Set<string>();
    projects.forEach((project, i) => {
      const slug = project.slug[lang] || project.slug[lang === "tr" ? "en" : "tr"];
      const path = `projects[${i}].slug.${lang}`;
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) report(path, "Adres küçük harf, sayı ve tire içermelidir.");
      if (slugs.has(slug)) report(path, "Bu adres zaten kullanılıyor.");
      slugs.add(slug);
    });
  }
  site.profile.certificates.forEach((cert, i) => {
    if (cert.href && cert.file)
      report(`site.profile.certificates[${i}].file`, "Dosya veya bağlantı seçin, ikisi birlikte kullanılamaz.");
  });
  const photo = site.profile.photo;
  if (photo.src && (!photo.width || !photo.height || !(photo.alt.tr || photo.alt.en)))
    report("site.profile.photo", "Fotoğraf boyutları ve alternatif metin gerekli.");
  projects.forEach((p, i) => {
    const path = `projects[${i}]`;
    unique(p.tags, path + ".tags", false);
    if (p.slide && !knownProjects.some((id) => id === p.id))
      report(path + ".slide", "Bu proje için dizüstü görseli yok.");
    if (Object.hasOwn(phone.apps, p.id) && p.chapters.length > 4)
      report(path + ".chapters", "Telefon ekranına en fazla dört bölüm sığar.");
    if (p.video.src && !(p.video.alt.tr || p.video.alt.en)) report(path + ".video.alt", "Video açıklaması gerekli.");
    p.screenshots.forEach((s, j) => {
      if (!s.src || !s.width || !s.height || !(s.alt.tr || s.alt.en))
        report(path + `.screenshots[${j}]`, "Görsel, boyutlar ve alternatif metin gerekli.");
    });
  });
  if (!projects.some((p) => p.visible && p.slide))
    report("projects", "Dizüstü ekranı için en az bir görünür projenin slaytı olmalı.");
  return { errors, gaps };
}
