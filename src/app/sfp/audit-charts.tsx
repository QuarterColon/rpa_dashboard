"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, Boxes, Command, FileSpreadsheet } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Event, Kind, Vendor } from "./mock-data";

const COLORS = {
  success: "#0f9b84",
  business: "#e8aa42",
  system: "#e9655d",
  cen: "#3b72dc",
  ciena: "#0f9b84",
  rate: "#63a7ff",
};

const TICK_STYLE = { fill: "#7d938d", fontSize: 10 };
const GRID_STROKE = "rgba(130, 155, 148, 0.16)";

type TooltipEntry = {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
};

function ChartTooltip({
  active,
  payload,
  label,
  suffix = "",
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="auditTooltip">
      {label && <div className="auditTooltipTitle">{label}</div>}
      <div className="auditTooltipList">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? idx}`} className="auditTooltipRow">
            <span className="auditTooltipDot" style={{ background: entry.color || "#0f9b84" }} />
            <span className="auditTooltipName">{entry.name}</span>
            <strong className="auditTooltipVal">
              {entry.value}
              {entry.dataKey === "exceptionRate" || entry.dataKey === "passRate" ? "%" : suffix}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatMonthShort(ym: string) {
  if (!ym || ym.length < 7) return ym;
  return new Intl.DateTimeFormat("en", { month: "short", year: "2-digit" }).format(new Date(`${ym}-01T00:00:00`));
}

function formatDateRange(events: Event[]) {
  const dates = events.map((e) => e.date).filter(Boolean).sort();
  if (!dates.length) return "NO DATA IN SCOPE";
  const fmt = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });
  const first = fmt.format(new Date(`${dates[0]}T00:00:00`)).toUpperCase();
  const last = fmt.format(new Date(`${dates[dates.length - 1]}T00:00:00`)).toUpperCase();
  return first === last ? first : `${first} — ${last}`;
}

function getWeekKey(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setUTCDate(diff));
  return monday.toISOString().slice(0, 10);
}

/* 1. Outcome Trend Chart (Daily / Weekly / Monthly + Area / Bar) */
export function OutcomeTrendChart({
  events,
  singleMonthSelected,
}: {
  events: Event[];
  singleMonthSelected: boolean;
}) {
  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly">(
    singleMonthSelected ? "daily" : "weekly"
  );
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [visible, setVisible] = useState<Record<Kind, boolean>>({
    success: true,
    business: true,
    system: true,
  });

  const data = useMemo(() => {
    const buckets = new Map<string, { key: string; label: string; success: number; business: number; system: number }>();
    for (const ev of events) {
      if (!ev.date) continue;
      const key =
        granularity === "monthly"
          ? ev.date.slice(0, 7)
          : granularity === "weekly"
          ? getWeekKey(ev.date)
          : ev.date;
      const label =
        granularity === "monthly"
          ? formatMonthShort(key)
          : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${key}T00:00:00`));
      const row = buckets.get(key) ?? { key, label, success: 0, business: 0, system: 0 };
      row[ev.kind]++;
      buckets.set(key, row);
    }
    return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [events, granularity]);

  const toggleSeries = (k: Kind) => setVisible((prev) => ({ ...prev, [k]: !prev[k] }));
  const periodLabel = useMemo(() => formatDateRange(events), [events]);

  return (
    <article className="panel trend-panel auditTrendPanel">
      <div className="auditPanelHeading">
        <div>
          <div className="auditKicker">THE BIG PICTURE</div>
          <h2>Outcome trend</h2>
        </div>
        <div className="auditChartControls">
          <div className="auditSegmented" role="group" aria-label="Trend granularity">
            {(["daily", "weekly", "monthly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={granularity === mode ? "active" : ""}
                onClick={() => setGranularity(mode)}
              >
                {mode === "daily" ? "Daily" : mode === "weekly" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
          <div className="auditSegmented" role="group" aria-label="Chart style">
            <button type="button" className={chartType === "area" ? "active" : ""} onClick={() => setChartType("area")}>
              Area
            </button>
            <button type="button" className={chartType === "bar" ? "active" : ""} onClick={() => setChartType("bar")}>
              Bar
            </button>
          </div>
        </div>
      </div>

      <div className="chart-legend auditInteractiveLegend">
        <button
          type="button"
          className={`legend-pill ${visible.success ? "on" : "off"}`}
          onClick={() => toggleSeries("success")}
        >
          <i className="legend-line success-line" /> Successful
        </button>
        <button
          type="button"
          className={`legend-pill ${visible.business ? "on" : "off"}`}
          onClick={() => toggleSeries("business")}
        >
          <i className="legend-line business-line" /> Business exceptions
        </button>
        <button
          type="button"
          className={`legend-pill ${visible.system ? "on" : "off"}`}
          onClick={() => toggleSeries("system")}
        >
          <i className="legend-line system-line" /> System exceptions
        </button>
      </div>

      <div className="chart-area auditChartAreaLg">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "area" ? (
              <AreaChart data={data} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="auditSuccessFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.success} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={COLORS.success} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
                <XAxis dataKey="label" tick={TICK_STYLE} axisLine={false} tickLine={false} minTickGap={18} dy={8} />
                <YAxis tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                {visible.success && (
                  <Area type="monotone" dataKey="success" name="Success" stroke={COLORS.success} strokeWidth={2.4} fill="url(#auditSuccessFill)" />
                )}
                {visible.business && (
                  <Area type="monotone" dataKey="business" name="Business exceptions" stroke={COLORS.business} strokeWidth={1.8} fill="transparent" />
                )}
                {visible.system && (
                  <Area type="monotone" dataKey="system" name="System exceptions" stroke={COLORS.system} strokeWidth={1.8} fill="transparent" />
                )}
              </AreaChart>
            ) : (
              <BarChart data={data} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
                <XAxis dataKey="label" tick={TICK_STYLE} axisLine={false} tickLine={false} minTickGap={18} dy={8} />
                <YAxis tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                {visible.success && <Bar dataKey="success" name="Success" stackId="a" fill={COLORS.success} radius={[0, 0, 0, 0]} />}
                {visible.business && <Bar dataKey="business" name="Business exceptions" stackId="a" fill={COLORS.business} />}
                {visible.system && <Bar dataKey="system" name="System exceptions" stackId="a" fill={COLORS.system} radius={[4, 4, 0, 0]} />}
              </BarChart>
            )}
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No trend data in the selected range.</p>
        )}
      </div>

      <div className="chart-footer">
        <span>
          <span className="footer-pulse" /> {data.length} {granularity} buckets · Click legend items to toggle series
        </span>
        <span className="chart-period">{periodLabel}</span>
      </div>
    </article>
  );
}

