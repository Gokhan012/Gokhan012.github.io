/** Sections with a link in the header. */
export const MENU = ["hak", "projeler", "deneyim", "iletisim"] as const;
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
  /** Index in MENU, -1 above the sections. */
  section: number;
}

const topOf = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

/** Reads the layout, so call it from scroll and resize events and not from the frame loop. */
export function readPosition(): PagePosition {
  const first = topOf("hak");
  const under = first >= HEADER_HEIGHT ? "stage" : topOf("iletisim") < HEADER_HEIGHT ? "contact" : "sections";
  let section = -1;
  if (under !== "stage") {
    section = 0;
    for (const [i, id] of MENU.entries()) if (topOf(id) < innerHeight * 0.4) section = i;
  }
  return { atTop: scrollY < innerHeight * 0.4, untouched: scrollY < 8, under, stageGone: first <= 0, section };
}
