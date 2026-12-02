import express from 'express'
import { connectDB } from './config/db.js'
import authRouter from './routes/auth.js'
import prospectsRouter from './routes/prospects.js'
import enquiriesRouter from './routes/enquiries.js'
import { requireAuth, requireRole } from './middleware/auth.js'
import { STAFF_ROLES } from './models/User.js'
import { ok, fail } from './utils/respond.js'

const app = express()
app.disable('x-powered-by') // don't advertise the server stack
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => ok(res, { status: 'ok' }))

// Routes below need the database; connect lazily so /api/health works even without the database
app.use('/api', async (req, res, next) => {
  await connectDB()
  next()
})
app.use('/api/auth', authRouter)
app.use('/api/enquiries', enquiriesRouter) // POST is public (the form); everything else is staff-only
app.use('/api/prospects', requireAuth, requireRole(...STAFF_ROLES), prospectsRouter) // staff only

app.use('/api', (req, res) => fail(res, 404, 'Not found', 'NOT_FOUND'))

// Express 5 forwards errors from async routes here
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return fail(res, 400, 'Invalid input', 'VALIDATION_ERROR')
  }
  if (err.code === 11000) return fail(res, 409, 'This record already exists', 'DUPLICATE')
  // Errors from express.json(): malformed JSON (400) or body too large (413)
  if (err.status >= 400 && err.status < 500) {
    return fail(res, err.status, err.status === 413 ? 'Request is too large' : 'Invalid request body', 'BAD_REQUEST')
  }
  console.error(err)
  fail(res, 500, 'Server error', 'SERVER_ERROR')
})

export default app
