import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { requireAuth, COOKIE_NAME } from '../middleware/auth.js'

const router = Router()
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

function sendLoginCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, // browser JavaScript cannot read it, which protects against token theft
    secure: process.env.NODE_ENV === 'production', // HTTPS only on Vercel
    sameSite: 'lax',
    maxAge: SEVEN_DAYS,
  })
}

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, createdAt: u.createdAt })

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body ?? {}
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' })
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email' })
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' })

  if (await User.exists({ email: email.toLowerCase().trim() })) {
    return res.status(409).json({ message: 'An account with this email already exists' })
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) })
  // No login cookie here: after signup the user is sent to the login page to log in
  res.status(201).json(publicUser(user))
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' })

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password')
  // Same message for wrong email or wrong password, so attackers can't find out which emails exist
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Wrong email or password' })
  }
  sendLoginCookie(res, user._id)
  res.json(publicUser(user))
})

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME)
  res.json({ message: 'Logged out' })
})

// Who is logged in right now? The frontend calls this when the page loads.
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ message: 'Not logged in' })
  res.json(publicUser(user))
})

export default router
