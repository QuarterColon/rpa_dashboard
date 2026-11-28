"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Check, CheckCircle2, ChevronDown, CircleAlert, Cpu, Filter, Search, ShieldAlert, Sparkles, X } from "lucide-react";
import {
  DeviceExceptionsChart,
  ExceptionMixChart,
  HourlyActivityChart,
  MonthlyPerformanceChart,
  MonthlyReasonTrendChart,
  MonthlyVendorTrendChart,
  OutcomeTrendChart,
  StatusDistributionChart,
} from "./audit-charts";
import { AuditMetric } from "./audit-components";
import { initialRecords, type Event, type Kind, type Vendor } from "./mock-data";

const kindLabel: Record<Kind, string> = {
  success: "Success",
  business: "Business exception",
  system: "System exception",
};

export default function Dashboard() {
  const [records, setRecords] = useState<Event[]>(initialRecords);
  const [dataSource, setDataSource] = useState("6-MONTH SAMPLE");
  const [vendor, setVendor] = useState<"All vendors" | Vendor>("All vendors");
  const [month, setMonth] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [kind, setKind] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [hourFilter, setHourFilter] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Event | null>(null);
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState("");
  const [loadedFilesCount, setLoadedFilesCount] = useState(0);

  useEffect(() => {
    fetch("/api/sfp/events")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not read configured workbook");
        if (result.configured) {
          const live: Event[] = result.events;
          const configuredVendors = new Set(live.map((event) => event.vendor));
          const fileCount = (result.sources?.cenFiles ?? 0) + (result.sources?.cienaFiles ?? 0);
          setLoadedFilesCount(fileCount);
          setRecords([...live, ...initialRecords.filter((event) => !configuredVendors.has(event.vendor))]);
          setDataSource(configuredVendors.size === 2 ? "LIVE WORKBOOKS" : "LIVE + SAMPLE");
        }
      })
      .catch((error: unknown) => {
        setNotice(error instanceof Error ? error.message : "Could not read configured workbook");
      });
  }, []);

  const months = useMemo(
    () => [...new Set(records.map((r) => r.date.slice(0, 7)).filter(Boolean))].sort().reverse(),
    [records]
  );

  const vendorRecords = useMemo(
    () => (vendor === "All vendors" ? records : records.filter((r) => r.vendor === vendor)),
    [records, vendor]
  );

  const statuses = useMemo(
    () => [...new Set(vendorRecords.map((r) => r.status).filter(Boolean))].sort(),
    [vendorRecords]
  );

  const filtered = useMemo(
    () =>
      vendorRecords.filter((r) => {
        const matchKind = kind === "all" || r.kind === kind;
        const matchStatus = statusFilter === "all" || r.status === statusFilter;
        const term = query.toLowerCase();
        const matchQuery =
          !term || [r.id, r.plan, r.device, r.status, r.note].some((v) => v.toLowerCase().includes(term));
        const inMonth = month === "all" || r.date.startsWith(month);
        const inDates = (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate);
        const inHour = hourFilter === null || Number(r.time.slice(0, 2)) === hourFilter;
        return matchKind && matchStatus && matchQuery && inMonth && inDates && inHour;
      }),
    [kind, query, statusFilter, month, startDate, endDate, hourFilter, vendorRecords]
  );

  const kpis = useMemo(() => {
    const total = filtered.length;
    const successCount = filtered.filter((r) => r.kind === "success").length;
    const businessCount = filtered.filter((r) => r.kind === "business").length;
    const systemCount = filtered.filter((r) => r.kind === "system").length;
    const exceptionCount = businessCount + systemCount;
    const completionRate = total ? Math.round((successCount / total) * 100) : 0;
    const exceptionRate = total ? Math.round((exceptionCount / total) * 100) : 0;
    const uniqueDevices = new Set(filtered.map((e) => e.device).filter(Boolean)).size;
    const atRiskDevices = new Set(
      filtered.filter((e) => e.kind !== "success").map((e) => e.device).filter(Boolean)
    ).size;

    // Monthly series for sparklines & MoM deltas
    const byMonth = new Map<string, { total: number; success: number; exception: number }>();
    for (const ev of filtered) {
      const ym = ev.date.slice(0, 7);
      if (!ym) continue;
      const bucket = byMonth.get(ym) ?? { total: 0, success: 0, exception: 0 };
      bucket.total++;
      if (ev.kind === "success") bucket.success++;
      else bucket.exception++;
      byMonth.set(ym, bucket);
    }
    const sortedMonths = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const volumeSpark = sortedMonths.map(([, v]) => v.total);
    const completionSpark = sortedMonths.map(([, v]) => (v.total ? Math.round((v.success / v.total) * 100) : 0));
    const exceptionSpark = sortedMonths.map(([, v]) => (v.total ? Math.round((v.exception / v.total) * 100) : 0));

    let volumeDelta: string | undefined;
    let volumeDeltaPos: boolean | undefined;
    let passDelta: string | undefined;
    let passDeltaPos: boolean | undefined;
    if (sortedMonths.length >= 2) {
      const prev = sortedMonths[sortedMonths.length - 2][1];
      const curr = sortedMonths[sortedMonths.length - 1][1];
      if (prev.total > 0) {
        const pct = Math.round(((curr.total - prev.total) / prev.total) * 100);
        volumeDelta = `${pct >= 0 ? "+" : ""}${pct}% MoM`;
        volumeDeltaPos = pct >= 0;
      }
      const prevPass = prev.total ? Math.round((prev.success / prev.total) * 100) : 0;
      const currPass = curr.total ? Math.round((curr.success / curr.total) * 100) : 0;
      const diff = currPass - prevPass;
      passDelta = `${diff >= 0 ? "+" : ""}${diff} pts MoM`;
      passDeltaPos = diff >= 0;
    }

    const reasonCounts = new Map<string, number>();
    for (const ev of filtered) {
      if (ev.kind === "success") continue;
      reasonCounts.set(ev.status, (reasonCounts.get(ev.status) ?? 0) + 1);
    }
    const topDriver = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1])[0];

    return {
      total,
      successCount,
      businessCount,
      systemCount,
      completionRate,
      exceptionRate,
      uniqueDevices,
      atRiskDevices,
      volumeSpark,
      completionSpark,
      exceptionSpark,
      volumeDelta,
      volumeDeltaPos,
      passDelta,
      passDeltaPos,
      topDriver: topDriver ? { status: topDriver[0], count: topDriver[1] } : null,
    };
  }, [filtered]);

  const resetAll = () => {
    setVendor("All vendors");
    setMonth("all");
    setStartDate("");
    setEndDate("");
    setKind("all");
    setStatusFilter("all");
    setHourFilter(null);
    setQuery("");
    setPage(0);
  };

  const activeChips: { label: string; clear: () => void }[] = [];
  if (vendor !== "All vendors") activeChips.push({ label: `Vendor: ${vendor}`, clear: () => { setVendor("All vendors"); setPage(0); } });
  if (month !== "all") activeChips.push({ label: `Month: ${month}`, clear: () => { setMonth("all"); setPage(0); } });
  if (kind !== "all") activeChips.push({ label: `Class: ${kindLabel[kind as Kind] ?? kind}`, clear: () => { setKind("all"); setPage(0); } });
  if (statusFilter !== "all") activeChips.push({ label: `Status: ${statusFilter}`, clear: () => { setStatusFilter("all"); setPage(0); } });
  if (hourFilter !== null) activeChips.push({ label: `Hour: ${String(hourFilter).padStart(2, "0")}:00`, clear: () => { setHourFilter(null); setPage(0); } });
  if (query) activeChips.push({ label: `Search: "${query}"`, clear: () => { setQuery(""); setPage(0); } });

  const maxPages = Math.max(1, Math.ceil(filtered.length / 8));
  const pageRows = filtered.slice(page * 8, page * 8 + 8);

  return (
    <main className="auditWorkspace">
      <section className="auditMain">
        <header className="auditMasthead">
          <div className="crumb"><b>Audit overview</b></div>
          <div className="top-actions"><span className="sample-chip"><i /> {dataSource}</span></div>
        </header>

        <div className="auditCanvas">
          <div className="eyebrow"><span className="eyebrow-mark">✳</span> CEN NETWORK OPERATIONS <span className="eyebrow-line" /></div>
          <section className="auditHero">
            <div>
              <h1>Audit<br /><em>command center.</em></h1>
              <p className="hero-copy">Every plan. Every port. Interactive 6-month telemetry across CEN &amp; Ciena audits.</p>
            </div>
            <div className="hero-right">
              <div className="sync-label">
                <span className="live-dot" />{" "}
                {dataSource.includes("LIVE")
                  ? `WORKBOOK CONNECTED${loadedFilesCount ? ` · ${loadedFilesCount} FILES` : ""}`
                  : "6-MONTH TELEMETRY"}{" "}
                <span className="sync-sep">·</span> {records.length} RECORDS
              </div>
            </div>
          </section>

          <div className="auditFilters">
            <div className="auditFilterGrid">
              <label>
                Vendor
                <select value={vendor} onChange={(e) => { setVendor(e.target.value as "All vendors" | Vendor); setPage(0); }}>
                  <option>All vendors</option>
                  <option>CEN</option>
                  <option>Ciena</option>
                </select>
              </label>
              <label>
                Month
                <select value={month} onChange={(e) => { setMonth(e.target.value); setPage(0); }}>
                  <option value="all">All months (6M)</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date(`${m}-01T00:00:00`))}
                    </option>
                  ))}
                </select>
              </label>
              <label>From<input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setMonth("all"); setPage(0); }} /></label>
              <label>To<input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setMonth("all"); setPage(0); }} /></label>
              <label>
                Classification
                <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(0); }}>
                  <option value="all">All outcomes</option>
                  <option value="success">Success</option>
                  <option value="business">Business exception</option>
                  <option value="system">System exception</option>
                </select>
              </label>
              <label>
                Status
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
                  <option value="all">All statuses</option>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <button className="reset-filters" onClick={resetAll}>Reset</button>
            </div>
          </div>

          <section className="auditMetricGrid auditMetricGrid4">
            <AuditMetric
              label="AUDIT RUNS IN SCOPE"
              value={kpis.total}
              unit=" runs"
              detail={`${kpis.successCount} passed · ${kpis.businessCount + kpis.systemCount} flagged`}
              icon={<Activity size={16} />}
              tone="blue"
              sparkline={kpis.volumeSpark}
              delta={kpis.volumeDelta}
              deltaPositive={kpis.volumeDeltaPos}
            />
            <AuditMetric
              label="COMPLETION RATE"
              value={kpis.completionRate}
              unit="%"
              detail={`${kpis.successCount} successful port audits`}
              icon={<CheckCircle2 size={16} />}
              tone="teal"
              sparkline={kpis.completionSpark}
              delta={kpis.passDelta}
              deltaPositive={kpis.passDeltaPos}
              active={kind === "success"}
              onClick={() => { setKind(kind === "success" ? "all" : "success"); setPage(0); }}
            />
            <AuditMetric
              label="EXCEPTION RATE"
              value={kpis.exceptionRate}
              unit="%"
              detail={`${kpis.businessCount} business · ${kpis.systemCount} system`}
              icon={<ShieldAlert size={16} />}
              tone="red"
              sparkline={kpis.exceptionSpark}
              delta={`${kpis.atRiskDevices} at-risk devices`}
              active={kind === "business" || kind === "system"}
              onClick={() => { setKind(kind === "business" ? "system" : kind === "system" ? "all" : "business"); setPage(0); }}
            />
            <AuditMetric
              label="DEVICES & TOP DRIVER"
              value={kpis.uniqueDevices}
              unit=" nodes"
              detail={kpis.topDriver ? `Top: ${kpis.topDriver.status} (${kpis.topDriver.count})` : "No exceptions in scope"}
              icon={<Cpu size={16} />}
              tone="amber"
              active={Boolean(kpis.topDriver && statusFilter === kpis.topDriver.status)}
              onClick={
                kpis.topDriver
                  ? () => {
                      const target = kpis.topDriver!.status;
                      setStatusFilter(statusFilter === target ? "all" : target);
                      setPage(0);
                    }
                  : undefined
              }
            />
          </section>

          {activeChips.length > 0 && (
            <div className="auditFilterChips" aria-label="Active chart filters">
              <span className="auditChipsLabel">Active filters:</span>
              {activeChips.map((chip) => (
                <button key={chip.label} type="button" className="auditChip" onClick={chip.clear}>
                  <span>{chip.label}</span>
                  <X size={12} />
                </button>
              ))}
              <button type="button" className="auditChipClear" onClick={resetAll}>Clear all</button>
            </div>
          )}

          <section className="auditOverviewGrid">
            <OutcomeTrendChart events={filtered} singleMonthSelected={month !== "all"} />
            <ExceptionMixChart
              events={filtered}
              activeKind={kind}
              onSelectKind={(next) => { setKind(next); setPage(0); }}
              onFilterReason={(term) => { setQuery(term); setPage(0); }}
            />
          </section>

          <section className="auditInsightGrid">
            <MonthlyPerformanceChart
              events={filtered}
              activeMonth={month}
              onSelectMonth={(ym) => { setMonth(ym); setPage(0); }}
            />
            <MonthlyReasonTrendChart
              events={filtered}
              onSelectStatus={(status) => { setStatusFilter(statusFilter === status ? "all" : status); setPage(0); }}
            />
            <MonthlyVendorTrendChart
              events={filtered}
              activeVendor={vendor}
              onSelectVendor={(v) => { setVendor(v); setPage(0); }}
            />
            <HourlyActivityChart
              events={filtered}
              activeHour={hourFilter}
              onSelectHour={(h) => { setHourFilter(h); setPage(0); }}
            />
            <StatusDistributionChart
              events={filtered}
              activeStatus={statusFilter}
              onSelectStatus={(s) => { setStatusFilter(s); setPage(0); }}
            />
            <DeviceExceptionsChart
              events={filtered}
              onSelectDevice={(dev) => { setQuery(query === dev ? "" : dev); setPage(0); }}
            />
          </section>

          <section className="panel events-panel" id="audit-logs">
            <div className="events-heading">
              <div>
                <div className="auditKicker">THE LATEST FROM YOUR NETWORK</div>
                <h2>Audit activity <span className="live-count">{filtered.length} events</span></h2>
              </div>
              <div className="event-actions">
                <div className="search-box">
                  <Search size={15} />
                  <input
                    placeholder="Search plans, devices, status…"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                  />
                  {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button>}
                  <kbd>/</kbd>
                </div>
                <button
                  className="table-filter"
                  onClick={() => {
                    setKind(kind === "all" ? "business" : kind === "business" ? "system" : "all");
                    setPage(0);
                  }}
                >
                  <Filter size={14} /> Filter
                </button>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>EVENT</th>
                    <th>PLAN ID</th>
                    <th>DEVICE NAME</th>
                    <th>OUTCOME</th>
                    <th>CLASSIFICATION</th>
                    <th>TIME <ChevronDown size={11} /></th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelected(row)}>
                      <td><span className="event-id">{row.id}</span></td>
                      <td><span className="plan-id">{row.plan}</span></td>
                      <td><span className="device-name">{row.device}</span></td>
                      <td>
                        <span className={`outcome ${row.kind}`}>
                          {row.kind === "success" ? <Check size={12} /> : row.kind === "business" ? <CircleAlert size={12} /> : <ShieldAlert size={12} />}
                          {row.status}
                        </span>
                      </td>
                      <td><span className={`type-tag ${row.kind}`}>{kindLabel[row.kind]}</span></td>
                      <td>
                        <span className="time-value">{row.time}</span>
                        <span className="date-value">{row.date.replace("2026-", "")}</span>
                      </td>
                      <td><button className="row-open" aria-label="View event">↗</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pageRows.length === 0 && (
                <div className="empty-state">
                  <Search size={21} />
                  <span>No events match those filters.</span>
                  <button onClick={resetAll}>Clear filters</button>
                </div>
              )}
            </div>
            <div className="table-footer">
              <span>
                Showing <b>{filtered.length ? page * 8 + 1 : 0}–{Math.min((page + 1) * 8, filtered.length)}</b> of <b>{filtered.length}</b> events{" "}
                <span className="sample-note">· {dataSource.includes("LIVE") ? "live workbook" : "6-month sample dataset"}</span>
              </span>
              <div className="pagination">
                <button disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>←</button>
                <span>{page + 1} <i>/</i> {maxPages}</span>
                <button disabled={page >= maxPages - 1} onClick={() => setPage(Math.min(maxPages - 1, page + 1))}>→</button>
              </div>
            </div>
          </section>

          <footer className="page-footer">
            <div><Sparkles size={13} /> A clearer view of the signal in your network.</div>
            <span>CEN AUDIT OPERATIONS <i>·</i> INTERNAL PROTOTYPE</span>
          </footer>
        </div>
      </section>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section className="detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <div>
                <div className="auditKicker">AUDIT EVENT DETAIL</div>
                <h2>{selected.id}</h2>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <div className={`detail-status ${selected.kind}`}>
              {selected.kind === "success" ? <Check size={16} /> : <CircleAlert size={16} />}
              {selected.status}
              <span>{kindLabel[selected.kind]}</span>
            </div>
            <div className="detail-grid">
              <div><small>PLAN ID</small><code>{selected.plan}</code></div>
              <div><small>DEVICE NAME</small><code>{selected.device}</code></div>
              <div><small>DATE &amp; TIME</small><code>{selected.date} · {selected.time}</code></div>
              <div><small>EVENT ID</small><code>{selected.id}</code></div>
            </div>
            <div className="detail-note"><small>WHAT HAPPENED</small><p>{selected.note}</p></div>
            <button className="modal-done" onClick={() => setSelected(null)}>Close details</button>
          </section>
        </div>
      )}
      {notice && <div className="toast"><Check size={15} /> {notice}</div>}
    </main>
  );
}
