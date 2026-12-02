import jwt from 'jsonwebtoken'
import { fail } from '../utils/respond.js'
import User from '../models/User.js'

export const COOKIE_NAME = 'token'

// Reads the login token from the cookie and puts the user id on req.userId
export function requireAuth(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)token=([^;]+)/)?.[1]
  if (!token) return fail(res, 401, 'Not logged in', 'UNAUTHENTICATED')
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id
    next()
  } catch {
    fail(res, 401, 'Session expired, please log in again', 'UNAUTHENTICATED')
  }
}

// Use after requireAuth. Reads the role from the database on every request,
// so removing someone's access takes effect immediately (not after their 7-day token expires).
export function requireRole(...roles) {
  return async (req, res, next) => {
    const user = await User.findById(req.userId)
    if (!user) return fail(res, 401, 'Not logged in', 'UNAUTHENTICATED')
    if (!roles.includes(user.role)) return fail(res, 403, "Your account doesn't have access to this area", 'FORBIDDEN')
    req.user = user
    next()
  }
}
