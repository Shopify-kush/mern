import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import ProspectForm from '../components/ProspectForm'
import { STATUSES } from '../constants'
import { api } from '../api'

const STATUS_COLORS = {
  New: 'bg-white',
  Analysing: 'bg-sky-200',
  Qualified: 'bg-amber-200',
  Contacted: 'bg-violet-200',
  Converted: 'bg-emerald-300',
  Rejected: 'bg-slate-300',
}

const controlClass = 'border-2 border-ink bg-white px-3 py-2.5 outline-none focus:shadow-[4px_4px_0_0_var(--color-ink)]'

export default function Prospects({ user, setUser }) {
  // What the list shows: changing any of these reloads it from the server
  const [query, setQuery] = useState({ q: '', status: '', sort: 'newest', page: 1 })
  const [search, setSearch] = useState('') // the text box; copied into query.q after the user stops typing
  const [reloadKey, setReloadKey] = useState(0) // bump to reload after create / update / delete
  const [list, setList] = useState(null) // { items, total, page, pages }
  const [error, setError] = useState('')
  const [form, setForm] = useState(null) // null = closed, 'add' = adding, or the prospect being edited

  const reload = () => setReloadKey((k) => k + 1)

  // READ: load the list whenever the query changes
  useEffect(() => {
    let ignore = false // if the query changes again before this request returns, drop the old answer
    const params = new URLSearchParams({ ...query, limit: 10 })
    api(`/prospects?${params}`)
      .then((data) => !ignore && (setList(data), setError('')))
      .catch((err) => !ignore && setError(err.message))
    return () => { ignore = true }
  }, [query, reloadKey])

  // Search 300 ms after the user stops typing, instead of on every key press
  useEffect(() => {
    const timer = setTimeout(() => setQuery((q) => (q.q === search ? q : { ...q, q: search, page: 1 })), 300)
    return () => clearTimeout(timer)
  }, [search])

  const setFilter = (field) => (e) => setQuery({ ...query, [field]: e.target.value, page: 1 })

  // CREATE
  async function addProspect(values) {
    await api('/prospects', { method: 'POST', body: values })
    setForm(null)
    setQuery({ ...query, page: 1 }) // new prospects appear first on page 1 (newest sort)
    reload()
  }

  // UPDATE (full edit from the form)
  async function saveEdit(values) {
    await api(`/prospects/${form._id}`, { method: 'PATCH', body: values })
    setForm(null)
    reload()
  }

  // UPDATE (just the status, from the dropdown in the table)
  async function changeStatus(prospect, status) {
    try {
      await api(`/prospects/${prospect._id}`, { method: 'PATCH', body: { status } })
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  // DELETE
  async function remove(prospect) {
    if (!window.confirm(`Delete "${prospect.name}"? This can't be undone.`)) return
    try {
      await api(`/prospects/${prospect._id}`, { method: 'DELETE' })
      // If that was the last item on this page, go back one page
      if (list.items.length === 1 && query.page > 1) setQuery({ ...query, page: query.page - 1 })
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  const filtering = query.q || query.status

  return (
    <div className="min-h-screen">
      <Navbar user={user} setUser={setUser} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-5xl uppercase leading-none sm:text-7xl">Prospects</h1>
            <p className="mt-2">
              {list ? `${list.total} ${filtering ? 'matching' : 'saved'} business${list.total === 1 ? '' : 'es'}` : 'Loading...'}
            </p>
          </div>
          {!form && (
            <button
              onClick={() => setForm('add')}
              className="self-start border-2 border-ink bg-accent px-6 py-3 font-display text-xl uppercase tracking-wider shadow-[4px_4px_0_0_var(--color-ink)] transition hover:-translate-y-0.5 sm:self-auto"
            >
              + Add prospect
            </button>
          )}
        </div>

        {/* Add / edit form */}
        {form && (
          <section className="mt-8">
            <h2 className="mb-3 font-display text-2xl uppercase">
              {form === 'add' ? 'New prospect' : `Edit: ${form.name}`}
            </h2>
            <ProspectForm
              key={form === 'add' ? 'add' : form._id}
              initial={form === 'add' ? undefined : form}
              submitLabel={form === 'add' ? 'Save prospect' : 'Save changes'}
              onSubmit={form === 'add' ? addProspect : saveEdit}
              onCancel={() => setForm(null)}
            />
          </section>
        )}

        {/* Search, filter, sort */}
        <div className="mt-8 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input
            type="search"
            aria-label="Search by name or website"
            placeholder="Search by name or website..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={controlClass}
          />
          <select aria-label="Filter by status" value={query.status} onChange={setFilter('status')} className={controlClass}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select aria-label="Sort" value={query.sort} onChange={setFilter('sort')} className={controlClass}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        {error && (
          <p role="alert" className="mt-4 border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>
        )}

        {/* Table */}
        {list && list.items.length > 0 && (
          <div className="mt-6 overflow-x-auto border-2 border-ink bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-ink text-xs uppercase tracking-widest text-cream">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Added</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-ink/10">
                {list.items.map((p) => (
                  <tr key={p._id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-bold">{p.name}</p>
                      <a href={p.website} target="_blank" rel="noopener noreferrer" className="text-xs underline decoration-accent decoration-2 underline-offset-2 hover:text-accent">
                        {p.domain}
                      </a>
                    </td>
                    <td className="px-4 py-3">{p.country || '—'}</td>
                    <td className="px-4 py-3">{p.industry || '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${p.name}`}
                        value={p.status}
                        onChange={(e) => changeStatus(p, e.target.value)}
                        className={`border-2 border-ink px-2 py-1 text-xs font-bold uppercase ${STATUS_COLORS[p.status]}`}
                      >
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setForm(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                          className="border-2 border-ink px-3 py-1 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(p)}
                          className="border-2 border-ink bg-red-200 px-3 py-1 text-xs font-bold uppercase tracking-widest hover:bg-red-400"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty states */}
        {list && list.items.length === 0 && (
          <div className="mt-6 border-2 border-dashed border-ink p-12 text-center">
            <p className="font-display text-3xl uppercase">{filtering ? 'No matches' : 'No prospects yet'}</p>
            <p className="mt-2">
              {filtering ? 'Try a different search or status.' : 'Click "+ Add prospect" to save your first business.'}
            </p>
          </div>
        )}

        {/* Pagination */}
        {list && list.pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              disabled={query.page <= 1}
              onClick={() => setQuery({ ...query, page: query.page - 1 })}
              className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
            >
              ← Prev
            </button>
            <span className="text-sm font-bold">Page {list.page} of {list.pages}</span>
            <button
              disabled={query.page >= list.pages}
              onClick={() => setQuery({ ...query, page: query.page + 1 })}
              className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
            >
              Next →
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
