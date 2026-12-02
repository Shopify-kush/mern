import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { requireAuth, COOKIE_NAME } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { ok, fail } from '../utils/respond.js'

const router = Router()
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000
const MINUTE = 60 * 1000

const cookieOptions = {
  httpOnly: true, // browser JavaScript cannot read it, which protects against token theft
  secure: process.env.NODE_ENV === 'production', // HTTPS only on Vercel
  sameSite: 'lax',
  path: '/',
}

function sendLoginCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS })
}

// Anything that isn't a string (numbers, objects like {"$gt": ""}) becomes '' and fails validation
const str = (v) => (typeof v === 'string' ? v.trim() : '')
const invalid = (res, message) => fail(res, 400, message, 'VALIDATION_ERROR')

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, createdAt: u.createdAt })

router.post('/signup', rateLimit({ name: 'signup', max: 5, windowMs: 60 * MINUTE }), async (req, res) => {
  const name = str(req.body?.name)
  const email = str(req.body?.email).toLowerCase()
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!name || !email || !password) return invalid(res, 'Name, email and password are required')
  if (name.length > 60) return invalid(res, 'Name must be at most 60 characters')
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return invalid(res, 'Enter a valid email')
  if (password.length < 8) return invalid(res, 'Password must be at least 8 characters')
  // bcrypt only uses the first 72 bytes; longer passwords would be silently cut
  if (Buffer.byteLength(password) > 72) return invalid(res, 'Password must be at most 72 characters')

  if (await User.exists({ email })) {
    return fail(res, 409, 'An account with this email already exists', 'EMAIL_TAKEN')
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) })
  // No login cookie here: after signup the user is sent to the login page to log in
  ok(res, publicUser(user), 201)
})

router.post('/login', rateLimit({ name: 'login', max: 10, windowMs: 15 * MINUTE }), async (req, res) => {
  const email = str(req.body?.email).toLowerCase()
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || !password) return invalid(res, 'Email and password are required')

  const user = await User.findOne({ email }).select('+password')
  // Same message for wrong email or wrong password, so attackers can't find out which emails exist
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return fail(res, 401, 'Wrong email or password', 'INVALID_CREDENTIALS')
  }
  sendLoginCookie(res, user._id)
  ok(res, publicUser(user))
})

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions) // must match the options used when setting it
  ok(res, { loggedOut: true })
})

// Who is logged in right now? The frontend calls this when the page loads.
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId)
  if (!user) return fail(res, 401, 'Not logged in', 'UNAUTHENTICATED')
  ok(res, publicUser(user))
})

export default router
