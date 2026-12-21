import { BarChart3, Table2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { formatMonth } from '../../../shared/utils/date';
import { formatRupees, formatRupeesShort } from '../../../shared/utils/money';

// Categorical slots 1 and 2 of the validated chart palette (blue, aqua).
// Aqua is below 3:1 against white, so the chart also has a legend, a tooltip
// and a table view: the colour is never the only way to read it.
const SERIES = [
  { key: 'due', label: 'Due', color: '#257de0' },
  { key: 'collected', label: 'Collected', color: '#00b894' },
];

const HEIGHT = 220;
const PAD = { top: 12, right: 8, bottom: 28, left: 52 };
const BAR_GAP = 2; // surface gap between the two bars of a month
const RADIUS = 4;

/** A round number just above `max`, so the top gridline has a clean label. */
function niceMax(max) {
  if (max <= 0) return 100_00; // ₹100, so an empty chart still has an axis
  const step = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= max) return m * step;
  return 10 * step;
}

/** Bar with only its top corners rounded, standing on the baseline. */
function barPath(x, y, w, h) {
  const r = Math.min(RADIUS, w / 2, h);
  if (h <= 0) return '';
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

/**
 * The chart's own width, so it redraws crisply at any screen size (no stretched text).
 * A callback ref, not useRef + effect: the chart box is removed by "Show as table"
 * and a new one appears with "Show chart", and each new box must be measured.
 */
function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((el) => {
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/**
 * "Due vs collected" for the last six months: bills due in each month (by
 * due date) next to the payments received that month.
 */
export function CollectionChart({ history, currentMonth }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const [asTable, setAsTable] = useState(false);

  const hasData = history.some((m) => m.due > 0 || m.collected > 0);
  const top = niceMax(Math.max(...history.map((m) => Math.max(m.due, m.collected))));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const groupW = plotW / history.length;
  const barW = Math.max(6, Math.min(26, groupW * 0.3));
  const y = (v) => PAD.top + plotH - (v / top) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const activeMonth = active === null ? null : history[active];

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-navy-900">Due vs collected</h2>
          <p className="text-sm text-slate-500">Last 6 months, by the month the money is due and paid</p>
        </div>
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          {asTable ? <BarChart3 size={15} aria-hidden="true" /> : <Table2 size={15} aria-hidden="true" />}
          {asTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {/* Legend: two series, so identity is never colour alone. */}
      <ul className="mt-3 flex gap-4 text-sm text-slate-600">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>

      {asTable ? (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th scope="col" className="py-2 font-semibold">Month</th>
              <th scope="col" className="py-2 text-right font-semibold">Due</th>
              <th scope="col" className="py-2 text-right font-semibold">Collected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {history.map((m) => (
              <tr key={m.month}>
                <th scope="row" className="py-2 text-left font-semibold text-slate-700">{formatMonth(m.month)}</th>
                <td className="py-2 text-right text-slate-900">{formatRupees(m.due)}</td>
                <td className="py-2 text-right text-slate-900">{formatRupees(m.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div ref={ref} className="relative mt-2">
          {!hasData && (
            <p className="absolute inset-x-0 top-16 z-10 text-center text-sm text-slate-500">
              Bills and payments will show here.
            </p>
          )}
          {width > 0 && (
            <svg width={width} height={HEIGHT} role="img" aria-label="Rent due and collected per month for the last six months">
              {/* Recessive grid and y-axis labels */}
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
                  <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[11px]">
                    {formatRupeesShort(t)}
                  </text>
                </g>
              ))}

              {history.map((m, i) => {
                const cx = PAD.left + groupW * i + groupW / 2;
                const isCurrent = m.month === currentMonth;
                return (
                  <g
                    key={m.month}
                    tabIndex={0}
                    role="button"
                    aria-label={`${formatMonth(m.month)}: due ${formatRupees(m.due)}, collected ${formatRupees(m.collected)}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="outline-none"
                  >
                    {/* Hit target: the whole column, bigger than the bars. */}
                    <rect
                      x={PAD.left + groupW * i}
                      y={PAD.top}
                      width={groupW}
                      height={plotH}
                      className={active === i ? 'fill-slate-100' : 'fill-transparent'}
                    />
                    {SERIES.map((s, j) => {
                      const x = cx - barW - BAR_GAP / 2 + j * (barW + BAR_GAP);
                      const value = m[s.key];
                      return <path key={s.key} d={barPath(x, y(value), barW, y(0) - y(value))} fill={s.color} />;
                    })}
                    <text
                      x={cx}
                      y={HEIGHT - 8}
                      textAnchor="middle"
                      className={`text-[11px] ${isCurrent ? 'fill-navy-900 font-bold' : 'fill-slate-500'}`}
                    >
                      {formatMonth(m.month).slice(0, 3)}
                    </text>
                  </g>
                );
              })}
              <line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke="#94a3b8" strokeWidth={1} />
            </svg>
          )}

          {activeMonth && (
            <div
              role="status"
              className="pointer-events-none absolute top-0 z-20 w-44 rounded-lg bg-navy-950 px-3 py-2 text-xs text-white shadow-lg"
              style={{
                left: Math.min(
                  Math.max(0, PAD.left + groupW * active + groupW / 2 - 88),
                  Math.max(0, width - 176),
                ),
              }}
            >
              <p className="mb-1 font-bold">{formatMonth(activeMonth.month)}</p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="font-semibold">{formatRupees(activeMonth[s.key])}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
