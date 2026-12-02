import mongoose from 'mongoose'

// One document per (limiter, client IP). MongoDB deletes it automatically after expiresAt (TTL index).
const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
})

export default mongoose.models.RateLimit || mongoose.model('RateLimit', rateLimitSchema)
