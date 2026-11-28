import type { ReactNode } from "react";

function MiniSparkline({ points, color }: { points: number[]; color: string }) {
  if (points.length < 2) return null;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = Math.max(1, max - min);
  const width = 74;
  const height = 24;
  const coords = points.map((val, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - 2 - ((val - min) / span) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const d = `M ${coords.join(" L ")}`;
  return (
    <svg className="auditSpark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TONE_COLORS: Record<"teal" | "blue" | "amber" | "red", string> = {
  teal: "#0f9b84",
  blue: "#3b72dc",
  amber: "#e8aa42",
  red: "#e9655d",
};

export function AuditMetric({
  label,
  value,
  unit,
  detail,
  icon,
  tone,
  delta,
  deltaPositive,
  sparkline,
  onClick,
  active,
}: {
  label: string;
  value: number | string;
  unit?: string;
  detail: string;
  icon: ReactNode;
  tone: "teal" | "blue" | "amber" | "red";
  delta?: string;
  deltaPositive?: boolean;
  sparkline?: number[];
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <article
      className={`auditMetric auditMetric-${tone}${onClick ? " is-clickable" : ""}${active ? " is-active" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="auditMetricHead">
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <div className="auditMetricBody">
        <strong>
          {value}
          {unit && <small>{unit}</small>}
        </strong>
        {sparkline && sparkline.length >= 2 && <MiniSparkline points={sparkline} color={TONE_COLORS[tone]} />}
      </div>
      <div className="auditMetricFoot">
        <p>{detail}</p>
        {delta && (
          <span className={`auditMetricDelta ${deltaPositive === true ? "pos" : deltaPositive === false ? "neg" : ""}`}>
            {delta}
          </span>
        )}
      </div>
    </article>
  );
}

export function AuditSection({
  title,
  eyebrow,
  children,
  className = "",
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`auditSection ${className}`}>
      <header>
        <small>{eyebrow}</small>
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  );
}
