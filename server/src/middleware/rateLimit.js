import RateLimit from '../models/RateLimit.js'
import { fail } from '../utils/respond.js'

// On Vercel, x-real-ip is set by Vercel itself (clients can't fake it). Locally, use the socket address.
const clientIp = (req) => (process.env.VERCEL && req.headers['x-real-ip']) || req.socket.remoteAddress

// Counters live in MongoDB, not memory, because Vercel runs several instances that don't share memory.
export function rateLimit({ name, max, windowMs }) {
  return async (req, res, next) => {
    const now = new Date()
    const expired = { $lt: ['$expiresAt', now] } // also true when the document is new (no expiresAt yet)
    const doc = await RateLimit.collection.findOneAndUpdate(
      { key: `${name}:${clientIp(req)}` },
      [{
        $set: {
          count: { $cond: [expired, 1, { $add: ['$count', 1] }] },
          expiresAt: { $cond: [expired, new Date(now.getTime() + windowMs), '$expiresAt'] },
        },
      }],
      { upsert: true, returnDocument: 'after' },
    )
    if (doc.count > max) {
      res.set('Retry-After', String(Math.ceil((doc.expiresAt - now) / 1000)))
      return fail(res, 429, 'Too many attempts. Please wait a few minutes and try again.', 'RATE_LIMITED')
    }
    next()
  }
}
