import { useNavigate } from 'react-router-dom'
import { api } from '../api'

const YEAR = new Date().getFullYear()

const TICKER = ['MongoDB', 'Express', 'React', 'Node.js', 'Tailwind', 'Vercel']

const STACK = [
  { name: 'MongoDB', role: 'Database', desc: 'Stores your account safely in the cloud.' },
  { name: 'Express', role: 'API server', desc: 'Handles signup, login and your session.' },
  { name: 'React', role: 'Frontend', desc: 'Builds every page you see here.' },
  { name: 'Node.js', role: 'Runtime', desc: 'Runs the server code on Vercel.' },
]

// done = already built in this project
const ROADMAP = [
  { title: 'Project setup + Tailwind', done: true },
  { title: 'MongoDB connection', done: true },
  { title: 'Signup & login with hashed passwords', done: true },
  { title: 'Notes linked to each user (CRUD)', done: false },
  { title: 'Profile edit & forgot password', done: false },
]

const FAQ = [
  { q: 'Where is my password stored?', a: 'In MongoDB, but only as a bcrypt hash. Nobody, not even the database owner, can read the real password.' },
  { q: 'How does the app remember me?', a: 'After login the server sets a secure, httpOnly cookie with a signed token (JWT). It lasts 7 days.' },
  { q: 'What should I build next?', a: 'Link notes to each user: create, read, update and delete notes that only the owner can see.' },
]

export default function Home({ user, setUser }) {
  const navigate = useNavigate()
  const firstName = user.name.trim().split(' ')[0]
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
    navigate('/login')
  }

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-cream">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="#top" className="font-display text-2xl uppercase tracking-wide">MERN/App</a>
          <div className="hidden items-center gap-8 text-sm font-bold uppercase tracking-widest md:flex">
            <a href="#stack" className="hover:text-accent">Stack</a>
            <a href="#roadmap" className="hover:text-accent">Roadmap</a>
            <a href="#faq" className="hover:text-accent">FAQ</a>
          </div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center border-2 border-ink bg-accent font-display text-lg"
            >
              {firstName.charAt(0).toUpperCase()}
            </span>
            <button
              onClick={logout}
              className="border-2 border-ink px-4 py-2 text-xs font-bold uppercase tracking-widest transition hover:bg-ink hover:text-cream"
            >
              Log out
            </button>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20">
        <p className="mb-6 inline-block border-2 border-ink bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest">
          Hey {firstName}, you're in
        </p>
        <h1 className="font-display text-6xl uppercase leading-[0.88] sm:text-8xl lg:text-[10rem]">
          Full stack.<br />
          <span className="text-accent">Full power.</span>
        </h1>
        <div className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-md text-lg">
            This page is protected. Only logged-in users can see it, and your password is stored as a secure hash.
          </p>
          <a
            href="#roadmap"
            className="inline-block border-2 border-ink bg-ink px-8 py-4 text-center font-display text-xl uppercase tracking-wider text-cream shadow-[6px_6px_0_0_var(--color-accent)] transition hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--color-accent)]"
          >
            See what's next
          </a>
        </div>
      </section>

      {/* Scrolling ticker; content is duplicated so the loop is seamless */}
      <div className="overflow-hidden border-y-2 border-ink bg-accent py-4" aria-hidden="true">
        <div className="flex w-max motion-safe:animate-marquee">
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((word, i) => (
            <span key={i} className="flex items-center font-display text-3xl uppercase sm:text-4xl">
              <span className="px-6">{word}</span>
              <span>✺</span>
            </span>
          ))}
        </div>
      </div>

      {/* Stack cards */}
      <section id="stack" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">The stack</h2>
          <p className="max-w-sm">Four technologies, one app. Here is what each part does for you.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STACK.map((item, i) => (
            <article
              key={item.name}
              className="group border-2 border-ink bg-white p-6 transition hover:-translate-y-1 hover:bg-accent hover:shadow-[6px_6px_0_0_var(--color-ink)]"
            >
              <p className="font-display text-5xl text-accent transition group-hover:text-ink">0{i + 1}</p>
              <h3 className="mt-6 font-display text-3xl uppercase">{item.name}</h3>
              <p className="text-xs font-bold uppercase tracking-widest">{item.role}</p>
              <p className="mt-3 text-sm">{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Dark feature block: roadmap + account */}
      <section id="roadmap" className="scroll-mt-20 bg-ink text-cream">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">
              Your <span className="text-accent">roadmap</span>
            </h2>
            <ul className="mt-10 divide-y divide-cream/20 border-y border-cream/20">
              {ROADMAP.map((step, i) => (
                <li key={step.title} className="flex items-center gap-4 py-5">
                  <span className="font-display text-2xl text-cream/40">0{i + 1}</span>
                  <span className={`text-lg font-semibold ${step.done ? '' : 'text-cream/60'}`}>{step.title}</span>
                  <span
                    className={`ml-auto shrink-0 border px-3 py-1 text-xs font-bold uppercase tracking-widest ${
                      step.done ? 'border-accent bg-accent text-ink' : 'border-cream/40 text-cream/70'
                    }`}
                  >
                    {step.done ? 'Done' : 'Next'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="self-start border-2 border-cream/80 p-8 lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Your account</p>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-xs uppercase tracking-widest text-cream/60">Name</dt>
                <dd className="font-display text-3xl uppercase">{user.name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-widest text-cream/60">Email</dt>
                <dd className="break-all text-lg font-semibold">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-widest text-cream/60">Member since</dt>
                <dd className="text-lg font-semibold">{memberSince}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      {/* FAQ accordion (native <details> = accessible with no extra JavaScript) */}
      <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-20 sm:px-6">
        <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">Questions?</h2>
        <div className="mt-10 border-t-2 border-ink">
          {FAQ.map((item) => (
            <details key={item.q} className="group border-b-2 border-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-bold">
                {item.q}
                <span className="font-display text-3xl transition group-open:rotate-45">+</span>
              </summary>
              <p className="pb-6 text-base">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-ink bg-accent">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-display text-4xl uppercase">MERN/App</p>
            <p className="mt-2 text-sm font-medium">A learning project, built step by step.</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest">Explore</p>
            <ul className="mt-3 space-y-1 font-semibold">
              <li><a href="#stack" className="hover:underline">Stack</a></li>
              <li><a href="#roadmap" className="hover:underline">Roadmap</a></li>
              <li><a href="#faq" className="hover:underline">FAQ</a></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest">Built with</p>
            <p className="mt-3 font-semibold">MongoDB · Express · React · Node.js · Tailwind CSS</p>
          </div>
        </div>
        <p className="border-t-2 border-ink py-4 text-center text-xs font-bold uppercase tracking-widest">
          © {YEAR} MERN/App
        </p>
      </footer>
    </div>
  )
}
