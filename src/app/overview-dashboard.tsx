"use client";

import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { durationMs, type Status } from "@/lib/metrics";

export type OverviewItem = {
  id: string;
  queueId: string;
  createdOn: string | null;
  startTime: string | null;
  endTime: string | null;
  status: Status;
  sourceStatus: string;
};

export type TrendPoint = {
  key: string;
  label: string;
  added: number;
  completed: number;
  failed: number;
};

export type OverviewPeriod = {
  total: number;
  completed: number;
  failed: number;
  running: number;
  queued: number;
  successRate: number | null;
  avgWait: number | null;
  avgProcessing: number | null;
  p95Processing: number | null;
  trend: TrendPoint[];
};

type RangeKey = "7d" | "30d" | "90d" | "all";
type StatusFilter = "all" | "completed" | "failed" | "running" | "queued";

const ranges: { key: RangeKey; label: string; days: number | null }[] = [
  { key: "7d", label: "7D", days: 7 },
  { key: "30d", label: "30D", days: 30 },
  { key: "90d", label: "90D", days: 90 },
  { key: "all", label: "All time", days: null },
];

const statusColors: Record<Exclude<StatusFilter, "all">, string> = {
  completed: "var(--status-completed)",
  failed: "var(--status-failed)",
  running: "var(--status-running)",
  queued: "var(--status-queued)",
};

const number = (value: number) => value.toLocaleString("en-IN");
const durationLabel = (value: number | null) => {
  if (value === null) return "—";
  const totalMinutes = Math.round(value / 60_000);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;
  if (days) return `${days}d ${hours}h ${minutes}m`;
  return `${hours}h ${minutes}m`;
};
const timestamp = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

function statusLabel(status: StatusFilter) {
  return status === "all" ? "All statuses" : status;
}

function cutoffFor(range: RangeKey) {
  const days = ranges.find((item) => item.key === range)?.days;
  if (!days) return null;
  const cutoff = new Date();
  cutoff.setUTCHours(0, 0, 0, 0);
  cutoff.setUTCDate(cutoff.getUTCDate() - (days - 1));
  return cutoff.toISOString().slice(0, 10);
}

