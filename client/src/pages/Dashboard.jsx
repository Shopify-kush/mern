import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { api } from '../api'
import { STATUSES } from '../constants'

// Admin home. Phase 4 adds the client-enquiry charts here.
export default function Dashboard({ user, setUser }) {
  const firstName = user.name.trim().split(' ')[0]
  const [counts, setCounts] = useState(null) // { total, New: n, Qualified: n, ... }
  const [error, setError] = useState('')

  // Real numbers from the database, counted in one request
  useEffect(() => {
    api('/prospects/stats')
      .then(({ total, byStatus }) => setCounts({ total, ...byStatus }))
      .catch((err) => setError(err.message))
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

        {/* Client enquiries arrive in Phase 2 */}
        <section className="mt-10 border-2 border-dashed border-ink p-6">
          <h2 className="font-display text-3xl uppercase">Client enquiries</h2>
          <p className="mt-1">Coming next: project requests submitted by clients on the website will appear here.</p>
        </section>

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
