import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/prospects', label: 'Prospects' },
]

// Shared top bar for logged-in pages
export default function Navbar({ user, setUser }) {
  const navigate = useNavigate()

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 border-b-2 border-ink bg-cream">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <NavLink to="/" className="font-display text-2xl uppercase tracking-wide">MERN/App</NavLink>
        <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest sm:gap-8 sm:text-sm">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                isActive ? 'text-accent underline decoration-2 underline-offset-8' : 'hover:text-accent'
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="hidden h-10 w-10 items-center justify-center border-2 border-ink bg-accent font-display text-lg sm:flex"
          >
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
          <button
            onClick={logout}
            className="whitespace-nowrap border-2 border-ink px-3 py-2 text-xs font-bold uppercase tracking-widest transition hover:bg-ink hover:text-cream sm:px-4"
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  )
}
