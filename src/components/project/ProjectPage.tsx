import { phoneApps, phoneTexts } from "../../content/phone-apps";
import { projects } from "../../content/projects";
import { findProject, projectPath } from "../../content/projects/pages";
import type { Language, Localized, Project, ProjectId } from "../../content/types";
import { SiteProvider } from "../../shell/SiteProvider";
import { useSite } from "../../shell/site";
import { saveSetting } from "../../shell/storage";
import { ProjectMedia, projectTheme } from "../portfolio/ProjectMedia";
import styles from "./ProjectPage.module.css";

interface Chapter {
  title: Localized;
  text: Localized;
}

/** The longer texts exist for the apps on the phone of the first screen. */
const chaptersOf = (id: ProjectId): readonly Chapter[] =>
  id in phoneApps ? phoneApps[id as keyof typeof phoneApps].about : [];

/** One project with its own address in each language. */
export function ProjectPage({ slug, language }: { slug: string; language: Language }) {
  const project = findProject(slug, language);
  if (!project) throw new Response("Not found", { status: 404 });
  return (
    <SiteProvider fixedLanguage={language}>
      <Header project={project} />
      <Content project={project} />
    </SiteProvider>
  );
}

function Header({ project }: { project: Project }) {
  const { text, language, night, setNight, playSound } = useSite();
  const { header, title } = text.shell;
  const other = language === "tr" ? "en" : "tr";
  // The home page has one address and opens in the saved language.
  const keepLanguage = () => {
    saveSetting("dil", language);
  };
  return (
    <header className={styles.header}>
      <a href="/" onClick={keepLanguage}>
        {title}
      </a>
      <nav aria-label={header.sectionsLabel}>
        <a href="/#projeler" onClick={keepLanguage}>
          {header.sections.projeler}
        </a>
      </nav>
      <a
        className={styles.round}
        href={projectPath(project.id, other)}
        hrefLang={other}
        aria-label={header.changeLanguage}
        onClick={() => {
          saveSetting("dil", other);
        }}
      >
        {header.otherLanguage}
      </a>
      <button
        type="button"
        className={styles.round}
        aria-pressed={night}
        aria-label={header.night}
        onClick={() => {
          playSound("lamba");
          setNight(!night);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z" />
        </svg>
      </button>
    </header>
  );
}

function Content({ project }: { project: Project }) {
  const { text, language, pick } = useSite();
  const copy = text.portfolio.projects;
  const chapters = chaptersOf(project.id);
  // The robot's card has no line of tools, but its short version has one.
  const tools = pick(project.tools) || pick(project.quick.tools);
  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <div>
          <h1>{pick(project.name)}</h1>
          {project.inProgress && <p className={styles.badge}>{copy.inProgress}</p>}
          <p className={styles.lead}>{pick(project.description)}</p>
          <ul className={styles.points}>
            {project.points.map((point) => (
              <li key={point.tr}>{pick(point)}</li>
            ))}
          </ul>
          <h2 className={styles.toolsTitle}>{pick(phoneTexts.tools)}</h2>
          <p>{tools}</p>
          {project.link && (
            <a className={styles.link} href={project.link.href} target="_blank" rel="noopener">
              {pick(project.link.label)}
            </a>
          )}
        </div>
        <div className={projectTheme(project.id)}>
          <ProjectMedia id={project.id} />
        </div>
      </div>
      {chapters.length > 0 && (
        <div className={styles.chapters}>
          {chapters.map((chapter) => (
            <section key={chapter.title.tr}>
              <h2>{pick(chapter.title)}</h2>
              <p>{pick(chapter.text)}</p>
            </section>
          ))}
        </div>
      )}
      <nav className={styles.others} aria-labelledby="others">
        <h2 id="others">{copy.title}</h2>
        <ul>
          {projects.map(({ id, name }) => (
            <li key={id}>
              <a href={projectPath(id, language)} aria-current={id === project.id ? "page" : undefined}>
                {pick(name)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
