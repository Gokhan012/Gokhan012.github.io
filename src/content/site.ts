import { en } from "./i18n/en";
import { tr, type Messages } from "./i18n/tr";

export type Language = "tr" | "en";

export const defaultLanguage: Language = "tr";

export const messages: Record<Language, Messages> = { tr, en };
