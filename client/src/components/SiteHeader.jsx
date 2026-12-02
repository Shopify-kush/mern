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
        <div className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wider sm:gap-8 sm:text-sm sm:tracking-widest">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-accent">{link.label}</a>
          ))}
        </div>
      </nav>
    </header>
  )
}
