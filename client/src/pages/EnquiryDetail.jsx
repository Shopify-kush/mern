import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { api } from '../api'
import { ENQUIRY_STATUSES, ENQUIRY_STATUS_COLORS } from '../constants'
import { COMPANY_TYPES, PROJECT_TYPES, FEATURES, BUDGETS, TIMELINES, SOURCES, labelOf } from '../enquiryOptions'
import { formatDate, formatDateTime, formatRupees } from '../format'

const box = 'border-2 border-ink bg-white p-5 sm:p-6'
const heading = 'text-xs font-bold uppercase tracking-widest text-accent'
const linkClass = 'break-all underline decoration-accent decoration-2 underline-offset-4 hover:text-accent'

// One "label: value" row
function Row({ label, children }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest opacity-60">{label}</dt>
      <dd className="mt-0.5 font-semibold">{children || '—'}</dd>
    </div>
  )
}

// Client-supplied website, opened in a new tab. rel="noopener noreferrer" stops the other site from controlling this tab.
const ExternalLink = ({ href }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{href.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>
)

export default function EnquiryDetail({ user, setUser }) {
  const { reference } = useParams()
  const navigate = useNavigate()
  const [enquiry, setEnquiry] = useState(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [deal, setDeal] = useState('')
  const [cost, setCost] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api(`/enquiries/${reference}`)
      .then((e) => { setEnquiry(e); setDeal(e.dealValue ?? ''); setCost(e.cost ?? '') })
      .catch((err) => setError(err.message))
  }, [reference])

  // Every change goes to the server first; the page shows what the server saved
  async function save(request) {
    setBusy(true)
    setError('')
    try {
      setEnquiry(await request())
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = (status) => save(() => api(`/enquiries/${reference}`, { method: 'PATCH', body: { status } }))
  const toRupees = (v) => (v === '' ? null : Number(v)) // empty box clears the value
  const saveDeal = (e) => {
    e.preventDefault()
    save(() => api(`/enquiries/${reference}`, { method: 'PATCH', body: { dealValue: toRupees(deal), cost: toRupees(cost) } }))
  }
  async function addNote(e) {
    e.preventDefault()
    if (await save(() => api(`/enquiries/${reference}/notes`, { method: 'POST', body: { text: note } }))) setNote('')
  }
  async function remove() {
    if (!window.confirm(`Permanently delete ${reference} from ${enquiry.company}? This can't be undone.`)) return
    setBusy(true)
    try {
      await api(`/enquiries/${reference}`, { method: 'DELETE' })
      navigate('/admin/enquiries')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar user={user} setUser={setUser} />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link to="/admin/enquiries" className="text-xs font-bold uppercase tracking-widest hover:text-accent">← All enquiries</Link>

        {error && <p role="alert" className="mt-4 border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>}
        {!enquiry && !error && <p className="mt-6">Loading...</p>}

        {enquiry && (
          <>
            {/* Header */}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display text-2xl text-accent">{enquiry.reference}</p>
                <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">{enquiry.company}</h1>
                <p className="mt-2">
                  {labelOf(PROJECT_TYPES, enquiry.projectType)} · received {formatDateTime(enquiry.createdAt)}
                </p>
              </div>
              <span className={`border-2 border-ink px-3 py-1 text-sm font-bold uppercase ${ENQUIRY_STATUS_COLORS[enquiry.status]}`}>
                {enquiry.status}
              </span>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
              {/* Main column: what the client asked for */}
              <div className="space-y-6">
                <section className={box}>
                  <h2 className={heading}>Project description</h2>
                  <p className="mt-3 whitespace-pre-wrap text-lg">{enquiry.description}</p>
                </section>

                <section className={box}>
                  <h2 className={heading}>What they need</h2>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Row label="Project type">{labelOf(PROJECT_TYPES, enquiry.projectType)}</Row>
                    <Row label="Current website">{enquiry.currentWebsite && <ExternalLink href={enquiry.currentWebsite} />}</Row>
                    <Row label="Budget">{labelOf(BUDGETS, enquiry.budget)}</Row>
                    <Row label="Wants to start">{labelOf(TIMELINES, enquiry.timeline)}</Row>
                    <Row label="Websites they like">
                      {enquiry.referenceSites.length > 0 && (
                        <ul className="space-y-1">{enquiry.referenceSites.map((s) => <li key={s}><ExternalLink href={s} /></li>)}</ul>
                      )}
                    </Row>
                    <Row label="Features">
                      {enquiry.features.length > 0 && (
                        <span className="flex flex-wrap gap-1.5">
                          {enquiry.features.map((f) => (
                            <span key={f} className="border-2 border-ink bg-cream px-2 py-0.5 text-xs font-bold">{labelOf(FEATURES, f)}</span>
                          ))}
                        </span>
                      )}
                    </Row>
                  </dl>
                </section>

                {/* Internal notes */}
                <section className={box}>
                  <h2 className={heading}>Team notes ({enquiry.notes.length})</h2>
                  <p className="mt-1 text-sm opacity-70">Only your team sees these. The client never does.</p>
                  {enquiry.notes.length > 0 && (
                    <ol className="mt-4 space-y-3">
                      {enquiry.notes.map((n) => (
                        <li key={n._id} className="border-l-4 border-accent bg-cream/60 px-4 py-3">
                          <p className="whitespace-pre-wrap">{n.text}</p>
                          <p className="mt-1 text-xs opacity-70">{n.authorName} · {formatDateTime(n.createdAt)}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                  <form onSubmit={addNote} className="mt-4 space-y-3">
                    <label className="block">
                      <span className="sr-only">New note</span>
                      <textarea
                        required
                        maxLength={2000}
                        rows={3}
                        placeholder="e.g. Called the client, sending a proposal on Friday."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full border-2 border-ink bg-white px-4 py-3 outline-none focus:shadow-[4px_4px_0_0_var(--color-ink)]"
                      />
                    </label>
                    <button disabled={busy} className="border-2 border-ink bg-ink px-5 py-2 font-display text-lg uppercase tracking-wider text-cream disabled:opacity-60">
                      Add note
                    </button>
                  </form>
                </section>
              </div>

              {/* Side column: status, deal, contact */}
              <aside className="space-y-6">
                <section className={box}>
                  <h2 className={heading}>Status</h2>
                  <label className="mt-3 block">
                    <span className="sr-only">Change status</span>
                    <select
                      disabled={busy}
                      value={enquiry.status}
                      onChange={(e) => changeStatus(e.target.value)}
                      className={`w-full border-2 border-ink px-3 py-2.5 font-bold uppercase ${ENQUIRY_STATUS_COLORS[enquiry.status]}`}
                    >
                      {ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>

                  {/* Money: shown once the enquiry is won. Feeds the revenue and profit charts on the dashboard. */}
                  {(enquiry.status === 'Won' || enquiry.dealValue != null || enquiry.cost != null) && (
                    <form onSubmit={saveDeal} className="mt-5 space-y-3 border-t-2 border-ink/10 pt-4">
                      {[
                        ['Deal value (₹)', 'What the client pays', deal, setDeal, 'e.g. 150000'],
                        ['Project cost (₹)', 'What delivering it costs you', cost, setCost, 'e.g. 90000'],
                      ].map(([label, hint, value, setValue, placeholder]) => (
                        <label key={label} className="block">
                          <span className="text-xs font-bold uppercase tracking-widest">{label}</span>
                          <span className="block text-xs text-muted">{hint}</span>
                          <input
                            type="number"
                            min="0"
                            max="1000000000"
                            step="1"
                            inputMode="numeric"
                            placeholder={placeholder}
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="mt-1 w-full border-2 border-ink bg-white px-3 py-2.5 outline-none focus:shadow-[4px_4px_0_0_var(--color-ink)]"
                          />
                        </label>
                      ))}
                      {enquiry.dealValue != null && (
                        <p className="text-sm">
                          {enquiry.cost != null
                            ? <>{enquiry.dealValue - enquiry.cost < 0 ? 'Loss' : 'Profit'}: <strong>{formatRupees(enquiry.dealValue - enquiry.cost)}</strong></>
                            : <>Add the cost to see this project's profit.</>}
                        </p>
                      )}
                      <button disabled={busy} className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink hover:text-cream disabled:opacity-60">
                        Save amounts
                      </button>
                    </form>
                  )}
                </section>

                <section className={box}>
                  <h2 className={heading}>Contact</h2>
                  <dl className="mt-4 space-y-3">
                    <Row label="Name">{enquiry.name}</Row>
                    <Row label="Email"><a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Your project ${enquiry.reference}`)}`} className={linkClass}>{enquiry.email}</a></Row>
                    <Row label="Phone">{enquiry.phone && <a href={`tel:${enquiry.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>{enquiry.phone}</a>}</Row>
                    <Row label="Company">{enquiry.company}</Row>
                    <Row label="Type of business">{labelOf(COMPANY_TYPES, enquiry.companyType)}</Row>
                    <Row label="Country">{enquiry.country}</Row>
                    <Row label="Found us via">{enquiry.source && labelOf(SOURCES, enquiry.source)}</Row>
                    <Row label="Agreed to be contacted">{formatDate(enquiry.consentAt)}</Row>
                  </dl>
                </section>

                {user.role === 'admin' && (
                  <section className="border-2 border-dashed border-red-500 p-5">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-red-600">Danger zone</h2>
                    <p className="mt-2 text-sm">Delete spam, or remove the client's data if they ask you to.</p>
                    <button
                      onClick={remove}
                      disabled={busy}
                      className="mt-3 border-2 border-ink bg-red-200 px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-red-400 disabled:opacity-60"
                    >
                      Delete enquiry
                    </button>
                  </section>
                )}
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
