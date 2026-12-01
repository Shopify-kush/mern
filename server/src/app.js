import express from 'express'
import { connectDB } from './config/db.js'
import notesRouter from './routes/notes.js'
import authRouter from './routes/auth.js'

const app = express()
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ message: 'API is running' }))

// Routes below need the database; connect lazily so /api/health works even without MONGODB_URI
app.use('/api', async (req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (err) {
    next(err)
  }
})
app.use('/api/notes', notesRouter)
app.use('/api/auth', authRouter)

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ message: 'Server error' })
})

export default app