export default function OverviewDashboard({
  periods,
  items,
  queueName,
}: {
  periods: Record<RangeKey, OverviewPeriod>;
  items: OverviewItem[];
  queueName: string;
}) {
  const [range, setRange] = useState<RangeKey>("30d");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(8);
  const period = periods[range];
  const cutoff = cutoffFor(range);

  const statusData = [
    { key: "completed" as const, name: "Completed", value: period.completed },
    { key: "failed" as const, name: "Failed", value: period.failed },
    { key: "running" as const, name: "Running", value: period.running },
    { key: "queued" as const, name: "Queued / other", value: period.queued },
  ];

  const visibleItems = useMemo(() => {
    return items
      .filter(
        (item) =>
          !cutoff || (item.createdOn && item.createdOn.slice(0, 10) >= cutoff),
      )
      .filter((item) => {
        if (status === "all") return true;
        if (status === "queued")
          return item.status === "queued" || item.status === "unknown";
        return item.status === status;
      })
      .filter((item) =>
        item.id.toLowerCase().includes(search.trim().toLowerCase()),
      );
  }, [cutoff, items, search, status]);

  const timeline = [
    { label: "Queue wait", value: period.avgWait, tone: "wait" },
    {
      label: "Processing average",
      value: period.avgProcessing,
      tone: "process",
    },
    { label: "Processing P95", value: period.p95Processing, tone: "p95" },
  ];
  const maxLogDuration = Math.max(
    1,
    ...timeline.map((item) => Math.log1p((item.value ?? 0) / 60_000)),
  );

  function selectStatus(key: string | undefined) {
    if (
      key === "completed" ||
      key === "failed" ||
      key === "running" ||
      key === "queued"
    ) {
      setStatus((current) => (current === key ? "all" : key));
      setVisibleCount(8);
    }
  }

  return (
    <>
      <section className="overviewControlRow" aria-label="Dashboard time range">
        <div>
          <span className="sectionKicker">LIVE SNAPSHOT</span>
          <h2>{queueName}</h2>
        </div>
        <div className="rangeControl" role="group" aria-label="Time range">
          {ranges.map((item) => (
            <button
              key={item.key}
              className={
                range === item.key ? "rangeButton selected" : "rangeButton"
              }
              type="button"
              onClick={() => {
                setRange(item.key);
                setVisibleCount(8);
              }}
              aria-pressed={range === item.key}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="overviewKpis" aria-label="Queue metrics">
        <article className="overviewKpi primaryKpi">
          <div className="kpiIcon itemsIcon">▦</div>
          <span>Work items</span>
          <strong>{number(period.total)}</strong>
          <small>In selected period</small>
          <i className="kpiSpark sparkBlue" />
        </article>
        <article className="overviewKpi">
          <div className="kpiIcon successIcon">✓</div>
          <span>Success rate</span>
          <strong>
            {period.successRate === null
              ? "—"
              : `${(period.successRate * 100).toFixed(2)}%`}
          </strong>
          <small>
            {number(period.completed)} of{" "}
            {number(period.completed + period.failed)} terminal
          </small>
          <i className="kpiSpark sparkGreen" />
        </article>
        <article className="overviewKpi">
          <div className="kpiIcon failedIcon">!</div>
          <span>Failed items</span>
          <strong>{number(period.failed)}</strong>
          <small>Current failed status</small>
          <i className="kpiSpark sparkRed" />
        </article>
        <article className="overviewKpi">
          <div className="kpiIcon waitIcon">◷</div>
          <span>Average queue wait</span>
          <strong>{durationLabel(period.avgWait)}</strong>
          <small>Added to process start</small>
          <i className="kpiSpark sparkAmber" />
        </article>
        <article className="overviewKpi">
          <div className="kpiIcon processIcon">↗</div>
          <span>Average processing</span>
          <strong>{durationLabel(period.avgProcessing)}</strong>
          <small>Start to end timestamp</small>
          <i className="kpiSpark sparkPurple" />
        </article>
        <article className="overviewKpi">
          <div className="kpiIcon runningIcon">⟳</div>
          <span>In progress</span>
          <strong>{number(period.running)}</strong>
          <small>{number(period.queued)} queued / other</small>
          <i className="kpiSpark sparkBlue" />
        </article>
      </section>

      <section className="overviewCharts">
        <article className="visualCard workloadCard">
          <div className="visualCardHeader">
            <div>
              <span className="sectionKicker">VOLUME &amp; OUTCOMES</span>
              <h2>Workload trend</h2>
              <p>Items grouped by the date they entered the queue</p>
            </div>
            <span className="chartPeriodBadge">
              {range === "all"
                ? "Monthly"
                : `Last ${ranges.find((x) => x.key === range)?.days} days`}
            </span>
          </div>
          {period.trend.length ? (
            <div className="workloadChart">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={period.trend}
                  margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="addedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--chart-blue)"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--chart-blue)"
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--chart-grid)"
                    strokeDasharray="4 6"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--chart-text)", fontSize: 11 }}
                    interval="preserveStartEnd"
                    minTickGap={18}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--chart-text)", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--line)",
                      borderRadius: 12,
                      color: "var(--text-strong)",
                      boxShadow: "var(--shadow)",
                    }}
                    labelStyle={{
                      color: "var(--text-strong)",
                      fontWeight: 700,
                    }}
                    itemStyle={{ color: "var(--text)" }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    height={36}
                    iconType="circle"
                    wrapperStyle={{ color: "var(--muted)", fontSize: 11 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="added"
                    name="Added"
                    stroke="var(--chart-blue)"
                    strokeWidth={2.5}
                    fill="url(#addedFill)"
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    name="Completed status"
                    stroke="var(--status-completed)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="failed"
                    name="Failed status"
                    stroke="var(--status-failed)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chartEmpty">
              No dated work items in this period.
            </div>
          )}
          <p className="chartFootnote">
            Outcome lines show each item’s current status, grouped by its
            queue-added date.
          </p>
        </article>

        <article className="visualCard statusCard">
          <div className="visualCardHeader">
            <div>
              <span className="sectionKicker">CURRENT STATE</span>
              <h2>Queue health</h2>
              <p>Click a segment to filter recent items</p>
            </div>
          </div>
          <div className="statusChartWrap">
            <div className="statusDonut">
              {period.total ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={66}
                      outerRadius={91}
                      paddingAngle={3}
                      stroke="none"
                      onClick={(entry) => selectStatus(entry?.payload?.key)}
                      style={{ cursor: "pointer", outline: "none" }}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.key} fill={statusColors[entry.key]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--line)",
                        borderRadius: 12,
                        color: "var(--text-strong)",
                        boxShadow: "var(--shadow)",
                      }}
                      itemStyle={{ color: "var(--text)" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : null}
              <div className="donutCenter">
                <strong>{number(period.total)}</strong>
                <span>items</span>
              </div>
            </div>
            <div className="statusBreakdown">
              {statusData.map((entry) => (
                <button
                  type="button"
                  key={entry.key}
                  className={
                    status === entry.key
                      ? "statusBreakdownRow chosen"
                      : "statusBreakdownRow"
                  }
                  onClick={() => selectStatus(entry.key)}
                >
                  <i style={{ background: statusColors[entry.key] }} />
                  <span>{entry.name}</span>
                  <strong>{number(entry.value)}</strong>
                </button>
              ))}
              {status !== "all" ? (
                <button
                  className="clearStatus"
                  type="button"
                  onClick={() => setStatus("all")}
                >
                  Clear status filter
                </button>
              ) : null}
            </div>
          </div>
          <div className="healthFooter">
            <span className="healthPulse" />
            <span>
              {status === "all"
                ? "All queue statuses"
                : `Filtering: ${statusLabel(status)}`}
            </span>
            <strong>
              {period.successRate === null
                ? "—"
                : `${(period.successRate * 100).toFixed(2)}% success`}
            </strong>
          </div>
        </article>
      </section>

      <section className="overviewLowerGrid">
        <article className="visualCard timingCard">
          <div className="visualCardHeader">
            <div>
              <span className="sectionKicker">LIFECYCLE TIMING</span>
              <h2>Where time is spent</h2>
              <p>
                Log scale keeps short processing times visible beside long waits
              </p>
            </div>
            <span className="timingIcon">◷</span>
          </div>
          <div className="timingRows">
            {timeline.map((metric) => (
              <div className="timingRow" key={metric.label}>
                <div className="timingMeta">
                  <span>{metric.label}</span>
                  <strong>{durationLabel(metric.value)}</strong>
                </div>
                <div
                  className="timingTrack"
                  role="img"
                  aria-label={`${metric.label}: ${durationLabel(metric.value)}`}
                >
                  <i
                    className={`timingFill ${metric.tone}`}
                    style={{
                      width: `${metric.value === null ? 0 : Math.max(3, (Math.log1p(metric.value / 60_000) / maxLogDuration) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="timingLegend">
            <span>Log scale · labels show elapsed time</span>
            <span>Queue wait: added → start · Processing: start → end</span>
          </div>
        </article>

        <article className="visualCard recentCard">
          <div className="visualCardHeader recentHeader">
            <div>
              <span className="sectionKicker">LIVE REGISTER</span>
              <h2>Recent work items</h2>
              <p>Latest returned items for {queueName}</p>
            </div>
            <span className="resultCount">
              {number(visibleItems.length)} shown
            </span>
          </div>
          <div className="tableTools">
            <label className="searchBox">
              <span aria-hidden="true">⌕</span>
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleCount(8);
                }}
                placeholder="Search item ID"
                aria-label="Search item ID"
              />
            </label>
            <div className="activeFilterChip">
              <span className="connectionDot" /> {statusLabel(status)}
            </div>
          </div>
          {visibleItems.length ? (
            <div className="overviewTableScroll">
              <table className="overviewTable">
                <thead>
                  <tr>
                    <th>WORK ITEM</th>
                    <th>ADDED TO QUEUE</th>
                    <th>PROCESS START</th>
                    <th>PROCESS END</th>
                    <th>ELAPSED</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.slice(0, visibleCount).map((item) => (
                    <tr key={`${item.queueId}:${item.id}`}>
                      <td>
                        <span className="itemIdMark">#</span>
                        {item.id}
                      </td>
                      <td>{timestamp(item.createdOn)}</td>
                      <td>{timestamp(item.startTime)}</td>
                      <td>{timestamp(item.endTime)}</td>
                      <td>
                        {durationLabel(
                          durationMs(item.createdOn, item.endTime),
                        )}
                      </td>
                      <td>
                        <span className={`statusPill ${item.status}`}>
                          {item.sourceStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="tableEmpty">
              No recent items match these filters.
            </div>
          )}
          {visibleItems.length > visibleCount ? (
            <button
              className="loadMoreButton"
              type="button"
              onClick={() => setVisibleCount((count) => count + 8)}
            >
              Show more items <span aria-hidden="true">↓</span>
            </button>
          ) : null}
        </article>
      </section>
      <div className="overviewDataNote">
        <span>ⓘ</span>
        Durations use A360 lifecycle timestamps. Missing or invalid timestamps
        are omitted from averages.
      </div>
    </>
  );
}
