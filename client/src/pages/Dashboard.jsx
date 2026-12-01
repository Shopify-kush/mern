import { useNavigate } from 'react-router-dom'
import { api } from '../api'

export default function Dashboard({ user, setUser }) {
  const navigate = useNavigate()

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/login')
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-white shadow">
        <div className="mx-auto max-w-4xl flex items-center justify-between px-4 py-4">
          <span className="font-bold text-indigo-600">MERN App</span>
          <button onClick={logout} className="rounded-lg border border-slate-300 px-4 py-1.5 text-sm hover:bg-slate-50">
            Log out
          </button>
        </div>
      </header>
      <section className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Welcome, {user.name} 👋</h1>
        <p className="mt-2 text-slate-600">You are logged in as {user.email}. Only logged-in users can see this page.</p>
      </section>
    </main>
  )
}
