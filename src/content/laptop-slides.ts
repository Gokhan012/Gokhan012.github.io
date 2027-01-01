import { slides } from "./published";
export { slides, prints, slideTexts } from "./published";
export type Slide = (typeof slides)[number];
export const canAsk = slides.some((slide) => slide.id === "tanikode");
