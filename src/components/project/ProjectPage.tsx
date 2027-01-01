import { phoneTexts } from "../../content/phone-apps";
import { sectionIds } from "../../content/site";
import { chapters as projectChapters, links, projects } from "../../content/projects";
import { findProject, homePath, projectPath } from "../../content/projects/pages";
import type { Language, Project } from "../../content/types";
import { SiteProvider } from "../../shell/SiteProvider";
import { useSite } from "../../shell/site";
import { saveSetting } from "../../shell/storage";
import { Gallery } from "../gallery/Gallery";
import { ProjectFacts } from "../portfolio/extra/ProjectFacts";
import { ProjectMedia, projectTheme } from "../portfolio/ProjectMedia";
import styles from "./ProjectPage.module.css";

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
  const home = homePath(language);
  const keepLanguage = () => {
    saveSetting("dil", language);
  };
  return (
    <header className={styles.header}>
      <a href={home} onClick={keepLanguage}>
        {title}
      </a>
      <nav aria-label={header.sectionsLabel}>
        <a href={sectionIds.includes("projeler") ? `${home}#projeler` : home} onClick={keepLanguage}>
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
  const { extras } = text.portfolio;
  const { role, team, start, end, screenshots, video } = project;
  const chapters = projectChapters[project.id] ?? [];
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
            {project.points.map((point, i) => (
              <li key={i}>{pick(point)}</li>
            ))}
          </ul>
          <h2 className={styles.toolsTitle}>{pick(phoneTexts.tools)}</h2>
          <p>{tools}</p>
          {links[project.id]?.map((link) => (
            <a key={link.id} className={styles.link} href={link.href} target="_blank" rel="noopener">
              {pick(link.label)}
            </a>
          ))}
        </div>
        <div className={projectTheme(project.id)}>
          <ProjectMedia id={project.id} />
        </div>
      </div>
      <ProjectFacts
        language={language}
        role={role && pick(role)}
        team={team && pick(team)}
        dates={{ start, end, ongoing: project.inProgress }}
        labels={extras}
      />
      <Gallery
        screenshots={screenshots?.map((picture) => ({ ...picture, alt: pick(picture.alt) }))}
        video={video && { ...video, poster: video.poster || undefined, alt: pick(video.alt) }}
        labels={{
          galleryLabel: extras.gallery,
          dialogLabel: extras.enlarged,
          close: extras.close,
          previous: extras.previous,
          next: extras.next,
        }}
      />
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
