import { portfolioEn } from "./i18n/portfolio.en";
import { portfolioTr, type PortfolioMessages } from "./i18n/portfolio.tr";
import { shellEn } from "./i18n/shell.en";
import { shellTr, type ShellMessages } from "./i18n/shell.tr";
import type { Language } from "./types";

// Shared by every track. Only the conductor changes this file.

export interface Messages {
  shell: ShellMessages;
  portfolio: PortfolioMessages;
}

export const defaultLanguage: Language = "tr";

export const messages: Record<Language, Messages> = {
  tr: { shell: shellTr, portfolio: portfolioTr },
  en: { shell: shellEn, portfolio: portfolioEn },
};
