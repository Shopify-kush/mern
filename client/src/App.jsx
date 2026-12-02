import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Home from './pages/Home'
import Prospects from './pages/Prospects'

export default function App() {
  // undefined = still checking, null = logged out, object = logged-in user
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null))
  }, [])

  if (user === undefined) {
    return <p className="min-h-screen flex items-center justify-center text-slate-500">Loading...</p>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={user ? <Home user={user} setUser={setUser} /> : <Navigate to="/login" />} />
        <Route path="/prospects" element={user ? <Prospects user={user} setUser={setUser} /> : <Navigate to="/login" />} />
        <Route path="/signup" element={user ? <Navigate to="/" /> : <Signup />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}
