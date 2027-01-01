import { messages, sections } from "./published";
import type { Language } from "./types";

export { messages, sections as sectionIds, profile } from "./published";
export const menuIds = sections.filter((id) => id !== "yetenek");
export type Messages = typeof messages.tr;
export const defaultLanguage: Language = "tr";
