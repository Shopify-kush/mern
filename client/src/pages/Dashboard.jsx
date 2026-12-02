import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Analytics from '../components/Analytics'
import { api } from '../api'
import { STATUSES, ENQUIRY_STATUS_COLORS } from '../constants'
import { PROJECT_TYPES, BUDGETS, labelOf } from '../enquiryOptions'
import { formatDate } from '../format'

// Admin home: what needs attention, analytics charts, and the prospects pipeline
export default function Dashboard({ user, setUser }) {
  const firstName = user.name.trim().split(' ')[0]
  const [counts, setCounts] = useState(null) // { total, New: n, Qualified: n, ... }
  const [error, setError] = useState('')
  const [enquiryStats, setEnquiryStats] = useState(null) // { total, newThisWeek, byStatus }
  const [recent, setRecent] = useState(null) // latest 5 enquiries

  // Real numbers from the database, counted in one request
  useEffect(() => {
    api('/prospects/stats')
      .then(({ total, byStatus }) => setCounts({ total, ...byStatus }))
      .catch((err) => setError(err.message))
    api('/enquiries/stats').then(setEnquiryStats).catch((err) => setError(err.message))
    api('/enquiries?limit=5').then((d) => setRecent(d.items)).catch((err) => setError(err.message))
  }, [])

  return (
    <div className="min-h-screen">
      <Navbar user={user} setUser={setUser} />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">
          {user.role === 'admin' ? 'Admin' : 'Team'} dashboard
        </p>
        <h1 className="mt-2 font-display text-5xl uppercase leading-none sm:text-7xl">Welcome back, {firstName}</h1>

        {error && <p role="alert" className="mt-6 border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>}

        {/* Client enquiries */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl uppercase sm:text-4xl">Client enquiries</h2>
            <Link to="/admin/enquiries" className="text-sm font-bold uppercase tracking-widest underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              All enquiries →
            </Link>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Need a reply', enquiryStats?.byStatus.New, 'bg-accent'],
              ['This week', enquiryStats?.newThisWeek, 'bg-white'],
              ['Won', enquiryStats?.byStatus.Won, 'bg-white'],
              ['All time', enquiryStats?.total, 'bg-white'],
            ].map(([label, value, bg]) => (
              <div key={label} className={`border-2 border-ink p-4 ${bg}`}>
                <dd className="font-display text-4xl">{value ?? '—'}</dd>
                <dt className="text-[11px] font-bold uppercase tracking-widest">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="mt-4 border-2 border-ink bg-white">
            <h3 className="border-b-2 border-ink px-5 py-3 text-xs font-bold uppercase tracking-widest">Latest requests</h3>
            {recent?.length === 0 && <p className="px-5 py-6">No enquiries yet. They appear here when clients use the "Start a project" form.</p>}
            <ul className="divide-y-2 divide-ink/10">
              {recent?.map((e) => (
                <li key={e.reference}>
                  <Link to={`/admin/enquiries/${e.reference}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-cream/60">
                    <span className="font-bold text-accent">{e.reference}</span>
                    <span className="font-bold">{e.company}</span>
                    <span className="text-sm">{labelOf(PROJECT_TYPES, e.projectType)} · {labelOf(BUDGETS, e.budget)}</span>
                    <span className="ml-auto flex items-center gap-3 text-sm">
                      {formatDate(e.createdAt)}
                      <span className={`border-2 border-ink px-2 py-0.5 text-xs font-bold uppercase ${ENQUIRY_STATUS_COLORS[e.status]}`}>{e.status}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Analytics />

        {/* Prospects overview */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl uppercase sm:text-4xl">Prospects pipeline</h2>
            <Link to="/admin/prospects" className="text-sm font-bold uppercase tracking-widest underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              Manage prospects →
            </Link>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {['total', ...STATUSES].map((key) => (
              <div key={key} className={`border-2 border-ink p-4 ${key === 'total' ? 'bg-accent' : 'bg-white'}`}>
                <dd className="font-display text-4xl">{counts ? counts[key] : '—'}</dd>
                <dt className="text-[11px] font-bold uppercase tracking-widest">{key === 'total' ? 'All prospects' : key}</dt>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  )
}
