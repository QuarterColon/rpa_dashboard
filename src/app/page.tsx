import Link from "next/link";
import { loadSelection } from "@/lib/dashboard-data";
import { summarize } from "@/lib/metrics";
import OverviewDashboard, {
  type OverviewItem,
  type OverviewPeriod,
  type TrendPoint,
} from "./overview-dashboard";

type RangeKey = "7d" | "30d" | "90d" | "all";
type Search = Promise<{ processId?: string; queue?: string }>;

const ranges: { key: RangeKey; days: number | null }[] = [
  { key: "7d", days: 7 },
  { key: "30d", days: 30 },
  { key: "90d", days: 90 },
  { key: "all", days: null },
];

function makeTrend(items: OverviewItem[], range: RangeKey): TrendPoint[] {
  const counts = new Map<string, TrendPoint>();
  if (range === "all") {
    for (const item of items) {
      if (!item.createdOn) continue;
      const key = item.createdOn.slice(0, 7);
      const point = counts.get(key) ?? {
        key,
        label: new Intl.DateTimeFormat("en-IN", {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        }).format(new Date(`${key}-01T00:00:00Z`)),
        added: 0,
        completed: 0,
        failed: 0,
      };
      point.added += 1;
      if (item.status === "completed") point.completed += 1;
      if (item.status === "failed") point.failed += 1;
      counts.set(key, point);
    }
    return [...counts.values()].sort((a, b) => a.key.localeCompare(b.key));
  }

  const days = ranges.find((x) => x.key === range)?.days ?? 30;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);
    const key = date.toISOString().slice(0, 10);
    counts.set(key, {
      key,
      label: new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(date),
      added: 0,
      completed: 0,
      failed: 0,
    });
  }
  for (const item of items) {
    if (!item.createdOn) continue;
    const point = counts.get(item.createdOn.slice(0, 10));
    if (!point) continue;
    point.added += 1;
    if (item.status === "completed") point.completed += 1;
    if (item.status === "failed") point.failed += 1;
  }
  return [...counts.values()];
}

function periodItems(items: OverviewItem[], range: RangeKey): OverviewItem[] {
  const days = ranges.find((x) => x.key === range)?.days;
  if (days === null || days === undefined) return items;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  today.setUTCDate(today.getUTCDate() - (days - 1));
  const start = today.toISOString().slice(0, 10);
  return items.filter((item) => {
    const date = item.createdOn?.slice(0, 10);
    return date && date >= start;
  });
}

function buildPeriod(items: OverviewItem[], range: RangeKey): OverviewPeriod {
  const scoped = periodItems(items, range);
  const summary = summarize(
    scoped.map((item) => ({
      status: item.status,
      pickupAt: item.createdOn,
      startedAt: item.startTime,
      endedAt: item.endTime,
    })),
  );
  return {
    total: summary.total,
    completed: summary.completed,
    failed: summary.failed,
    running: summary.running,
    queued:
      summary.total - summary.completed - summary.failed - summary.running,
    successRate: summary.successRate,
    avgWait: summary.avgWait,
    avgProcessing: summary.avgProcessing,
    p95Processing: summary.p95Processing,
    trend: makeTrend(scoped, range),
  };
}

export default async function Home({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const { queues, items, error } = await loadSelection(
    params.processId,
    params.queue,
  );
  const queueName = queues.find((queue) => queue.id === params.queue)?.name;
  const visibleItems: OverviewItem[] = items.map((item) => ({
    id: item.id,
    queueId: item.queueId,
    createdOn: item.createdOn,
    startTime: item.startTime,
    endTime: item.endTime,
    status: item.status,
    sourceStatus: item.sourceStatus,
  }));
  const periods = Object.fromEntries(
    ranges.map(({ key }) => [key, buildPeriod(visibleItems, key)]),
  ) as Record<RangeKey, OverviewPeriod>;
  const recentItems = [...visibleItems]
    .sort((a, b) => (b.createdOn ?? "").localeCompare(a.createdOn ?? ""))
    .slice(0, 200);

  return (
    <main className="overviewPage">
      <div className="overviewTopbar">
        <Link
          className="overviewBrand"
          href="/"
          aria-label="A360 live overview"
        >
          <span className="overviewBrandMark">A</span>
          <span>
            <strong>Automation Ops</strong>
            <small>CONTROL ROOM MONITOR</small>
          </span>
        </Link>
        <div className="topbarStatus">
          <span className="connectionDot" />
          Live Control Room data
          <Link className="sfpDashboardLink" href="/sfp">
            SFP audit dashboard
          </Link>
        </div>
      </div>

      <section className="overviewContent">
        <header className="overviewHero">
          <div>
            <div className="heroEyebrow">
              <span className="heroEyebrowIcon">◈</span> WORKLOAD INTELLIGENCE
            </div>
            <h1>Queue performance</h1>
            <p>
              Follow work from queue arrival through processing and completion.
            </p>
          </div>
          <div className="heroQueue">
            <span className="heroQueueIcon">▤</span>
            <span>
              <small>SELECTED QUEUE</small>
              <strong>{queueName ?? "Choose a queue"}</strong>
            </span>
          </div>
        </header>

        <form className="overviewFilters" action="/">
          <label className="overviewInputGroup">
            <span className="inputIcon">⌕</span>
            <span className="inputText">
              <small>PROCESS ID</small>
              <input
                name="processId"
                defaultValue={params.processId}
                placeholder="Filter by automation"
              />
            </span>
          </label>
          <label className="overviewInputGroup queueInputGroup">
            <span className="inputIcon">▤</span>
            <span className="inputText">
              <small>WORK QUEUE</small>
              <select name="queue" defaultValue={params.queue ?? ""}>
                <option value="">Choose a queue</option>
                {queues.map((queue) => (
                  <option value={queue.id} key={queue.id}>
                    {queue.name} ({queue.id})
                  </option>
                ))}
              </select>
            </span>
          </label>
          <button className="overviewLoadButton" type="submit">
            <span aria-hidden="true">↻</span> Load overview
          </button>
          <div className="filterHint">Process ID is optional</div>
        </form>

        {error ? (
          <div className="overviewMessage errorPanel">
            <span className="messageIcon">!</span>
            <span>
              <strong>Control Room request failed</strong>
              <small>{error}</small>
            </span>
          </div>
        ) : !params.queue ? (
          <div className="overviewWelcome">
            <div className="welcomeGraphic" aria-hidden="true">
              <div className="welcomeOrbit orbitOne" />
              <div className="welcomeOrbit orbitTwo" />
              <div className="welcomeCore">A</div>
              <span className="welcomeNode nodeOne">✓</span>
              <span className="welcomeNode nodeTwo">↗</span>
              <span className="welcomeNode nodeThree">◷</span>
            </div>
            <div>
              <span className="welcomeEyebrow">READY WHEN YOU ARE</span>
              <h2>Your workload, at a glance.</h2>
              <p>
                Choose a queue above to load live item volumes, outcomes, and
                lifecycle timings.
              </p>
            </div>
          </div>
        ) : (
          <OverviewDashboard
            periods={periods}
            items={recentItems}
            queueName={queueName ?? params.queue}
          />
        )}
      </section>
      <footer className="overviewFooter">
        <span>Automation Anywhere 360</span>
        <span>
          Live queue monitoring · Source timestamps in Control Room time
        </span>
      </footer>
    </main>
  );
}
