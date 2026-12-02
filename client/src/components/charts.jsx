import { useState } from 'react'

// Small, dependency-free charts built from HTML + Tailwind.
// Rules followed: thin marks (bars ≤ 24px), 4px rounded data end and square at the baseline,
// hairline solid gridlines, a legend only when there are 2+ series, text never in the series colour,
// a tooltip on hover AND keyboard focus, and a "Show as table" view for every chart.

// Rounded axis ticks: 0, 2, 4, 6... or 0, 50K, 1L... Always includes 0.
function niceScale(min, max, count = 4) {
  if (min === max) max = min + 1
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * mag >= raw) * mag)
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const ticks = []
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t))
  return { min: lo, max: hi, ticks }
}

// Card around every chart: title, optional subtitle, the chart, and a table twin
export function ChartCard({ title, subtitle, table, children }) {
  return (
    <section className="flex flex-col border-2 border-ink bg-white p-5">
      <h3 className="font-display text-2xl uppercase leading-tight">{title}</h3>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      <div className="mt-4 flex-1">{children}</div>
      {table && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-widest text-muted hover:text-ink">Show as table</summary>
          <table className="mt-2 w-full text-left">
            <thead>
              <tr className="border-b border-grid">
                {table.columns.map((c, i) => <th key={c} className={`py-1 font-semibold ${i ? 'text-right' : ''}`}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, r) => (
                <tr key={r} className="border-b border-grid">
                  {row.map((cell, i) => <td key={i} className={`py-1 ${i ? 'text-right tabular-nums' : ''}`}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  )
}

// One headline number
export function StatTile({ label, value, note, highlight }) {
  return (
    <div className={`border-2 border-ink p-4 ${highlight ? 'bg-accent' : 'bg-white'}`}>
      <p className="text-[11px] font-bold uppercase tracking-widest">{label}</p>
      <p className="mt-1 text-3xl font-bold sm:text-4xl">{value}</p>
      {note && <p className="mt-1 text-xs">{note}</p>}
    </div>
  )
}

// Ranked horizontal bars, one hue, the value printed at each bar's tip.
// rows: [{ label, value }]
export function BarList({ rows, format = String }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="text-sm text-muted">No data in this period.</p>
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_1fr]">
          <span className="font-semibold">{r.label}</span>
          <span className="flex items-center gap-2" aria-label={`${r.label}: ${format(r.value)}`}>
            {/* Width leaves 3.5rem for the value label so the longest bar's label still fits */}
            <span
              className="h-4 shrink-0 rounded-r-[4px] bg-accent"
              style={{ width: `calc((100% - 3.5rem) * ${r.value / max})` }}
            />
            <span className="tabular-nums">{format(r.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

// Vertical columns over time, 1 or more series on one axis (negative values go below the zero line).
// data: [{ label, [seriesKey]: number }], series: [{ key, name, colorClass }]
export function ColumnChart({ data, series, format = String }) {
  const [active, setActive] = useState(null)
  const values = data.flatMap((d) => series.map((s) => d[s.key]))
  const { min, max, ticks } = niceScale(Math.min(0, ...values), Math.max(0, ...values))
  const pos = (v) => ((v - min) / (max - min)) * 100 // % from the bottom of the plot
  const zero = pos(0)
  const labelEvery = Math.ceil(data.length / 6) // at most ~6 x-axis labels, so they never collide

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted" aria-label="Legend">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-[2px] ${s.colorClass}`} /> {s.name}
            </li>
          ))}
        </ul>
      )}

      <div className="flex">
        {/* Y-axis tick labels */}
        <div className="relative h-48 w-12 shrink-0" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-2 translate-y-1/2 text-[11px] tabular-nums text-muted" style={{ bottom: `${pos(t)}%` }}>
              {format(t)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-48">
            {/* Hairline gridlines; the zero line is the slightly darker baseline */}
            {ticks.map((t) => (
              <div key={t} className={`absolute inset-x-0 h-px ${t === 0 ? 'bg-axis' : 'bg-grid'}`} style={{ bottom: `${pos(t)}%` }} />
            ))}

            <div className="absolute inset-0 flex">
              {data.map((d, i) => {
                const description = `${d.label}: ${series.map((s) => `${s.name} ${format(d[s.key])}`).join(', ')}`
                return (
                  // The whole column slot is the hover/focus target, so the pointer never has to land on a thin bar
                  <div
                    key={i}
                    tabIndex={0}
                    aria-label={description}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className={`relative flex flex-1 justify-center gap-[2px] px-0.5 outline-none ${active === i ? 'bg-ink/5' : ''}`}
                  >
                    {series.map((s) => {
                      const v = d[s.key]
                      const top = Math.max(pos(v), zero)
                      const bottom = Math.min(pos(v), zero)
                      return (
                        <div key={s.key} className="relative h-full w-full max-w-6">
                          {v !== 0 && (
                            <div
                              className={`absolute inset-x-0 ${s.colorClass} ${v > 0 ? 'rounded-t-[4px]' : 'rounded-b-[4px]'}`}
                              style={{ bottom: `${bottom}%`, height: `${top - bottom}%` }}
                            />
                          )}
                        </div>
                      )
                    })}

                    {active === i && (
                      <div
                        role="tooltip"
                        className={`pointer-events-none absolute bottom-full z-10 mb-2 w-max min-w-32 border-2 border-ink bg-white px-3 py-2 text-xs shadow-[3px_3px_0_0_var(--color-ink)] ${
                          i < data.length / 3 ? 'left-0' : i > (data.length * 2) / 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        <p className="mb-1 text-muted">{d.label}</p>
                        {series.map((s) => (
                          <p key={s.key} className="flex items-center gap-2">
                            <span className={`h-0.5 w-3 ${s.colorClass}`} />
                            <strong className="tabular-nums">{format(d[s.key])}</strong>
                            {series.length > 1 && <span className="text-muted">{s.name}</span>}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* X-axis labels */}
          <div className="mt-1 flex" aria-hidden="true">
            {data.map((d, i) => (
              <span key={i} className="flex-1 text-center text-[11px] whitespace-nowrap text-muted">
                {i % labelEvery === 0 ? d.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