/* 2. Exception Mix Donut + Dynamic Top Reasons */
export function ExceptionMixChart({
  events,
  activeKind,
  onSelectKind,
  onFilterReason,
}: {
  events: Event[];
  activeKind: string;
  onSelectKind: (kind: string) => void;
  onFilterReason: (term: string) => void;
}) {
  const counts = useMemo(
    () => ({
      success: events.filter((r) => r.kind === "success").length,
      business: events.filter((r) => r.kind === "business").length,
      system: events.filter((r) => r.kind === "system").length,
    }),
    [events]
  );

  const totalExceptions = counts.business + counts.system;
  const total = events.length;

  const pieData = useMemo(
    () =>
      [
        { key: "success", name: "Success", value: counts.success, color: COLORS.success },
        { key: "business", name: "Business", value: counts.business, color: COLORS.business },
        { key: "system", name: "System", value: counts.system, color: COLORS.system },
      ].filter((d) => d.value > 0),
    [counts]
  );

  const reasons = useMemo(
    () => [
      {
        label: "SFP absent",
        query: "SFP Absent",
        count: events.filter((r) => r.status === "SFP Absent").length,
        tone: "amber-bg",
        icon: <Boxes size={14} />,
      },
      {
        label: "Card type mapping",
        query: "Card Type",
        count: events.filter((r) => r.status.toLowerCase().includes("card type")).length,
        tone: "coral-bg",
        icon: <FileSpreadsheet size={14} />,
      },
      {
        label: "Router access",
        query: "login",
        count: events.filter((r) => r.status.toLowerCase().includes("login")).length,
        tone: "blue-bg",
        icon: <Command size={14} />,
      },
    ],
    [events]
  );

  return (
    <article className="panel breakdown-panel auditExceptionPanel">
      <div className="auditPanelHeading">
        <div>
          <div className="auditKicker">WHAT’S GETTING IN THE WAY</div>
          <h2>Exception mix</h2>
        </div>
        <span className="mix-total">
          {totalExceptions} <small>exceptions</small>
        </span>
      </div>

      <div className="auditDonutWrap">
        <div className="auditDonutChart">
          {pieData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={44}
                  outerRadius={66}
                  paddingAngle={3}
                  stroke="none"
                  onClick={(entry: { key?: string }) => {
                    if (!entry?.key) return;
                    onSelectKind(activeKind === entry.key ? "all" : entry.key);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      opacity={activeKind === "all" || activeKind === entry.key ? 1 : 0.3}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="auditEmpty">No data</p>
          )}
          <div className="auditDonutCenter">
            <strong>{total ? Math.round((totalExceptions / total) * 100) : 0}%</strong>
            <span>exception</span>
          </div>
        </div>

        <div className="auditDonutLegend">
          {pieData.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`auditDonutLegItem ${activeKind === item.key ? "active" : ""}`}
              onClick={() => onSelectKind(activeKind === item.key ? "all" : item.key)}
            >
              <span className="tiny-dot" style={{ background: item.color }} />
              <span>{item.name}</span>
              <strong>{item.value}</strong>
              <small>{total ? Math.round((item.value / total) * 100) : 0}%</small>
            </button>
          ))}
        </div>
      </div>

      <div className="mix-divider" />
      <div className="auditKicker reason-kicker">TOP EXCEPTION REASONS (IN SCOPE)</div>
      {reasons.map((item) => (
        <button key={item.label} type="button" className="reason-row" onClick={() => onFilterReason(item.query)}>
          <span className={`reason-icon ${item.tone}`}>{item.icon}</span>
          <span>{item.label}</span>
          <span className="reason-count">{item.count}</span>
          <ArrowDownRight size={13} className="reason-arrow" />
        </button>
      ))}
    </article>
  );
}

