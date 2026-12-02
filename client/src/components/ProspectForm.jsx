import { useState } from 'react'
import { STATUSES } from '../constants'

const EMPTY = { name: '', website: '', country: '', industry: '', status: 'New' }

const inputClass =
  'mt-1 w-full border-2 border-ink bg-white px-3 py-2.5 outline-none transition focus:shadow-[4px_4px_0_0_var(--color-ink)]'

// Used for both "Add prospect" (no initial) and "Edit prospect" (initial = the prospect being edited).
// onSubmit must return a promise; if it throws, the error message is shown in the form.
export default function ProspectForm({ initial, onSubmit, onCancel, submitLabel }) {
  const [values, setValues] = useState(() => ({ ...EMPTY, ...initial }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setValues({ ...values, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const { name, website, country, industry, status } = values
      await onSubmit({ name, website, country, industry, status })
    } catch (err) {
      setError(err.message)
      setSaving(false) // on success the parent closes the form, so only reset on error
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 border-2 border-ink bg-white p-5 sm:grid-cols-2 sm:p-6">
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-widest">Business name *</span>
        <input required maxLength={100} value={values.name} onChange={set('name')} className={inputClass} />
      </label>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-widest">Website *</span>
        <input
          required
          maxLength={2048}
          placeholder="example.com"
          value={values.website}
          onChange={set('website')}
          className={inputClass}
        />
      </label>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-widest">Country</span>
        <input maxLength={60} value={values.country} onChange={set('country')} className={inputClass} />
      </label>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-widest">Industry</span>
        <input maxLength={60} placeholder="e.g. Restaurant" value={values.industry} onChange={set('industry')} className={inputClass} />
      </label>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-widest">Status</span>
        <select value={values.status} onChange={set('status')} className={inputClass}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>

      {error && (
        <p role="alert" className="border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold sm:col-span-2">{error}</p>
      )}

      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button
          disabled={saving}
          className="border-2 border-ink bg-ink px-6 py-3 font-display text-lg uppercase tracking-wider text-cream shadow-[4px_4px_0_0_var(--color-accent)] transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border-2 border-ink px-6 py-3 font-display text-lg uppercase tracking-wider transition hover:bg-ink hover:text-cream"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
