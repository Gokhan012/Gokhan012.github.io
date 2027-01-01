import type { Language } from "../../../content/types";
import { formatDateRange } from "./date";

export interface DateRangeProps {
  /** Start date as `YYYY` or `YYYY-MM`. */
  start?: string | undefined;
  /** End date as `YYYY` or `YYYY-MM`. */
  end?: string | undefined;
  /** When true and `end` is omitted, shows `presentLabel` (e.g. "günümüz" / "present"). */
  ongoing?: boolean | undefined;
  language: Language;
  /** Localized word for an ongoing range (e.g. "günümüz" or "present"). */
  presentLabel?: string | undefined;
  className?: string | undefined;
}

/** Renders a timezone-safe date or date range inside semantic `<time>` elements. */
export function DateRange({ start, end, ongoing, language, presentLabel, className }: DateRangeProps) {
  const range = formatDateRange(start, end, ongoing, language);
  if (!range) return null;

  return (
    <span className={className}>
      <time dateTime={range.start.iso}>{range.start.text}</time>
      {range.end ? (
        <>
          {" \u2013 "}
          <time dateTime={range.end.iso}>{range.end.text}</time>
        </>
      ) : range.ongoing && presentLabel ? (
        <>{" \u2013 "}{presentLabel}</>
      ) : null}
    </span>
  );
}
