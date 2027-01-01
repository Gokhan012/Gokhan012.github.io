import { lazy, type ComponentType, type LazyExoticComponent } from "react";

import type { ProjectId } from "../../content/types";
import { LazyDemo } from "../../demos/LazyDemo";
import RobotFaceDemo from "../../demos/robot-face/RobotFaceDemo";
import TanikodeDemo from "../../demos/tanikode/TanikodeDemo";
import { useSite } from "../../shell/site";
import styles from "./ProjectTheme.module.css";

const LAZY: Record<"crewup" | "fiksera" | "kutu" | "turnike" | "smart", LazyExoticComponent<ComponentType>> = {
  crewup: lazy(() => import("../../demos/crewup/CrewUpDemo")),
  fiksera: lazy(() => import("../../demos/fiksera/FikseraDemo")),
  kutu: lazy(() => import("../../demos/kutu/KutuDemo")),
  turnike: lazy(() => import("../../demos/turnike/TurnikeDemo")),
  smart: lazy(() => import("../../demos/smartcapture/SmartCaptureDemo")),
};

/** The colours of a project's card. */
export const projectTheme = (id: ProjectId) => `${styles.theme} ${Object.hasOwn(styles, id) ? styles[id] : ""}`;

/** What a project shows next to its text: a small sample to try, or a photo. */
export function ProjectMedia({ id }: { id: ProjectId }) {
  const { text } = useSite();
  if (id === "tanikode") return <TanikodeDemo />;
  if (id === "robot") return <RobotFaceDemo />;
  if (id === "hoparlor") {
    return (
      <img
        className={styles.photo}
        src="/images/hoparlor.jpg"
        alt={text.portfolio.projects.speakerAlt}
        loading="lazy"
        width={1000}
        height={640}
      />
    );
  }
  if (!Object.hasOwn(LAZY, id)) return null;
  const demo = id as keyof typeof LAZY;
  return <LazyDemo demo={demo} component={LAZY[demo]} />;
}
