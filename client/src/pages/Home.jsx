import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { BRAND } from '../constants'

const YEAR = new Date().getFullYear()

const TICKER = ['Web Design', 'Development', 'E-commerce', 'SEO', 'Performance', 'Website Audits', 'Maintenance']

const SERVICES = [
  { title: 'Website Design', desc: 'Clean, on-brand designs that make visitors trust you within seconds and know exactly what to do next.' },
  { title: 'Web Development', desc: 'Fast, secure websites and web apps built with React, Node.js and MongoDB, ready to grow with you.' },
  { title: 'E-commerce', desc: 'Online stores on Shopify or WooCommerce with smooth checkout, so browsing turns into buying.' },
  { title: 'SEO & Performance', desc: 'Faster pages and better search visibility, so the right customers find you before your competitors.' },
  { title: 'Website Audits', desc: 'A clear report on what is costing you enquiries: speed, mobile issues, broken links and missing contact options.' },
  { title: 'Care & Maintenance', desc: 'Updates, backups and fixes handled for you, so your site keeps working while you run your business.' },
]

const PROCESS = [
  { step: 'Discover', desc: 'A short call to understand your business, your customers and what the website needs to achieve.' },
  { step: 'Design', desc: 'We plan the pages and design the look, and you approve everything before any code is written.' },
  { step: 'Build', desc: 'We develop the site, test it on phones and desktops, and keep you updated at every milestone.' },
  { step: 'Launch & Grow', desc: 'We go live, check everything works, and keep improving speed, SEO and results over time.' },
]

const PRINCIPLES = [
  { title: 'Clear, fixed quotes', desc: 'You know the full price and timeline before we start. No surprise invoices.' },
  { title: 'Built to perform', desc: 'Every site is fast, mobile-friendly and accessible, because that is what keeps visitors.' },
  { title: 'You own everything', desc: 'Your domain, your code, your content. Nothing is locked to us.' },
]

const FAQ = [
  { q: 'How long does a new website take?', a: 'It depends on the number of pages and how ready your content is. After a short call we agree a clear timeline before any work starts.' },
  { q: 'How much does a website cost?', a: 'Every project gets a fixed quote based on what you actually need. You approve the price before we begin, and it does not change unless the scope does.' },
  { q: 'Can you improve my existing website instead of rebuilding it?', a: 'Yes. We often start with an audit to find the issues that matter most, like speed, mobile layout or missing contact options, and fix those first.' },
  { q: 'Will I be able to update the website myself?', a: 'Yes. We can set up an easy editor for your text and images, and show you how to use it.' },
]

const primaryButton =
  'inline-block border-2 border-ink bg-ink px-8 py-4 text-center font-display text-xl uppercase tracking-wider text-cream shadow-[6px_6px_0_0_var(--color-accent)] transition hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--color-accent)]'
const secondaryButton =
  'inline-block border-2 border-ink px-8 py-4 text-center font-display text-xl uppercase tracking-wider transition hover:bg-ink hover:text-cream'

// Public agency website: visitors don't need to log in
export default function Home() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20">
        <p className="mb-6 inline-block border-2 border-ink bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest">
          Web design & development agency
        </p>
        <h1 className="font-display text-6xl uppercase leading-[0.88] sm:text-8xl lg:text-[9.5rem]">
          Websites that<br />
          <span className="text-accent">bring in clients.</span>
        </h1>
        <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-xl text-lg sm:text-xl">
            We design, build and grow fast, modern websites for businesses that want more enquiries, not just a nicer
            homepage.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/start-project" className={primaryButton}>Start a project</Link>
            <a href="#services" className={secondaryButton}>Our services</a>
          </div>
        </div>
      </section>

      {/* Scrolling ticker; content is duplicated so the loop is seamless */}
      <div className="overflow-hidden border-y-2 border-ink bg-accent py-4" aria-hidden="true">
        <div className="flex w-max motion-safe:animate-marquee">
          {[...TICKER, ...TICKER, ...TICKER].map((word, i) => (
            <span key={i} className="flex items-center font-display text-3xl uppercase sm:text-4xl">
              <span className="px-6">{word}</span>
              <span>✺</span>
            </span>
          ))}
        </div>
      </div>

      {/* Services */}
      <section id="services" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">What we do</h2>
          <p className="max-w-sm">Everything a business needs to look professional online and turn visitors into customers.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((item, i) => (
            <article
              key={item.title}
              className="group border-2 border-ink bg-white p-6 transition hover:-translate-y-1 hover:bg-accent hover:shadow-[6px_6px_0_0_var(--color-ink)]"
            >
              <p className="font-display text-5xl text-accent transition group-hover:text-ink">0{i + 1}</p>
              <h3 className="mt-6 font-display text-3xl uppercase">{item.title}</h3>
              <p className="mt-3">{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Process (dark section) */}
      <section id="process" className="scroll-mt-20 bg-ink text-cream">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">
            How we <span className="text-accent">work</span>
          </h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((item, i) => (
              <li key={item.step} className="border-t-2 border-accent pt-6">
                <p className="font-display text-2xl text-cream/40">Step 0{i + 1}</p>
                <h3 className="mt-2 font-display text-3xl uppercase">{item.step}</h3>
                <p className="mt-3 text-cream/80">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Principles */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">Why work with us</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <div key={item.title} className="border-l-4 border-accent pl-5">
              <h3 className="font-display text-2xl uppercase">{item.title}</h3>
              <p className="mt-2">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ accordion (native <details> = accessible with no extra JavaScript) */}
      <section id="faq" className="mx-auto max-w-4xl scroll-mt-24 px-4 pb-20 sm:px-6">
        <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">Questions?</h2>
        <div className="mt-10 border-t-2 border-ink">
          {FAQ.map((item) => (
            <details key={item.q} className="group border-b-2 border-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-bold">
                {item.q}
                <span className="font-display text-3xl transition group-open:rotate-45">+</span>
              </summary>
              <p className="pb-6">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="border-y-2 border-ink bg-accent">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-display text-5xl uppercase leading-none sm:text-7xl">
            Every business needs<br />a great website.
          </h2>
          <Link
            to="/start-project"
            className="inline-block self-start border-2 border-ink bg-ink px-8 py-4 text-center font-display text-xl uppercase tracking-wider text-cream shadow-[6px_6px_0_0_var(--color-cream)] transition hover:-translate-y-0.5 lg:self-auto"
          >
            Start a project →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-ink text-cream">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-3 sm:px-6">
          <div>
            <p className="font-display text-4xl uppercase">{BRAND}</p>
            <p className="mt-2 text-sm text-cream/70">Websites that bring in clients.</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Services</p>
            <ul className="mt-3 space-y-1 text-sm">
              {SERVICES.map((s) => <li key={s.title}>{s.title}</li>)}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Explore</p>
            <ul className="mt-3 space-y-1 text-sm">
              <li><a href="#services" className="hover:text-accent">What we do</a></li>
              <li><a href="#process" className="hover:text-accent">How we work</a></li>
              <li><a href="#faq" className="hover:text-accent">FAQ</a></li>
              <li><Link to="/start-project" className="hover:text-accent">Start a project</Link></li>
              <li><Link to="/login" className="hover:text-accent">Team login</Link></li>
            </ul>
          </div>
        </div>
        <p className="border-t border-cream/20 py-4 text-center text-xs font-bold uppercase tracking-widest text-cream/60">
          © {YEAR} {BRAND}
        </p>
      </footer>
    </div>
  )
}
