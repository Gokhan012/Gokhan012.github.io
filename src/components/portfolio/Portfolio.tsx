import { useState } from "react";

import { sectionIds } from "../../content/site";
import type { ProjectId, ProjectTag } from "../../content/types";
import { AboutSection } from "./AboutSection";
import { ContactFooter } from "./ContactFooter";
import { ExperienceSection } from "./ExperienceSection";
import styles from "./Portfolio.module.css";
import { ProjectsSection } from "./ProjectsSection";
import { SkillsSection } from "./SkillsSection";

/** Everything below the first screen. */
export function Portfolio() {
  const [activeFilter, setActiveFilter] = useState<"" | ProjectTag>("");

  const selectProjectFromSkills = (id: ProjectId) => {
    setActiveFilter("");
    const scrollToTarget = () => {
      const target = document.getElementById(`p-${id}`);
      if (!target) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 30,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    };
    requestAnimationFrame(scrollToTarget);
  };

  const sections = {
    hak: <AboutSection key="hak" />,
    projeler: <ProjectsSection key="projeler" activeFilter={activeFilter} onFilterChange={setActiveFilter} />,
    yetenek: <SkillsSection key="yetenek" onSelectProject={selectProjectFromSkills} />,
    deneyim: <ExperienceSection key="deneyim" />,
    iletisim: <ContactFooter key="iletisim" />,
  };
  return (
    <div id="son" className={styles.wrapper}>
      {sectionIds.map((id) => sections[id])}
    </div>
  );
}
