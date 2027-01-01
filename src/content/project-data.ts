import type { Content, Language, Localized, Project, SlideId } from "./types";

type Translation<T> = T extends Localized ? string : T extends object ? { [K in keyof T]: Translation<T[K]> } : T;

function translate<T>(value: T, language: Language): Translation<T> {
  function visit(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(visit);
    if (!node || typeof node !== "object") return node;
    if ("tr" in node && "en" in node) return node[language];
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, visit(v)]));
  }
  return visit(value) as Translation<T>;
}

/** Resolve a missing translation on a copy, including texts passed straight to Three. */
function fallback(input: Content): Content {
  return JSON.parse(JSON.stringify(input), (_key: string, value: unknown) => {
    if (value && typeof value === "object" && "tr" in value && "en" in value) {
      const { tr, en } = value as Localized;
      if (!tr.trim() && !en.trim()) return { tr: "", en: "" };
      return { tr: tr.trim() ? tr : en, en: en.trim() ? en : tr };
    }
    return value;
  }) as Content;
}

const point = ({ text }: { text: Localized }) => text;

export function publish(input: Content) {
  const { site, texts, experience, projects: all, skills, phone, laptop, labels, questions } = fallback(input);
  const { about, contact } = texts.portfolio;
  const tree = {
    shell: { ...site.home, ...texts.shell },
    portfolio: {
      ...texts.portfolio,
      about: { ...about, facts: about.facts.map(({ label, value }) => ({ label, value })) },
      contact: { ...contact, howMadeParagraphs: contact.howMadeParagraphs.map(point) },
      experience: { ...texts.portfolio.experience, items: experience.map(({ title, text }) => ({ title, text })) },
    },
  };
  const visible = all.filter((p) => p.visible);
  const ids = visible.map((p) => p.id);
  const ordered = (order: string[]) => Array.from(new Set([...order, ...ids])).filter((id) => ids.includes(id));
  const sections = site.sections.filter((s) => s.visible).map((s) => s.id);
  const cards: Project[] = visible.map(({ id, name, tags, inProgress, description, points, tools, links, quick }) => ({
    id,
    name,
    tags,
    ...(inProgress ? { inProgress } : {}),
    description,
    points: points.map(point),
    tools,
    ...(links[0] ? { link: { href: links[0].href, label: links[0].label } } : {}),
    quick,
  }));
  const chapters = Object.fromEntries(
    visible.map((p) => [p.id, p.chapters.map(({ title, text }) => ({ title, text }))]),
  );
  const apps = Object.fromEntries(
    Object.entries(phone.apps)
      .filter(([id]) => ids.includes(id))
      .map(([id, app]) => [id, { ...app, points: app.points.map(point), about: chapters[id] ?? [] }]),
  ) as Partial<
    Record<
      keyof typeof phone.apps,
      Omit<typeof phone.apps.crewup, "points"> & {
        points: Localized[];
        about: { title: Localized; text: Localized }[];
      }
    >
  >;
  const slides = ordered(site.slideOrder).flatMap((id) => {
    const slide = visible.find((p) => p.id === id)?.slide;
    return slide ? [{ id: id as SlideId, ...slide, points: slide.points.map(point) }] : [];
  });
  return {
    messages: { tr: translate(tree, "tr"), en: translate(tree, "en") },
    sections,
    profile: site.profile,
    notFound: texts.notFound,
    projects: cards,
    quickOrder: ordered(site.quickOrder),
    skillProjectOrder: ordered(site.skillOrder),
    slugs: Object.fromEntries(visible.map((p) => [p.id, p.slug])),
    links: Object.fromEntries(visible.map((p) => [p.id, p.links])),
    chapters,
    skills: skills.map(({ name, projects }) => ({ name, projects: projects.filter((id) => ids.includes(id)) })),
    phoneApps: apps,
    phoneTexts: phone.phoneTexts,
    crewUpSample: phone.crewUpSample,
    slides,
    ...laptop,
    sceneLabels: labels,
    codeQuestions: questions.questions.map(({ question, marked, evidence, answer, longAnswer }) => ({
      question,
      marked,
      evidence: evidence.map(({ file, line, confirmed }) => ({ file, line, confirmed })),
      answer,
      longAnswer,
    })),
    codeSample: questions.codeSample,
    questionTexts: questions.questionTexts,
  };
}
