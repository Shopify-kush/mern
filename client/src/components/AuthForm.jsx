import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BRAND } from '../constants'

// Shared layout for the Login and Signup pages: bold orange panel on the left, form on the right
export default function AuthForm({ title, tagline, fields, submitLabel, onSubmit, footer, notice }) {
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
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel (hidden on small screens to keep the form first) */}
      <section className="relative hidden overflow-hidden bg-accent p-12 text-ink lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="font-display text-3xl uppercase tracking-wide">{BRAND}</Link>
        <h2 className="font-display text-8xl uppercase leading-[0.9] xl:text-9xl">
          Build.<br />Ship.<br />Repeat.
        </h2>
        <p className="max-w-sm text-lg font-medium">{tagline}</p>
        <div aria-hidden="true" className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full border-[40px] border-ink/10" />
      </section>

      {/* Form */}
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5">
          <Link to="/" className="font-display text-2xl uppercase lg:hidden">{BRAND}</Link>
          <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">{title}</h1>

          {notice && (
            <p className="border-2 border-ink bg-emerald-200 px-4 py-3 text-sm font-semibold">{notice}</p>
          )}

          {fields.map((f) => (
            <label key={f.name} className="block">
              <span className="text-xs font-bold uppercase tracking-widest">{f.label}</span>
              <input
                type={f.type}
                name={f.name}
                autoComplete={f.autoComplete}
                required
                minLength={f.minLength}
                className="mt-2 w-full border-2 border-ink bg-white px-4 py-3 text-base outline-none transition focus:shadow-[4px_4px_0_0_var(--color-ink)]"
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              />
            </label>
          ))}

          {error && (
            <p role="alert" className="border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full border-2 border-ink bg-ink py-4 font-display text-xl uppercase tracking-wider text-cream shadow-[6px_6px_0_0_var(--color-accent)] transition hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--color-accent)] disabled:opacity-60"
          >
            {loading ? 'Please wait...' : submitLabel}
          </button>

          <p className="text-sm">
            {footer.text}{' '}
            <Link to={footer.to} className="font-bold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              {footer.link}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
