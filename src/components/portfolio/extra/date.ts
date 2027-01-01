import type { Language } from "../../../content/types";

export interface ParsedYearMonth {
  year: number;
  month?: number;
  iso: string;
}

const YEAR_RE = /^(\d{4})$/;
const YEAR_MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Parses `YYYY` or `YYYY-MM` without touching the local time zone. */
export function parseYearMonth(raw: string | undefined): ParsedYearMonth | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const ym = YEAR_MONTH_RE.exec(trimmed);
  if (ym) {
    return { year: Number(ym[1]), month: Number(ym[2]), iso: trimmed };
  }
  const y = YEAR_RE.exec(trimmed);
  if (y) {
    return { year: Number(y[1]), iso: trimmed };
  }
  return null;
}

const LOCALE: Record<Language, string> = {
  tr: "tr-TR",
  en: "en-US",
};

/** Formats a parsed `YYYY` or `YYYY-MM` in UTC so the local time zone can never shift the month. */
export function formatYearMonth(parsed: ParsedYearMonth, language: Language): string {
  if (parsed.month === undefined) return String(parsed.year);
  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, 1));
  return new Intl.DateTimeFormat(LOCALE[language], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

export interface FormattedDateRange {
  start: { iso: string; text: string };
  end?: { iso: string; text: string };
  ongoing: boolean;
}

export function formatDateRange(
  startRaw: string | undefined,
  endRaw: string | undefined,
  ongoing: boolean | undefined,
  language: Language,
): FormattedDateRange | null {
  const start = parseYearMonth(startRaw);
  if (!start) return null;
  const end = parseYearMonth(endRaw);
  return {
    start: { iso: start.iso, text: formatYearMonth(start, language) },
    ...(end ? { end: { iso: end.iso, text: formatYearMonth(end, language) } } : {}),
    ongoing: Boolean(!end && ongoing),
  };
}
