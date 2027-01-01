import { canAsk } from "../../content/laptop-slides";
import { links, projects } from "../../content/projects";
import { projectPath } from "../../content/projects/pages";
import type { ProjectTag } from "../../content/types";
import { useSite } from "../../shell/site";
import { useStageState } from "../../shell/stage/use-stage";
import portfolioStyles from "./Portfolio.module.css";
import { ProjectMedia, projectTheme } from "./ProjectMedia";
import styles from "./ProjectsSection.module.css";

const FILTER_OPTIONS: readonly { value: "" | ProjectTag; key: "all" | ProjectTag }[] = [
  { value: "", key: "all" },
  { value: "mobil", key: "mobil" },
  { value: "masa", key: "masa" },
  { value: "web", key: "web" },
  { value: "donanim", key: "donanim" },
  { value: "ai", key: "ai" },
];

interface ProjectsSectionProps {
  activeFilter: "" | ProjectTag;
  onFilterChange: (next: "" | ProjectTag) => void;
}

export function ProjectsSection({ activeFilter, onFilterChange }: ProjectsSectionProps) {
  const { text, language, pick, tryOnLaptop, playSpeaker } = useSite();
  const copy = text.portfolio.projects;
  // Without the 3D scene there is no laptop to show it on.
  const hasScene = useStageState((state) => state.scene !== "failed");

  return (
    <section id="projeler" className={portfolioStyles.section}>
      <div className={portfolioStyles.inner}>
        <h2>{copy.title}</h2>
        <div id="suz" className={styles.filters} role="group" aria-label={copy.filterLabel}>
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              data-f={option.value}
              aria-pressed={activeFilter === option.value}
              onClick={() => onFilterChange(option.value)}
            >
              {copy.filters[option.key]}
            </button>
          ))}
        </div>

        {projects.map((project) => {
          const hidden = activeFilter !== "" && !project.tags.includes(activeFilter);
          const toolsText = pick(project.tools);

          return (
            <article
              key={project.id}
              id={`p-${project.id}`}
              className={`${styles.project} ${projectTheme(project.id)}`}
              data-t={project.tags.join(" ")}
              hidden={hidden}
            >
              <div className={styles.copy}>
                <h3>
                  <a href={projectPath(project.id, language)}>{pick(project.name)}</a>
                </h3>
                {project.inProgress && <span className={styles.badge}>{copy.inProgress}</span>}
                <p>{pick(project.description)}</p>
                {project.id === "tanikode" && canAsk && hasScene && (
                  <button type="button" className={styles.action} id="ldene" onClick={tryOnLaptop}>
                    {copy.tryOnLaptop}
                  </button>
                )}
                <ul>
                  {project.points.map((point, idx) => (
                    <li key={idx}>{pick(point)}</li>
                  ))}
                  {toolsText && <li className={styles.tools}>{toolsText}</li>}
                </ul>
                {links[project.id]?.map((link) => (
                  <a key={link.id} className={styles.link} href={link.href} target="_blank" rel="noopener">
                    {pick(link.label)}
                  </a>
                ))}
                {project.id === "hoparlor" && hasScene && (
                  <button type="button" className={styles.action} id="dinle" onClick={playSpeaker}>
                    {copy.playSpeaker}
                  </button>
                )}
                <a
                  className={`${styles.action} ${styles.page}`}
                  href={projectPath(project.id, language)}
                  aria-label={`${copy.page}: ${pick(project.name)}`}
                  data-page-link
                >
                  {copy.page}
                </a>
              </div>
              <ProjectMedia id={project.id} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
