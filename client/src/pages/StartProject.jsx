import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { api } from '../api'
import {
  COMPANY_TYPES, PROJECT_TYPES, NEEDS_CURRENT_SITE, FEATURES, BUDGETS, TIMELINES, SOURCES,
} from '../enquiryOptions'

const STEPS = ['About you', 'What you need', 'Budget & timeline']

const EMPTY = {
  name: '', email: '', phone: '', company: '', companyType: '', country: '',
  projectType: '', currentWebsite: '', referenceSites: ['', '', ''], features: [],
  budget: '', timeline: '', description: '', source: '', consent: false,
  companyWebsite: '', // honeypot: hidden from people, bots fill it in
}

const inputClass =
  'mt-2 w-full border-2 border-ink bg-white px-4 py-3 text-base outline-none transition focus:shadow-[4px_4px_0_0_var(--color-ink)]'
const labelClass = 'text-xs font-bold uppercase tracking-widest'
// A radio or checkbox styled as a clickable card; the highlight comes from the checked input inside it
const optionClass =
  'flex cursor-pointer flex-col border-2 border-ink bg-white px-4 py-3 transition hover:-translate-y-0.5 has-checked:bg-accent has-checked:shadow-[4px_4px_0_0_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2'

function Field({ label, children }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  )
}

