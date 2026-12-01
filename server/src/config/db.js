import mongoose from 'mongoose'

// Reuse one connection across Vercel serverless invocations instead of reconnecting every request
let connection = null

export async function connectDB() {
  if (connection) return connection
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
  connection = await mongoose.connect(process.env.MONGODB_URI)
  return connection
}
