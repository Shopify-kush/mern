// Local development only. On Vercel, api/index.js imports app.js directly.
import app from './app.js'

// Not 5000: macOS AirPlay Receiver already uses that port
const PORT = process.env.PORT || 5001
app.listen(PORT, (err) => {
  // Express 5 passes startup errors (e.g. port already in use) to this callback
  if (err) {
    console.error(`Could not start API on port ${PORT}: ${err.message}`)
    process.exit(1)
  }
  console.log(`API running on http://localhost:${PORT}`)
})
