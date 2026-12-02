import mongoose from 'mongoose'

// Strips $-operators from query filters, so input like {"$gt": ""} can never become a query operator
mongoose.set('sanitizeFilter', true)

// Cache the connection promise so concurrent requests on a cold Vercel instance share one connection
let connecting = null

export function connectDB() {
  const { MONGODB_URI, MONGODB_DB } = process.env
  if (!MONGODB_URI || !MONGODB_DB) throw new Error('MONGODB_URI and MONGODB_DB must be set')
  connecting ??= mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB }).catch((err) => {
    connecting = null // allow a retry on the next request
    throw err
  })
  return connecting
}
