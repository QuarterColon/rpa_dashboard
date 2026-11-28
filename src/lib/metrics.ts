export type Status = "completed" | "failed" | "running" | "queued" | "unknown";
export function durationMs(
  start?: string | null,
  end?: string | null,
): number | null {
  if (!start || !end) return null;
  const n = Date.parse(end) - Date.parse(start);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
export function normalizeStatus(value?: string | null): Status {
  const s = (value ?? "").toLowerCase();
  if (["completed", "successful", "success"].includes(s)) return "completed";
  if (["failed", "unsuccessful", "error"].includes(s)) return "failed";
  if (["active", "running", "in progress"].includes(s)) return "running";
  if (["new", "queued", "ready_to_run", "staged"].includes(s)) return "queued";
  return "unknown";
}
export function percentile(values: number[], p: number): number | null {
  if (!values.length) return null;
  const a = [...values].sort((x, y) => x - y);
  return a[Math.ceil(p * a.length) - 1] ?? null;
}
export function summarize(
  items: {
    status: Status;
    pickupAt?: string | null;
    startedAt?: string | null;
    endedAt?: string | null;
  }[],
) {
  const completed = items.filter(
    (x) => x.status === "completed" || x.status === "failed",
  );
  const waits = items
    .map((x) => durationMs(x.pickupAt, x.startedAt))
    .filter((x): x is number => x !== null);
  const durations = items
    .map((x) => durationMs(x.startedAt, x.endedAt))
    .filter((x): x is number => x !== null);
  return {
    total: items.length,
    completed: items.filter((x) => x.status === "completed").length,
    failed: items.filter((x) => x.status === "failed").length,
    running: items.filter((x) => x.status === "running").length,
    successRate: completed.length
      ? items.filter((x) => x.status === "completed").length / completed.length
      : null,
    avgWait: waits.length
      ? waits.reduce((a, b) => a + b, 0) / waits.length
      : null,
    avgProcessing: durations.length
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : null,
    p95Processing: percentile(durations, 0.95),
  };
}
