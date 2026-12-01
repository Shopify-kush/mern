import { useNavigate } from 'react-router-dom'
import { api } from '../api'

const STACK = [
  { name: 'MongoDB', role: 'Database', desc: 'Stores your account safely in the cloud.', color: 'from-emerald-500 to-green-600' },
  { name: 'Express', role: 'API server', desc: 'Handles signup, login and your session.', color: 'from-slate-600 to-slate-800' },
  { name: 'React', role: 'Frontend', desc: 'Builds the pages you are looking at.', color: 'from-sky-500 to-cyan-600' },
  { name: 'Node.js', role: 'Runtime', desc: 'Runs the server code on Vercel.', color: 'from-lime-500 to-green-700' },
]

// done = already built in this project
const ROADMAP = [
  { title: 'Project setup + Tailwind', done: true },
  { title: 'MongoDB connection', done: true },
  { title: 'Signup & login with hashed passwords', done: true },
  { title: 'Notes linked to each user (CRUD)', done: false },
  { title: 'Profile edit & forgot password', done: false },
]

export default function Home({ user, setUser }) {
  const navigate = useNavigate()
  const initial = user.name.trim().charAt(0).toUpperCase()
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="text-lg font-extrabold tracking-tight">
            <span className="text-indigo-600">MERN</span> App
          </span>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 font-bold text-white"
            >
              {initial}
            </div>
            <button
              onClick={logout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-2xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            You're logged in
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Welcome back, {user.name} 👋</h1>
          <p className="mt-4 max-w-xl text-lg text-indigo-100">
            This page is protected. Only logged-in users can see it, and your password is stored as a secure hash.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12">
        {/* Account + progress */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 md:col-span-1">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Your account</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Name</dt>
                <dd className="font-medium">{user.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium break-all">{user.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Member since</dt>
                <dd className="font-medium">{memberSince}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 md:col-span-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Learning roadmap</h2>
            <ul className="mt-4 space-y-3">
              {ROADMAP.map((step) => (
                <li key={step.title} className="flex items-center gap-3">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      step.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {step.done ? '✓' : '•'}
                  </span>
                  <span className={step.done ? 'text-slate-900' : 'text-slate-500'}>{step.title}</span>
                  {!step.done && (
                    <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                      Next
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Stack cards */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight">What powers this app</h2>
          <p className="mt-1 text-slate-600">The four parts of the MERN stack, all working together.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STACK.map((item) => (
              <article
                key={item.name}
                className="group rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-lg font-extrabold text-white`}
                >
                  {item.name[0]}
                </div>
                <h3 className="font-bold">{item.name}</h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">{item.role}</p>
                <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        Built with MongoDB, Express, React & Node.js · Styled with Tailwind CSS
      </footer>
    </div>
  )
}
