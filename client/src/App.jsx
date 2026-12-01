import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setStatus(data.message))
      .catch(() => setStatus('API not reachable'))
  }, [])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-900 text-white">
      <h1 className="text-4xl font-bold">MERN + Tailwind</h1>
      <p className="text-slate-300">
        API status: <span className="font-semibold text-emerald-400">{status}</span>
      </p>
    </main>
  )
}