/* 3. Monthly Volume & Exception Rate ComposedChart (6-month overview) */
export function MonthlyPerformanceChart({
  events,
  activeMonth,
  onSelectMonth,
}: {
  events: Event[];
  activeMonth: string;
  onSelectMonth: (month: string) => void;
}) {
  const data = useMemo(() => {
    const map = new Map<string, { ym: string; month: string; success: number; business: number; system: number; exceptionRate: number }>();
    for (const ev of events) {
      const ym = ev.date.slice(0, 7);
      if (!ym) continue;
      const item = map.get(ym) ?? { ym, month: formatMonthShort(ym), success: 0, business: 0, system: 0, exceptionRate: 0 };
      item[ev.kind]++;
      map.set(ym, item);
    }
    return [...map.values()]
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .map((item) => {
        const total = item.success + item.business + item.system;
        return {
          ...item,
          exceptionRate: total ? Math.round(((item.business + item.system) / total) * 100) : 0,
        };
      });
  }, [events]);

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>6-MONTH PERFORMANCE</small>
          <h2>Monthly volume &amp; exception rate</h2>
        </div>
        <span className="auditVizHint">Click bar to filter month</span>
      </header>
      <div className="auditChartBox">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 10, right: 6, left: -18, bottom: 0 }}
              onClick={(state) => {
                const payload = state?.activePayload?.[0]?.payload as { ym?: string } | undefined;
                if (payload?.ym) {
                  onSelectMonth(activeMonth === payload.ym ? "all" : payload.ym);
                }
              }}
            >
              <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
              <XAxis dataKey="month" tick={TICK_STYLE} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" tick={TICK_STYLE} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Bar yAxisId="left" dataKey="success" name="Success" stackId="m" fill={COLORS.success} style={{ cursor: "pointer" }} />
              <Bar yAxisId="left" dataKey="business" name="Business" stackId="m" fill={COLORS.business} style={{ cursor: "pointer" }} />
              <Bar yAxisId="left" dataKey="system" name="System" stackId="m" fill={COLORS.system} radius={[4, 4, 0, 0]} style={{ cursor: "pointer" }} />
              <Line yAxisId="right" type="monotone" dataKey="exceptionRate" name="Exception rate" stroke={COLORS.rate} strokeWidth={2.2} dot={{ r: 3.5, fill: COLORS.rate }} />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No monthly data in this selection.</p>
        )}
      </div>
    </article>
  );
}

