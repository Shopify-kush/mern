import { Link } from 'react-router-dom'
import { BRAND } from '../constants'

const LINKS = [
  { href: '/#services', label: 'Services' },
  { href: '/#process', label: 'Process' },
  { href: '/#faq', label: 'FAQ' },
]

// Top bar for the public website (visitors, no login)
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-cream">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <a href="/" className="font-display text-2xl uppercase tracking-wide">{BRAND}</a>
        <div className="flex items-center gap-4 sm:gap-8">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hidden text-sm font-bold uppercase tracking-widest hover:text-accent md:inline">
              {link.label}
            </a>
          ))}
          <Link
            to="/start-project"
            className="whitespace-nowrap border-2 border-ink bg-accent px-4 py-2 font-display text-base uppercase tracking-wider shadow-[3px_3px_0_0_var(--color-ink)] transition hover:-translate-y-0.5 sm:text-lg"
          >
            Start a project
          </Link>
        </div>
      </nav>
    </header>
  )
}
