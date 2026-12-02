import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { api } from '../api'
import { ENQUIRY_STATUSES, ENQUIRY_STATUS_COLORS } from '../constants'
import { PROJECT_TYPES, BUDGETS, TIMELINES, labelOf } from '../enquiryOptions'
import { formatDate } from '../format'

const controlClass = 'border-2 border-ink bg-white px-3 py-2.5 outline-none focus:shadow-[4px_4px_0_0_var(--color-ink)]'

export default function Enquiries({ user, setUser }) {
  const [query, setQuery] = useState({ q: '', status: '', projectType: '', sort: 'newest', page: 1 })
  const [search, setSearch] = useState('')
  const [list, setList] = useState(null) // { items, total, page, pages }
  const [stats, setStats] = useState(null) // { total, byStatus }
  const [error, setError] = useState('')

  // Load the list whenever the filters change (and drop answers that arrive out of order)
  useEffect(() => {
    let ignore = false
    api(`/enquiries?${new URLSearchParams({ ...query, limit: 15 })}`)
      .then((data) => !ignore && (setList(data), setError('')))
      .catch((err) => !ignore && setError(err.message))
    return () => { ignore = true }
  }, [query])

  // Counts for the status tabs
  useEffect(() => {
    api('/enquiries/stats').then(setStats).catch(() => {})
  }, [])

  // Search 300 ms after the user stops typing
  useEffect(() => {
    const timer = setTimeout(() => setQuery((q) => (q.q === search ? q : { ...q, q: search, page: 1 })), 300)
    return () => clearTimeout(timer)
  }, [search])

  const setFilter = (field, value) => setQuery({ ...query, [field]: value, page: 1 })
  const tabs = [{ value: '', label: 'All', count: stats?.total }, ...ENQUIRY_STATUSES.map((s) => ({ value: s, label: s, count: stats?.byStatus[s] }))]

  return (
    <div className="min-h-screen">
      <Navbar user={user} setUser={setUser} />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-5xl uppercase leading-none sm:text-7xl">Enquiries</h1>
        <p className="mt-2">Project requests sent by clients through the website.</p>

        {/* Status tabs */}
        <div role="tablist" aria-label="Filter by status" className="mt-8 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.label}
              role="tab"
              aria-selected={query.status === t.value}
              onClick={() => setFilter('status', t.value)}
              className={`border-2 border-ink px-3 py-1.5 text-xs font-bold uppercase tracking-widest transition ${
                query.status === t.value ? 'bg-ink text-cream' : 'bg-white hover:bg-cream'
              }`}
            >
              {t.label} <span className="opacity-60">{t.count ?? ''}</span>
            </button>
          ))}
        </div>

        {/* Search, project type, sort */}
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input
            type="search"
            aria-label="Search enquiries"
            placeholder="Search by reference, name, company or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={controlClass}
          />
          <select aria-label="Filter by project type" value={query.projectType} onChange={(e) => setFilter('projectType', e.target.value)} className={controlClass}>
            <option value="">All project types</option>
            {PROJECT_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select aria-label="Sort" value={query.sort} onChange={(e) => setFilter('sort', e.target.value)} className={controlClass}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {error && <p role="alert" className="mt-4 border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>}

        {list && list.items.length > 0 && (
          <div className="mt-6 overflow-x-auto border-2 border-ink bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-ink text-xs uppercase tracking-widest text-cream">
                <tr>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Start</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-ink/10">
                {list.items.map((e) => (
                  <tr key={e.reference} className="hover:bg-cream/60">
                    <td className="px-4 py-3 font-bold">
                      <Link to={`/admin/enquiries/${e.reference}`} className="underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
                        {e.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/admin/enquiries/${e.reference}`} className="block hover:text-accent">
                        <span className="font-bold">{e.company}</span>
                        <span className="block text-xs">{e.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">{labelOf(PROJECT_TYPES, e.projectType)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{labelOf(BUDGETS, e.budget)}</td>
                    <td className="px-4 py-3">{labelOf(TIMELINES, e.timeline)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block border-2 border-ink px-2 py-0.5 text-xs font-bold uppercase whitespace-nowrap ${ENQUIRY_STATUS_COLORS[e.status]}`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(e.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {list && list.items.length === 0 && (
          <div className="mt-6 border-2 border-dashed border-ink p-12 text-center">
            <p className="font-display text-3xl uppercase">{query.q || query.status || query.projectType ? 'No matches' : 'No enquiries yet'}</p>
            <p className="mt-2">
              {query.q || query.status || query.projectType
                ? 'Try a different search or filter.'
                : 'When clients fill in the "Start a project" form, their requests appear here.'}
            </p>
          </div>
        )}

        {list && list.pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              disabled={query.page <= 1}
              onClick={() => setQuery({ ...query, page: query.page - 1 })}
              className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream disabled:opacity-30"
            >
              ← Prev
            </button>
            <span className="text-sm font-bold">Page {list.page} of {list.pages}</span>
            <button
              disabled={query.page >= list.pages}
              onClick={() => setQuery({ ...query, page: query.page + 1 })}
              className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream disabled:opacity-30"
            >
              Next →
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