// Group of radio cards (one choice)
function Choice({ legend, name, options, value, onChange, columns = 'sm:grid-cols-2' }) {
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className={`mt-2 grid gap-3 ${columns}`}>
        {options.map((o) => (
          <label key={o.value} className={optionClass}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              required
              className="sr-only"
            />
            <span className="font-bold">{o.label}</span>
            {o.hint && <span className="text-sm">{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function StartProject() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState(EMPTY)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const set = (field) => (e) => setValues({ ...values, [field]: e.target.value })
  const setValue = (field) => (value) => setValues({ ...values, [field]: value })
  const needsCurrentSite = NEEDS_CURRENT_SITE.includes(values.projectType)

  function goTo(next) {
    setError('')
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    // Only the current step's fields are on screen, so the browser checks just those before moving on
    if (step < STEPS.length - 1) return goTo(step + 1)

    setSending(true)
    setError('')
    try {
      const { referenceSites, ...rest } = values
      const data = await api('/enquiries', {
        method: 'POST',
        body: { ...rest, referenceSites: referenceSites.filter((s) => s.trim()) },
      })
      navigate('/thank-you', { state: { reference: data.reference, name: values.name.split(' ')[0] } })
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }

  function toggleFeature(feature) {
    const features = values.features.includes(feature)
      ? values.features.filter((f) => f !== feature)
      : [...values.features, feature]
    setValues({ ...values, features })
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Start a project</p>
        <h1 className="mt-2 font-display text-5xl uppercase leading-none sm:text-7xl">Tell us what you need</h1>
        <p className="mt-3 text-lg">Takes about 3 minutes. We'll review it and get back to you by email.</p>

        {/* Progress */}
        <ol className="mt-8 grid grid-cols-3 gap-2" aria-label="Form progress">
          {STEPS.map((title, i) => (
            <li key={title} aria-current={i === step ? 'step' : undefined}>
              <div className={`h-2 border-2 border-ink ${i <= step ? 'bg-accent' : 'bg-white'}`} />
              <p className={`mt-2 text-[11px] font-bold uppercase tracking-widest sm:text-xs ${i === step ? '' : 'opacity-50'}`}>
                {i + 1}. {title}
              </p>
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6 border-2 border-ink bg-white/60 p-5 sm:p-8">
          <h2 className="font-display text-3xl uppercase">{STEPS[step]}</h2>

          {/* Honeypot: off-screen and skipped by keyboard and screen readers, so only bots fill it in */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>Company website<input tabIndex={-1} autoComplete="off" value={values.companyWebsite} onChange={set('companyWebsite')} /></label>
          </div>

          {step === 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name *">
                <input required maxLength={80} autoComplete="name" value={values.name} onChange={set('name')} className={inputClass} />
              </Field>
              <Field label="Email *">
                <input required type="email" maxLength={254} autoComplete="email" value={values.email} onChange={set('email')} className={inputClass} />
              </Field>
              <Field label="Phone">
                <input type="tel" maxLength={30} autoComplete="tel" placeholder="+91 98765 43210" pattern="\+?[\d\s()\-]{6,30}" value={values.phone} onChange={set('phone')} className={inputClass} />
              </Field>
              <Field label="Company name *">
                <input required maxLength={100} autoComplete="organization" value={values.company} onChange={set('company')} className={inputClass} />
              </Field>
              <Field label="Type of business *">
                <select required value={values.companyType} onChange={set('companyType')} className={inputClass}>
                  <option value="">Choose one...</option>
                  {COMPANY_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field label="Country">
                <input maxLength={60} autoComplete="country-name" value={values.country} onChange={set('country')} className={inputClass} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <>
              <Choice legend="What can we help with? *" name="projectType" options={PROJECT_TYPES} value={values.projectType} onChange={setValue('projectType')} />
              <Field label={needsCurrentSite ? 'Your current website *' : 'Your current website (if you have one)'}>
                <input required={needsCurrentSite} maxLength={2048} placeholder="yourbusiness.com" value={values.currentWebsite} onChange={set('currentWebsite')} className={inputClass} />
              </Field>
              <fieldset>
                <legend className={labelClass}>Websites you like (optional, up to 3)</legend>
                <p className="mt-1 text-sm">Sites with a look or features you'd like us to take inspiration from.</p>
                <div className="mt-1 grid gap-3">
                  {values.referenceSites.map((site, i) => (
                    <input
                      key={i}
                      aria-label={`Reference website ${i + 1}`}
                      maxLength={2048}
                      placeholder={`example${i + 1}.com`}
                      value={site}
                      onChange={(e) => setValues({ ...values, referenceSites: values.referenceSites.map((s, j) => (j === i ? e.target.value : s)) })}
                      className={inputClass}
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className={labelClass}>Features you need (optional)</legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {FEATURES.map((o) => (
                    <label key={o.value} className={optionClass}>
                      <input type="checkbox" checked={values.features.includes(o.value)} onChange={() => toggleFeature(o.value)} className="sr-only" />
                      <span className="font-bold">{values.features.includes(o.value) ? '✓ ' : ''}{o.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <Choice legend="Budget *" name="budget" options={BUDGETS} value={values.budget} onChange={setValue('budget')} columns="grid-cols-2 sm:grid-cols-3" />
              <Choice legend="When do you want to start? *" name="timeline" options={TIMELINES} value={values.timeline} onChange={setValue('timeline')} />
              <Field label="Describe your project *">
                <textarea
                  required
                  minLength={20}
                  maxLength={3000}
                  rows={5}
                  placeholder="What does your business do, and what should the website help you achieve?"
                  value={values.description}
                  onChange={set('description')}
                  className={inputClass}
                />
                <span className="mt-1 block text-right text-xs">{values.description.length} / 3000</span>
              </Field>
              <Field label="How did you hear about us?">
                <select value={values.source} onChange={set('source')} className={inputClass}>
                  <option value="">Choose one (optional)...</option>
                  {SOURCES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  required
                  checked={values.consent}
                  onChange={(e) => setValues({ ...values, consent: e.target.checked })}
                  className="mt-1 h-5 w-5 accent-[var(--color-accent)]"
                />
                <span className="text-sm">
                  I agree that you may store these details and contact me about my project. *
                </span>
              </label>
            </>
          )}

          {error && <p role="alert" className="border-2 border-ink bg-red-200 px-4 py-3 text-sm font-semibold">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-6">
            {step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="border-2 border-ink px-6 py-3 font-display text-lg uppercase tracking-wider transition hover:bg-ink hover:text-cream">
                ← Back
              </button>
            ) : <span />}
            <button
              disabled={sending}
              className="border-2 border-ink bg-ink px-8 py-3 font-display text-xl uppercase tracking-wider text-cream shadow-[5px_5px_0_0_var(--color-accent)] transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {step < STEPS.length - 1 ? 'Next →' : sending ? 'Sending...' : 'Send my project'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
