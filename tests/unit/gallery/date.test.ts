import { describe, expect, it } from "vitest";

import { formatDateRange, formatYearMonth, parseYearMonth } from "../../../src/components/portfolio/extra/date.ts";

describe("parseYearMonth", () => {
  it("parses YYYY and YYYY-MM strings", () => {
    expect(parseYearMonth("2023")).toEqual({ year: 2023, iso: "2023" });
    expect(parseYearMonth("2023-09")).toEqual({ year: 2023, month: 9, iso: "2023-09" });
    expect(parseYearMonth(" 2024-01 ")).toEqual({ year: 2024, month: 1, iso: "2024-01" });
  });

  it("rejects empty and malformed values", () => {
    expect(parseYearMonth(undefined)).toBeNull();
    expect(parseYearMonth("")).toBeNull();
    expect(parseYearMonth("2023-00")).toBeNull();
    expect(parseYearMonth("2023-13")).toBeNull();
    expect(parseYearMonth("2023-9")).toBeNull();
    expect(parseYearMonth("2023-09-01")).toBeNull();
  });
});

describe("formatYearMonth and formatDateRange", () => {
  it("formats YYYY-MM in Turkish and English without local timezone drift", () => {
    const jan = parseYearMonth("2024-01");
    const sep = parseYearMonth("2023-09");
    expect(jan).not.toBeNull();
    expect(sep).not.toBeNull();
    if (!jan || !sep) return;

    // Month 1 (Jan) and Month 9 (Sep) must never roll back to Dec/Aug in negative UTC offsets.
    expect(formatYearMonth(jan, "en")).toBe("Jan 2024");
    expect(formatYearMonth(sep, "en")).toBe("Sep 2023");
    expect(formatYearMonth(jan, "tr")).toMatch(/Oca.*2024/);
    expect(formatYearMonth(sep, "tr")).toMatch(/Eyl.*2023/);
  });

  it("formats plain YYYY without adding a month", () => {
    const y = parseYearMonth("2025");
    expect(y).not.toBeNull();
    if (!y) return;
    expect(formatYearMonth(y, "tr")).toBe("2025");
    expect(formatYearMonth(y, "en")).toBe("2025");
  });

  it("builds ongoing, closed, and single-date ranges", () => {
    const ongoing = formatDateRange("2023-09", undefined, true, "en");
    expect(ongoing).toEqual({
      start: { iso: "2023-09", text: "Sep 2023" },
      ongoing: true,
    });

    const closed = formatDateRange("2022-06", "2024-05", true, "en");
    expect(closed).toEqual({
      start: { iso: "2022-06", text: "Jun 2022" },
      end: { iso: "2024-05", text: "May 2024" },
      ongoing: false,
    });

    const single = formatDateRange("2025", undefined, false, "tr");
    expect(single).toEqual({
      start: { iso: "2025", text: "2025" },
      ongoing: false,
    });

    expect(formatDateRange(undefined, "2025", false, "tr")).toBeNull();
  });
});
