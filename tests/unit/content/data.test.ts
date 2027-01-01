import { describe, expect, it } from "vitest";
import { formSchema } from "../../../content-check/schema";
import { check } from "../../../content-check/check";
import { notFound } from "../../../content-check/not-found";
import { publish } from "../../../src/content/project-data";
import { data } from "../../../src/content/raw";
import type { Content } from "../../../src/content/types";

const copy = () => structuredClone(data);
function first<T>(list: T[]) {
  const [value] = list;
  if (!value) throw new Error("Missing test fixture");
  return value;
}

describe("content validation", () => {
  it("accepts all checked-in files", () => expect(check(data)).toEqual({ errors: [], gaps: [] }));
  it("exposes form constraints without the validation runtime", () => {
    expect(formSchema).toMatchObject({
      properties: {
        projects: {
          items: {
            properties: {
              description: { title: "Açıklama", localized: true, multiline: true, optional: false },
              slide: { optional: true, properties: { title: { properties: { en: { maxLength: 29 } } } } },
              tags: { items: { enum: ["mobil", "masa", "web", "donanim", "ai"] } },
            },
          },
        },
        texts: {
          properties: {
            shell: { properties: { robot: { properties: { animations: { minItems: 14, maxItems: 14 } } } } },
          },
        },
      },
    });
  });
  const invalid: [string, (d: Content) => void][] = [
    [
      "site.home.title.tr",
      (d) => {
        Object.assign(d.site.home.title, { tr: 4 });
      },
    ],
    [
      "site.home.extra",
      (d) => {
        Object.assign(d.site.home, { extra: 1 });
      },
    ],
    [
      "site.sections[0].id",
      (d) => {
        Object.assign(first(d.site.sections), { id: "bad" });
      },
    ],
    [
      "site.sections",
      (d) => {
        d.site.sections.reverse();
      },
    ],
    [
      "projects[1].id",
      (d) => {
        first(d.projects.slice(1)).id = first(d.projects).id;
      },
    ],
    [
      "projects[1].slug.en",
      (d) => {
        first(d.projects.slice(1)).slug.en = first(d.projects).slug.en;
      },
    ],
    [
      "projects[0].slug.tr",
      (d) => {
        first(d.projects).slug.tr = "../other";
      },
    ],
    [
      "projects[0].name",
      (d) => {
        first(d.projects).name = { tr: "", en: "" };
      },
    ],
    [
      "site.skillOrder[0]",
      (d) => {
        d.site.skillOrder[0] = "missing";
      },
    ],
    [
      "site.quickOrder[0]",
      (d) => {
        d.site.quickOrder[0] = "missing";
      },
    ],
    [
      "site.slideOrder[0]",
      (d) => {
        d.site.slideOrder[0] = "missing";
      },
    ],
    [
      "skills[0].projects[0]",
      (d) => {
        first(d.skills).projects[0] = "missing";
      },
    ],
    [
      "projects[0].start",
      (d) => {
        first(d.projects).start = "2025-13";
      },
    ],
    [
      "experience[0].end",
      (d) => {
        Object.assign(first(d.experience), { start: "2025-11", end: "2025-10" });
      },
    ],
    [
      "projects[0].links[0].href",
      (d) => {
        first(d.projects).links.push({ id: "bad", href: "javascript:alert(1)", label: d.site.home.title });
      },
    ],
    [
      "site.profile.cv.tr",
      (d) => {
        d.site.profile.cv.tr = "/media/../file.pdf";
      },
    ],
    [
      "site.profile.cv.tr",
      (d) => {
        d.site.profile.cv.tr = "/media/missing.pdf";
      },
    ],
    [
      "site.profile.certificates[0].file",
      (d) => {
        const name = d.site.home.title;
        d.site.profile.certificates.push({
          id: "test",
          name,
          issuer: name,
          date: "",
          href: "https://example.org",
          file: "/media/c.pdf",
        });
      },
    ],
    [
      "texts.shell.header.stops",
      (d) => {
        d.texts.shell.header.stops.pop();
      },
    ],
    [
      "texts.shell.robot.animations",
      (d) => {
        d.texts.shell.robot.animations.pop();
      },
    ],
    [
      "texts.portfolio.demos.crewup.people",
      (d) => {
        d.texts.portfolio.demos.crewup.people.pop();
      },
    ],
    [
      "laptop.prints.chip.en",
      (d) => {
        d.laptop.prints.chip.en = "x".repeat(100);
      },
    ],
    [
      "projects",
      (d) => {
        for (const p of d.projects) p.visible = false;
      },
    ],
  ];
  it.each(invalid)("rejects invalid %s", (path, mutate) => {
    const d = copy();
    mutate(d);
    expect(check(d).errors).toContainEqual({
      path,
      segments: expect.any(Array),
      file: path.split(/[.[]/)[0] + ".json",
      message: expect.any(String),
    });
  });
  it("accepts a caller-supplied directory and resolves media inside it", () => {
    const d = copy();
    d.site.profile.cv = { tr: "/media/data.test.ts", en: "/media/data.test.ts" };
    expect(check(d, import.meta.dirname).errors).toEqual([]);
  });
  it("reports one-sided translations and uses a fallback without editing the draft", () => {
    const d = copy();
    d.site.home.title.en = "";
    first(d.projects).name.tr = " ";
    expect(check(d)).toEqual({
      errors: [],
      gaps: [
        {
          segments: ["site", "home", "title", "en"],
          file: "site.json",
          path: "site.home.title.en",
          message: "Çeviri eksik.",
        },
        {
          segments: ["projects", 0, "name", "tr"],
          file: "projects.json",
          path: "projects[0].name.tr",
          message: "Çeviri eksik.",
        },
      ],
    });
    const out = publish(d);
    expect(out.messages.en.shell.title).toBe(d.site.home.title.tr);
    expect(first(out.projects).name.tr).toBe(first(d.projects).name.en);
    expect(d.site.home.title.en).toBe("");
  });
  it("keeps CV files independent and omits disabled or empty fields", () => {
    const d = copy();
    d.site.profile.cv.tr = "/media/data.test.ts";
    d.site.profile.lookingFor.text = d.site.home.title;
    expect(check(d, import.meta.dirname)).toEqual({ errors: [], gaps: [] });
    const out = publish(d);
    expect(out.profile.cv.en).toBe("");
    expect(out.profile.lookingFor).not.toHaveProperty("text");
    expect(first(out.projects)).not.toHaveProperty("role");
    expect(first(out.projects)).not.toHaveProperty("video");
    expect(first(out.messages.tr.portfolio.experience.items)).not.toHaveProperty("end");
    first(d.projects).role = d.site.home.title;
    first(d.experience).start = "2025";
    d.site.profile.lookingFor.on = true;
    const updated = publish(d);
    expect(first(updated.projects).role).toEqual(d.site.home.title);
    expect(first(updated.messages.tr.portfolio.experience.items).start).toBe("2025");
    expect(updated.profile.lookingFor).toHaveProperty("text");
  });
  it("escapes editable 404 content", () => {
    const d = copy();
    d.texts.notFound.heading.tr = "<script>";
    expect(notFound(d.texts.notFound)).toContain("&lt;script&gt;");
  });
});

describe("public content", () => {
  it("keeps the independent section and project orders", () => {
    const d = copy();
    d.site.sections = (["deneyim", "yetenek", "projeler", "hak", "iletisim"] as const).map((id) => ({ id, visible: true }));
    first(d.site.sections).visible = false;
    d.projects.reverse();
    d.site.slideOrder.reverse();
    const out = publish(d);
    expect(out.sections).toEqual(["yetenek", "projeler", "hak", "iletisim"]);
    expect(out.projects.map((p) => p.id)).toEqual(d.projects.map((p) => p.id));
    expect(out.quickOrder).toEqual(d.site.quickOrder);
    expect(out.skillProjectOrder).toEqual(d.site.skillOrder);
    expect(out.slides.map((s) => s.id)).toEqual(d.site.slideOrder);
  });
  it("removes hidden projects from every index and permits no phone apps", () => {
    const d = copy();
    for (const p of d.projects) if (Object.hasOwn(d.phone.apps, p.id)) p.visible = false;
    expect(check(d).errors).toEqual([]);
    const out = publish(d);
    expect(out.phoneApps).toEqual({});
    expect(out.projects.map((p) => p.id)).not.toContain("robot");
    expect(out.quickOrder).not.toContain("robot");
    expect(out.skillProjectOrder).not.toContain("robot");
    expect(out.skills.flatMap((s) => s.projects)).not.toContain("robot");
    expect(out.slugs.robot).toBeUndefined();
    expect(out.slides.map((s) => s.id)).not.toContain("robot");
  });
  it("appends an unlisted new project without assigning a slide", () => {
    const d = copy();
    const p = structuredClone(first(d.projects));
    p.id = "new-project";
    p.slug = { tr: "yeni", en: "new" };
    delete p.slide;
    d.projects.unshift(p);
    expect(check(d).errors).toEqual([]);
    const out = publish(d);
    expect(first(out.projects).id).toBe(p.id);
    expect(out.quickOrder.at(-1)).toBe(p.id);
    expect(out.skillProjectOrder.at(-1)).toBe(p.id);
    expect(out.slugs[p.id]).toEqual(p.slug);
    expect(out.slides.map((s) => s.id)).not.toContain(p.id);
    expect(out.phoneApps).not.toHaveProperty(p.id);
  });
});
