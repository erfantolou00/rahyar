import { describe, expect, it } from "vitest";
import { performanceSeries } from "@/lib/finance/book-history";
import { bookFromTotalRows } from "@/lib/finance/snapshots";

describe("overview totals", () => {
  it("builds the 30-day series from portfolio totals and ignores holding nights", () => {
    const book = bookFromTotalRows(
      [
        { day: "2026-10-01", total_value: "10" },
        { day: "2026-11-16", total_value: 20 },
      ],
      null,
    );
    expect(book.holdings).toEqual([]);
    expect(book.missingSchema).toBe(false);
    expect(performanceSeries(book.totals, "2026-11-17", 25)).toEqual([
      { day: "2026-11-16", value: 20 },
      { day: "2026-11-17", value: 25 },
    ]);
  });

  it("keeps an older total when the month has only one night", () => {
    const book = bookFromTotalRows([{ day: "2026-10-01", total_value: 10 }], null);
    expect(performanceSeries(book.totals, "2026-11-17", 25).map((point) => point.day)).toEqual([
      "2026-10-01",
      "2026-11-17",
    ]);
  });

  it("reports a missing totals table without inventing nights", () => {
    const book = bookFromTotalRows(null, { code: "42P01", message: "relation does not exist" });
    expect(book.missingSchema).toBe(true);
    expect(book.totals).toEqual([]);
    expect(book.holdings).toEqual([]);
    expect(book.caption).toContain("پایگاه");
  });
});
