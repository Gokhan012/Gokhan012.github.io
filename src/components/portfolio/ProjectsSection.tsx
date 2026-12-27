import { lazy } from "react";

import { projects } from "../../content/projects";
import type { ProjectId, ProjectTag } from "../../content/types";
import { LazyDemo } from "../../demos/LazyDemo";
import RobotFaceDemo from "../../demos/robot-face/RobotFaceDemo";
import TanikodeDemo from "../../demos/tanikode/TanikodeDemo";
import { useSite } from "../../shell/site";
import { useStageState } from "../../shell/stage/use-stage";
import portfolioStyles from "./Portfolio.module.css";
import styles from "./ProjectsSection.module.css";

const CrewUpDemo = lazy(() => import("../../demos/crewup/CrewUpDemo"));
const FikseraDemo = lazy(() => import("../../demos/fiksera/FikseraDemo"));
const KutuDemo = lazy(() => import("../../demos/kutu/KutuDemo"));
const TurnikeDemo = lazy(() => import("../../demos/turnike/TurnikeDemo"));
const SmartCaptureDemo = lazy(() => import("../../demos/smartcapture/SmartCaptureDemo"));

const FILTER_OPTIONS: readonly { value: "" | ProjectTag; key: "all" | ProjectTag }[] = [
  { value: "", key: "all" },
  { value: "mobil", key: "mobil" },
  { value: "masa", key: "masa" },
  { value: "web", key: "web" },
  { value: "donanim", key: "donanim" },
  { value: "ai", key: "ai" },
];

const THEME_CLASS: Partial<Record<ProjectId, string | undefined>> = {
  tanikode: styles.tanikode,
  crewup: styles.crewup,
  robot: styles.robot,
  fiksera: styles.fiksera,
  smart: styles.smart,
  hoparlor: styles.hoparlor,
};

interface ProjectsSectionProps {
  activeFilter: "" | ProjectTag;
  onFilterChange: (next: "" | ProjectTag) => void;
}

export function ProjectsSection({ activeFilter, onFilterChange }: ProjectsSectionProps) {
  const { text, pick, tryOnLaptop, playSpeaker } = useSite();
  const copy = text.portfolio.projects;
  // Without the 3D scene there is no laptop to show it on.
  const hasScene = useStageState((state) => state.scene !== "failed");

  const renderMedia = (id: ProjectId) => {
    switch (id) {
      case "tanikode":
        return <TanikodeDemo />;
      case "crewup":
        return <LazyDemo demo="crewup" component={CrewUpDemo} />;
      case "robot":
        return <RobotFaceDemo />;
      case "fiksera":
        return <LazyDemo demo="fiksera" component={FikseraDemo} />;
      case "kutu":
        return <LazyDemo demo="kutu" component={KutuDemo} />;
      case "turnike":
        return <LazyDemo demo="turnike" component={TurnikeDemo} />;
      case "smart":
        return <LazyDemo demo="smart" component={SmartCaptureDemo} />;
      case "hoparlor":
        return (
          <img
            className={styles.photo}
            src="/images/hoparlor.jpg"
            alt={copy.speakerAlt}
            loading="lazy"
            width={1000}
            height={640}
          />
        );
    }
  };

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
          const themeClass = THEME_CLASS[project.id] ?? "";

          return (
            <article
              key={project.id}
              id={`p-${project.id}`}
              className={`${styles.project} ${themeClass}`}
              data-t={project.tags.join(" ")}
              hidden={hidden}
            >
              <div className={styles.copy}>
                <h3>{pick(project.name)}</h3>
                {project.inProgress && <span className={styles.badge}>{copy.inProgress}</span>}
                <p>{pick(project.description)}</p>
                {project.id === "tanikode" && hasScene && (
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
                {project.link && (
                  <a
                    className={styles.link}
                    href={project.link.href}
                    target="_blank"
                    rel="noopener"
                  >
                    {pick(project.link.label)}
                  </a>
                )}
                {project.id === "hoparlor" && hasScene && (
                  <button type="button" className={styles.action} id="dinle" onClick={playSpeaker}>
                    {copy.playSpeaker}
                  </button>
                )}
              </div>
              {renderMedia(project.id)}
            </article>
          );
        })}
      </div>
    </section>
  );
}
