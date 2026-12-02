import { useNavigate } from 'react-router-dom'
import { api } from '../api'

// Shown to accounts that can log in but haven't been given a role by an admin yet
export default function NoAccess({ user, setUser }) {
  const navigate = useNavigate()
  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/')
  }
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md border-2 border-ink bg-white p-8">
        <h1 className="font-display text-4xl uppercase leading-none">No access yet</h1>
        <p className="mt-4">
          Hi {user.name}, your account doesn't have access to the team area. Ask an admin to give you access.
        </p>
        <button
          onClick={logout}
          className="mt-6 border-2 border-ink bg-ink px-6 py-3 font-display text-lg uppercase tracking-wider text-cream"
        >
          Log out
        </button>
      </div>
    </main>
  )
}