/* 4. Monthly Exception Drivers Trend */
export function MonthlyReasonTrendChart({
  events,
  onSelectStatus,
}: {
  events: Event[];
  onSelectStatus: (status: string) => void;
}) {
  const { data, topStatuses } = useMemo(() => {
    const exceptionCounts = new Map<string, number>();
    for (const ev of events) {
      if (ev.kind === "success") continue;
      exceptionCounts.set(ev.status, (exceptionCounts.get(ev.status) ?? 0) + 1);
    }
    const top = [...exceptionCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => name);

    const byMonth = new Map<string, Record<string, string | number>>();
    for (const ev of events) {
      const ym = ev.date.slice(0, 7);
      if (!ym) continue;
      const row = byMonth.get(ym) ?? { ym, month: formatMonthShort(ym) };
      for (const s of top) if (row[s] === undefined) row[s] = 0;
      if (top.includes(ev.status)) {
        row[ev.status] = Number(row[ev.status] ?? 0) + 1;
      }
      byMonth.set(ym, row);
    }

    const sorted = [...byMonth.values()].sort((a, b) => String(a.ym).localeCompare(String(b.ym)));
    return { data: sorted, topStatuses: top };
  }, [events]);

  const palette = ["#e8aa42", "#e9655d", "#63a7ff", "#9b7df5"];

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>MONTHLY EXCEPTION DRIVERS</small>
          <h2>Top failure reasons by month</h2>
        </div>
        <span className="auditVizHint">Click legend to filter</span>
      </header>
      <div className="auditChartBox">
        {data.length && topStatuses.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
              <XAxis dataKey="month" tick={TICK_STYLE} axisLine={false} tickLine={false} />
              <YAxis tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              {topStatuses.map((statusName, idx) => (
                <Bar
                  key={statusName}
                  dataKey={statusName}
                  name={statusName}
                  stackId="reasons"
                  fill={palette[idx % palette.length]}
                  radius={idx === topStatuses.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                  onClick={() => onSelectStatus(statusName)}
                  style={{ cursor: "pointer" }}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No exceptions in this selection.</p>
        )}
      </div>
      {topStatuses.length > 0 && (
        <div className="auditLegend auditLegendWrap">
          {topStatuses.map((s, idx) => (
            <button key={s} type="button" className="auditLegendBtn" onClick={() => onSelectStatus(s)}>
              <i style={{ background: palette[idx % palette.length] }} />
              {s}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

/* 5. Status Distribution Horizontal BarChart */
export function StatusDistributionChart({
  events,
  activeStatus,
  onSelectStatus,
}: {
  events: Event[];
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}) {
  const data = useMemo(() => {
    const map = new Map<string, { status: string; short: string; count: number; kind: Kind }>();
    for (const ev of events) {
      const existing = map.get(ev.status) ?? {
        status: ev.status,
        short: ev.status.length > 24 ? `${ev.status.slice(0, 22)}…` : ev.status,
        count: 0,
        kind: ev.kind,
      };
      existing.count++;
      map.set(ev.status, existing);
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [events]);

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>OUTCOME SIGNATURE</small>
          <h2>Most common audit results</h2>
        </div>
        <span className="auditVizHint">Click bar to filter status</span>
      </header>
      <div className="auditChartBox">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
              <XAxis type="number" tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="short" width={145} tick={TICK_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="count"
                name="Events"
                radius={[0, 5, 5, 0]}
                onClick={(entry: { status?: string }) => {
                  if (entry?.status) onSelectStatus(activeStatus === entry.status ? "all" : entry.status);
                }}
                style={{ cursor: "pointer" }}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={COLORS[entry.kind]}
                    opacity={activeStatus === "all" || activeStatus === entry.status ? 1 : 0.32}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No audit results in this selection.</p>
        )}
      </div>
    </article>
  );
}

/* 6. Devices to Investigate (Stacked Business vs System) */
export function DeviceExceptionsChart({
  events,
  onSelectDevice,
}: {
  events: Event[];
  onSelectDevice: (device: string) => void;
}) {
  const data = useMemo(() => {
    const map = new Map<string, { device: string; short: string; business: number; system: number; total: number }>();
    for (const ev of events) {
      if (ev.kind === "success" || !ev.device) continue;
      const item = map.get(ev.device) ?? {
        device: ev.device,
        short: ev.device.length > 22 ? `…${ev.device.slice(-20)}` : ev.device,
        business: 0,
        system: 0,
        total: 0,
      };
      if (ev.kind === "business") item.business++;
      else item.system++;
      item.total++;
      map.set(ev.device, item);
    }
    return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 6);
  }, [events]);

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>REPEATED EXCEPTIONS</small>
          <h2>Devices to investigate</h2>
        </div>
        <span className="auditVizHint">Click bar to filter device</span>
      </header>
      <div className="auditChartBox">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
              <XAxis type="number" tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="short" width={145} tick={TICK_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="business"
                name="Business"
                stackId="dev"
                fill={COLORS.business}
                onClick={(entry: { device?: string }) => entry?.device && onSelectDevice(entry.device)}
                style={{ cursor: "pointer" }}
              />
              <Bar
                dataKey="system"
                name="System"
                stackId="dev"
                fill={COLORS.system}
                radius={[0, 5, 5, 0]}
                onClick={(entry: { device?: string }) => entry?.device && onSelectDevice(entry.device)}
                style={{ cursor: "pointer" }}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No exception devices in this selection.</p>
        )}
      </div>
    </article>
  );
}

/* 7. Hourly Activity ComposedChart */
export function HourlyActivityChart({
  events,
  activeHour,
  onSelectHour,
}: {
  events: Event[];
  activeHour: number | null;
  onSelectHour: (hour: number | null) => void;
}) {
  const data = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: `${String(hour).padStart(2, "0")}`,
      success: 0,
      business: 0,
      system: 0,
      exceptionRate: 0,
    }));
    for (const ev of events) {
      const h = Number(ev.time.slice(0, 2));
      if (Number.isNaN(h) || h < 0 || h > 23) continue;
      hours[h][ev.kind]++;
    }
    return hours
      .filter((h) => h.success + h.business + h.system > 0)
      .map((h) => {
        const total = h.success + h.business + h.system;
        return { ...h, exceptionRate: total ? Math.round(((h.business + h.system) / total) * 100) : 0 };
      });
  }, [events]);

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>RUN DISTRIBUTION</small>
          <h2>Audits by hour</h2>
        </div>
        <span className="auditVizHint">Click hour to filter logs</span>
      </header>
      <div className="auditChartBox">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 10, right: 6, left: -18, bottom: 0 }}
              onClick={(state) => {
                const payload = state?.activePayload?.[0]?.payload as { hour?: number } | undefined;
                if (typeof payload?.hour === "number") {
                  onSelectHour(activeHour === payload.hour ? null : payload.hour);
                }
              }}
            >
              <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
              <XAxis dataKey="label" tick={TICK_STYLE} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" tick={TICK_STYLE} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Bar yAxisId="left" dataKey="success" name="Success" stackId="h" fill={COLORS.success} style={{ cursor: "pointer" }}>
                {data.map((h) => (
                  <Cell key={h.hour} opacity={activeHour === null || activeHour === h.hour ? 1 : 0.3} />
                ))}
              </Bar>
              <Bar yAxisId="left" dataKey="business" name="Business" stackId="h" fill={COLORS.business} style={{ cursor: "pointer" }}>
                {data.map((h) => (
                  <Cell key={h.hour} opacity={activeHour === null || activeHour === h.hour ? 1 : 0.3} />
                ))}
              </Bar>
              <Bar yAxisId="left" dataKey="system" name="System" stackId="h" fill={COLORS.system} radius={[4, 4, 0, 0]} style={{ cursor: "pointer" }}>
                {data.map((h) => (
                  <Cell key={h.hour} opacity={activeHour === null || activeHour === h.hour ? 1 : 0.3} />
                ))}
              </Bar>
              <Line yAxisId="right" type="monotone" dataKey="exceptionRate" name="Exception rate" stroke={COLORS.rate} strokeWidth={1.8} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No time data in this selection.</p>
        )}
      </div>
    </article>
  );
}

