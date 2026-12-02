import { useEffect, useState } from 'react'
import { api } from '../api'
import { ChartCard, StatTile, BarList, ColumnChart } from './charts'
import { PROJECT_TYPES, COMPANY_TYPES, BUDGETS, labelOf } from '../enquiryOptions'
import { formatRupees, formatRupeesCompact, formatBucket } from '../format'

const RANGES = [
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
]

// Dashboard analytics: one range filter above everything, so every number and chart agrees
export default function Analytics() {
  const [range, setRange] = useState('12m')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    api(`/enquiries/analytics?range=${range}`)
      .then((d) => !ignore && (setData(d), setError('')))
      .catch((err) => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false))
    return () => { ignore = true }
  }, [range])

  const t = data?.totals
  const per = data?.unit === 'week' ? 'week' : 'month'
  const bucketLabel = (b) => formatBucket(b.start, data.unit)
  const rows = (list, options) => list.map((r) => ({ label: options ? labelOf(options, r.value) : r.value, value: r.count }))

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-3xl uppercase sm:text-4xl">Analytics</h2>
        {/* Range filter: one row, above everything it controls */}
        <div role="radiogroup" aria-label="Time range" className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button
              key={r.value}
              role="radio"
              aria-checked={range === r.value}
              onClick={() => { setLoading(r.value !== range); setRange(r.value) }}
              className={`border-2 border-ink px-3 py-1.5 text-xs font-bold uppercase tracking-widest ${range === r.value ? 'bg-ink text-cream' : 'bg-white hover:bg-cream'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>}

      {/* While a new range loads, keep the old numbers dimmed instead of flashing empty boxes */}
      {data && (
        <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Enquiries" value={t.enquiries.toLocaleString('en-IN')} note={`received in this period`} />
            <StatTile
              label="Win rate"
              value={t.winRate == null ? '—' : `${Math.round(t.winRate * 100)}%`}
              note={t.winRate == null ? 'no enquiries won or lost yet' : 'of decided enquiries (won or lost)'}
            />
            <StatTile label="Revenue" value={formatRupeesCompact(t.revenue)} note={`${t.deals} deal${t.deals === 1 ? '' : 's'} won`} />
            <StatTile
              label={t.profit < 0 ? 'Loss' : 'Profit'}
              value={formatRupeesCompact(t.profit)}
              note={`revenue ${formatRupeesCompact(t.revenue)} − costs ${formatRupeesCompact(t.cost)}`}
              highlight
            />
          </div>

          {/* Honest warnings when the money numbers are incomplete */}
          {(t.wonWithoutCost > 0 || t.wonWithoutValue > 0) && (
            <p className="mt-3 border-2 border-ink bg-amber-100 px-4 py-2 text-sm">
              <strong>Incomplete data:</strong>{' '}
              {t.wonWithoutValue > 0 && `${t.wonWithoutValue} won deal${t.wonWithoutValue === 1 ? ' has' : 's have'} no deal value, so revenue is understated. `}
              {t.wonWithoutCost > 0 && `${t.wonWithoutCost} won deal${t.wonWithoutCost === 1 ? ' has' : 's have'} no cost recorded, so profit is overstated. `}
              Add them on each enquiry's page.
            </p>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <ChartCard
              title={`Enquiries per ${per}`}
              subtitle="New project requests from the website"
              table={{ columns: [per === 'week' ? 'Week of' : 'Month', 'Enquiries'], rows: data.overTime.map((b) => [bucketLabel(b), b.enquiries]) }}
            >
              <ColumnChart
                data={data.overTime.map((b) => ({ label: bucketLabel(b), enquiries: b.enquiries }))}
                series={[{ key: 'enquiries', name: 'Enquiries', colorClass: 'bg-accent' }]}
              />
            </ChartCard>

            <ChartCard
              title={`Revenue & profit per ${per}`}
              subtitle="Won deals, counted when they were won"
              table={{
                columns: [per === 'week' ? 'Week of' : 'Month', 'Deals', 'Revenue', 'Costs', 'Profit'],
                rows: data.money.map((b) => [bucketLabel(b), b.deals, formatRupees(b.revenue), formatRupees(b.cost), formatRupees(b.profit)]),
              }}
            >
              <ColumnChart
                data={data.money.map((b) => ({ label: bucketLabel(b), revenue: b.revenue, profit: b.profit }))}
                series={[
                  { key: 'revenue', name: 'Revenue', colorClass: 'bg-chart-blue' },
                  { key: 'profit', name: 'Profit', colorClass: 'bg-accent' },
                ]}
                format={formatRupeesCompact}
              />
            </ChartCard>

            <ChartCard
              title="Pipeline"
              subtitle="Where this period's enquiries are now"
              table={{ columns: ['Status', 'Enquiries'], rows: data.byStatus.map((r) => [r.value, r.count]) }}
            >
              <BarList rows={rows(data.byStatus)} />
            </ChartCard>

            <ChartCard
              title="Budgets"
              subtitle="What clients plan to spend"
              table={{ columns: ['Budget', 'Enquiries'], rows: data.byBudget.map((r) => [labelOf(BUDGETS, r.value), r.count]) }}
            >
              <BarList rows={rows(data.byBudget, BUDGETS)} />
            </ChartCard>

            <ChartCard
              title="What clients need"
              subtitle="Project types, most requested first"
              table={{ columns: ['Project type', 'Enquiries'], rows: data.byProjectType.map((r) => [labelOf(PROJECT_TYPES, r.value), r.count]) }}
            >
              <BarList rows={rows(data.byProjectType, PROJECT_TYPES)} />
            </ChartCard>

            <ChartCard
              title="Who is asking"
              subtitle="Types of business, most first"
              table={{ columns: ['Business type', 'Enquiries'], rows: data.byCompanyType.map((r) => [labelOf(COMPANY_TYPES, r.value), r.count]) }}
            >
              <BarList rows={rows(data.byCompanyType, COMPANY_TYPES)} />
            </ChartCard>
          </div>
        </div>
      )}
      {!data && !error && <p className="mt-4">Loading analytics...</p>}
    </section>
  )
}
