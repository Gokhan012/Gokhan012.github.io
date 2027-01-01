import { menuIds, sectionIds } from "../../content/site";

const [firstSection] = sectionIds;
const HEADER_HEIGHT = 56;

export interface PagePosition {
  /** The first screen fills most of the window. */
  atTop: boolean;
  /** Not scrolled at all: the header has no background. */
  untouched: boolean;
  /** What is under the header. */
  under: "stage" | "sections" | "contact";
  /** The first screen has left the window. */
  stageGone: boolean;
  /** Index in `menuIds`, -1 above them. */
  section: number;
}

const topOf = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

/** Reads the layout, so call it from scroll and resize events and not from the frame loop. */
export function readPosition(): PagePosition {
  const first = firstSection ? topOf(firstSection) : Infinity;
  const under = first >= HEADER_HEIGHT ? "stage" : topOf("iletisim") < HEADER_HEIGHT ? "contact" : "sections";
  let section = -1;
  if (under !== "stage") {
    // A first section without a link in the header has none to mark.
    if (firstSection === menuIds[0]) section = 0;
    for (const [i, id] of menuIds.entries()) if (topOf(id) < innerHeight * 0.4) section = i;
  }
  return { atTop: scrollY < innerHeight * 0.4, untouched: scrollY < 8, under, stageGone: first <= 0, section };
}