/* 8. Monthly Vendor Quality Comparison */
export function MonthlyVendorTrendChart({
  events,
  activeVendor,
  onSelectVendor,
}: {
  events: Event[];
  activeVendor: "All vendors" | Vendor;
  onSelectVendor: (vendor: "All vendors" | Vendor) => void;
}) {
  const [mode, setMode] = useState<"monthly" | "share">("monthly");

  const monthlyData = useMemo(() => {
    const map = new Map<string, { ym: string; month: string; CEN: number; Ciena: number }>();
    for (const ev of events) {
      const ym = ev.date.slice(0, 7);
      if (!ym) continue;
      const row = map.get(ym) ?? { ym, month: formatMonthShort(ym), CEN: 0, Ciena: 0 };
      row[ev.vendor]++;
      map.set(ym, row);
    }
    return [...map.values()].sort((a, b) => a.ym.localeCompare(b.ym));
  }, [events]);

  const shareData = useMemo(
    () =>
      (["CEN", "Ciena"] as const).map((name) => {
        const subset = events.filter((e) => e.vendor === name);
        const total = subset.length;
        const success = subset.filter((e) => e.kind === "success").length;
        const business = subset.filter((e) => e.kind === "business").length;
        const system = subset.filter((e) => e.kind === "system").length;
        return {
          name,
          success: total ? Math.round((success / total) * 100) : 0,
          business: total ? Math.round((business / total) * 100) : 0,
          system: total ? Math.round((system / total) * 100) : 0,
        };
      }),
    [events]
  );

  return (
    <article className="auditViz">
      <header className="auditVizHeader">
        <div>
          <small>VENDOR QUALITY</small>
          <h2>{mode === "monthly" ? "Monthly vendor volume" : "Vendor outcome share (%)"}</h2>
        </div>
        <div className="auditSegmented" role="group" aria-label="Vendor chart mode">
          <button type="button" className={mode === "monthly" ? "active" : ""} onClick={() => setMode("monthly")}>
            Monthly
          </button>
          <button type="button" className={mode === "share" ? "active" : ""} onClick={() => setMode("share")}>
            % Share
          </button>
        </div>
      </header>
      <div className="auditChartBox">
        {events.length ? (
          <ResponsiveContainer width="100%" height="100%">
            {mode === "monthly" ? (
              <BarChart data={monthlyData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
                <XAxis dataKey="month" tick={TICK_STYLE} axisLine={false} tickLine={false} />
                <YAxis tick={TICK_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="CEN"
                  name="CEN"
                  fill={COLORS.cen}
                  radius={[4, 4, 0, 0]}
                  opacity={activeVendor === "All vendors" || activeVendor === "CEN" ? 1 : 0.3}
                  onClick={() => onSelectVendor(activeVendor === "CEN" ? "All vendors" : "CEN")}
                  style={{ cursor: "pointer" }}
                />
                <Bar
                  dataKey="Ciena"
                  name="Ciena"
                  fill={COLORS.ciena}
                  radius={[4, 4, 0, 0]}
                  opacity={activeVendor === "All vendors" || activeVendor === "Ciena" ? 1 : 0.3}
                  onClick={() => onSelectVendor(activeVendor === "Ciena" ? "All vendors" : "Ciena")}
                  style={{ cursor: "pointer" }}
                />
              </BarChart>
            ) : (
              <BarChart data={shareData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 5" />
                <XAxis dataKey="name" tick={TICK_STYLE} axisLine={false} tickLine={false} />
                <YAxis tick={TICK_STYLE} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                <Tooltip content={<ChartTooltip suffix="%" />} />
                <Bar dataKey="success" name="Success" stackId="v" fill={COLORS.success} onClick={(e: { name?: string }) => e?.name && onSelectVendor(e.name as Vendor)} style={{ cursor: "pointer" }} />
                <Bar dataKey="business" name="Business" stackId="v" fill={COLORS.business} onClick={(e: { name?: string }) => e?.name && onSelectVendor(e.name as Vendor)} style={{ cursor: "pointer" }} />
                <Bar dataKey="system" name="System" stackId="v" fill={COLORS.system} radius={[4, 4, 0, 0]} onClick={(e: { name?: string }) => e?.name && onSelectVendor(e.name as Vendor)} style={{ cursor: "pointer" }} />
              </BarChart>
            )}
          </ResponsiveContainer>
        ) : (
          <p className="auditEmpty">No vendor data in this selection.</p>
        )}
      </div>
    </article>
  );
}
