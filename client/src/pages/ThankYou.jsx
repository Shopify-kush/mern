import { Link, useLocation } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'

export default function ThankYou() {
  const { state } = useLocation() // { reference, name } from the form; empty if the page is opened directly

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <p className="inline-block border-2 border-ink bg-emerald-300 px-3 py-1 text-xs font-bold uppercase tracking-widest">
          Request received
        </p>
        <h1 className="mt-6 font-display text-6xl uppercase leading-[0.9] sm:text-8xl">
          Thank you{state?.name ? `, ${state.name}` : ''}!
        </h1>
        {state?.reference && (
          <div className="mt-8 inline-block border-2 border-ink bg-white px-6 py-4">
            <p className="text-xs font-bold uppercase tracking-widest">Your reference number</p>
            <p className="font-display text-4xl text-accent">{state.reference}</p>
          </div>
        )}
        <h2 className="mt-12 font-display text-3xl uppercase">What happens next</h2>
        <ol className="mt-4 space-y-3 text-lg">
          <li><strong>1.</strong> We read your project details and look at your current and reference websites.</li>
          <li><strong>2.</strong> We reply by email with questions or a time for a short call.</li>
          <li><strong>3.</strong> You get a clear proposal with a fixed price and timeline.</li>
        </ol>
        {state?.reference && <p className="mt-6">Please mention <strong>{state.reference}</strong> if you contact us about this request.</p>}
        <Link
          to="/"
          className="mt-10 inline-block border-2 border-ink bg-ink px-8 py-4 font-display text-xl uppercase tracking-wider text-cream shadow-[6px_6px_0_0_var(--color-accent)] transition hover:-translate-y-0.5"
        >
          ← Back to home
        </Link>
      </main>
    </div>
  )
}
