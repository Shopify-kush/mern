import jwt from 'jsonwebtoken'

export const COOKIE_NAME = 'token'

// Reads the login token from the cookie and puts the user id on req.userId
export function requireAuth(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)token=([^;]+)/)?.[1]
  if (!token) return res.status(401).json({ message: 'Not logged in' })
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id
    next()
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' })
  }
}
