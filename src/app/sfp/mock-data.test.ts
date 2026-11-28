import { describe, expect, it } from "vitest";
import { generateSixMonthRecords } from "./mock-data";

describe("generateSixMonthRecords", () => {
  it("is deterministic across calls", () => {
    const a = generateSixMonthRecords();
    const b = generateSixMonthRecords();
    expect(a).toEqual(b);
  });

  it("spans 6 distinct months from 2026-06 through 2026-11", () => {
    const records = generateSixMonthRecords();
    const months = [...new Set(records.map((r) => r.date.slice(0, 7)))].sort();
    expect(months).toEqual(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
  });

  it("includes both CEN and Ciena vendors and all 3 classifications", () => {
    const records = generateSixMonthRecords();
    const vendors = new Set(records.map((r) => r.vendor));
    const kinds = new Set(records.map((r) => r.kind));
    expect(vendors).toEqual(new Set(["CEN", "Ciena"]));
    expect(kinds).toEqual(new Set(["success", "business", "system"]));
    expect(records.length).toBeGreaterThan(250);
  });
});
