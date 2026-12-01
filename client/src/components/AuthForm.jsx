import { useState } from 'react'
import { Link } from 'react-router-dom'

// Shared layout for the Login and Signup pages
export default function AuthForm({ title, fields, submitLabel, onSubmit, footer, notice }) {
  const [values, setValues] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSubmit(values)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-2xl shadow p-8 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>

        {fields.map((f) => (
          <label key={f.name} className="block">
            <span className="text-sm font-medium text-slate-700">{f.label}</span>
            <input
              type={f.type}
              name={f.name}
              autoComplete={f.autoComplete}
              required
              minLength={f.minLength}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
            />
          </label>
        ))}

        {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? 'Please wait...' : submitLabel}
        </button>

        <p className="text-sm text-slate-600 text-center">
          {footer.text} <Link to={footer.to} className="text-indigo-600 font-medium hover:underline">{footer.link}</Link>
        </p>
      </form>
    </main>
  )
}
