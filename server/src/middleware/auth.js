import jwt from 'jsonwebtoken'
import { fail } from '../utils/respond.js'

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
