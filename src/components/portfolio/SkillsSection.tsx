import { sectionIds } from "../../content/site";
import { projectPath } from "../../content/projects/pages";
import { useState, type MouseEvent } from "react";

import { projectsById, skillProjectOrder, skills } from "../../content/projects";
import type { ProjectId } from "../../content/types";
import { useSite } from "../../shell/site";
import portfolioStyles from "./Portfolio.module.css";
import styles from "./SkillsSection.module.css";

interface SkillsSectionProps {
  onSelectProject: (id: ProjectId) => void;
}

export function SkillsSection({ onSelectProject }: SkillsSectionProps) {
  const { text, pick, language } = useSite();
  const [selectedSkill, setSelectedSkill] = useState<number | null>(null);

  const activeProjects = selectedSkill !== null ? skills[selectedSkill]?.projects : undefined;

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, id: ProjectId) => {
    if (!sectionIds.includes("projeler")) return;
    event.preventDefault();
    onSelectProject(id);
  };

  return (
    <section id="yetenek" className={portfolioStyles.section}>
      <div className={portfolioStyles.inner}>
        <h2>{text.portfolio.skills.title}</h2>
        <p className={styles.prompt}>{text.portfolio.skills.prompt}</p>
        <div className={styles.grid}>
          <div id="arac" className={styles.tools}>
            {skills.map((skill, idx) => (
              <button
                key={skill.name.tr}
                type="button"
                data-p={skill.projects.join(" ")}
                aria-pressed={selectedSkill === idx}
                onClick={() => setSelectedSkill((prev) => (prev === idx ? null : idx))}
              >
                {pick(skill.name)}
              </button>
            ))}
          </div>
          <div id="hangi" className={styles.links}>
            {skillProjectOrder.map((id) => {
              const project = projectsById[id];
              if (!project) return null;
              const dimmed = activeProjects !== undefined && !activeProjects.includes(id);
              return (
                <a
                  key={id}
                  href={sectionIds.includes("projeler") ? `#p-${id}` : projectPath(id, language)}
                  data-p={id}
                  className={dimmed ? styles.dimmed : undefined}
                  onClick={(event) => handleLinkClick(event, id)}
                >
                  {pick(project.name)}
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
