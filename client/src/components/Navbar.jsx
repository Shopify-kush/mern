import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { BRAND } from '../constants'

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/prospects', label: 'Prospects' },
]

// Top bar for the admin area (logged-in team members only)
export default function Navbar({ user, setUser }) {
  const navigate = useNavigate()

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-cream">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:flex-nowrap md:gap-4 md:py-4">
        <NavLink to="/admin" className="flex shrink-0 items-center gap-2 font-display text-lg uppercase tracking-wide sm:text-2xl">
          {BRAND}
          <span className="bg-ink px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-widest text-cream">Admin</span>
        </NavLink>
        <div className="order-last flex w-full items-center justify-center gap-5 border-t border-ink/10 pt-2 text-[11px] font-bold uppercase tracking-wider sm:gap-8 sm:text-sm md:order-none md:w-auto md:border-0 md:pt-0 md:tracking-widest">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                isActive ? 'text-accent underline decoration-2 underline-offset-8' : 'hover:text-accent'
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <a href="/" className="hidden text-xs font-bold uppercase tracking-widest hover:text-accent md:block">View site ↗</a>
          <span
            aria-hidden="true"
            className="hidden h-10 w-10 items-center justify-center border-2 border-ink bg-accent font-display text-lg sm:flex"
          >
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
          <button
            onClick={logout}
            className="whitespace-nowrap border-2 border-ink px-2 py-1.5 text-[11px] sm:py-2 sm:text-xs font-bold uppercase tracking-wider transition hover:bg-ink hover:text-cream sm:px-4 sm:tracking-widest"
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  )
}
