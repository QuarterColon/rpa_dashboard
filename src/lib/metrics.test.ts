import { describe, it, expect } from "vitest";
import { durationMs, normalizeStatus, summarize } from "./metrics";
describe("lifecycle metrics", () => {
  it("calculates valid durations and rejects missing or negative intervals", () => {
    expect(durationMs("2025-01-01T00:00:00Z", "2025-01-01T00:02:00Z")).toBe(
      120000,
    );
    expect(durationMs(null, "2025-01-01T00:02:00Z")).toBeNull();
    expect(
      durationMs("2025-01-02T00:00:00Z", "2025-01-01T00:00:00Z"),
    ).toBeNull();
  });
  it("normalizes A360 result statuses", () => {
    expect(normalizeStatus("SUCCESSFUL")).toBe("completed");
    expect(normalizeStatus("UNSUCCESSFUL")).toBe("failed");
    expect(normalizeStatus("ACTIVE")).toBe("running");
  });
  it("counts distinct terminal items and leaves unfinished out of success denominator", () => {
    const s = summarize([
      {
        status: "completed" as const,
        pickupAt: "2025-01-01T00:00:00Z",
        startedAt: "2025-01-01T00:01:00Z",
        endedAt: "2025-01-01T00:02:00Z",
      },
      { status: "failed" as const },
      { status: "running" as const },
    ]);
    expect(s.total).toBe(3);
    expect(s.successRate).toBe(0.5);
    expect(s.running).toBe(1);
  });
});
