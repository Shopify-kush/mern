import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api'
import Home from './pages/Home'
import StartProject from './pages/StartProject'
import ThankYou from './pages/ThankYou'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Prospects from './pages/Prospects'
import Enquiries from './pages/Enquiries'
import EnquiryDetail from './pages/EnquiryDetail'
import NoAccess from './pages/NoAccess'

const Loading = () => <p className="flex min-h-screen items-center justify-center">Loading...</p>

export default function App() {
  // undefined = still checking, null = logged out, object = logged-in user (with role)
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null))
  }, [])

  // Admin pages: wait for the login check, send visitors to login, block accounts without a role.
  // (The API checks the role too; this only decides what to show.)
  const staffOnly = (page) => {
    if (user === undefined) return <Loading />
    if (!user) return <Navigate to="/login" replace />
    if (!user.role) return <NoAccess user={user} setUser={setUser} />
    return page
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public website: no login needed */}
        <Route path="/" element={<Home />} />
        <Route path="/start-project" element={<StartProject />} />
        <Route path="/thank-you" element={<ThankYou />} />

        {/* Team area */}
        <Route path="/login" element={user === undefined ? <Loading /> : user ? <Navigate to="/admin" replace /> : <Login setUser={setUser} />} />
        <Route path="/admin" element={staffOnly(<Dashboard user={user} setUser={setUser} />)} />
        <Route path="/admin/enquiries" element={staffOnly(<Enquiries user={user} setUser={setUser} />)} />
        <Route path="/admin/enquiries/:reference" element={staffOnly(<EnquiryDetail user={user} setUser={setUser} />)} />
        <Route path="/admin/prospects" element={staffOnly(<Prospects user={user} setUser={setUser} />)} />

        {/* Old addresses */}
        <Route path="/prospects" element={<Navigate to="/admin/prospects" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
