// Run with: npm test
// Uses the database named in MONGODB_DB and refuses to run against anything that isn't a dev/test database.
import assert from 'node:assert'

if (!/_(dev|test)$/.test(process.env.MONGODB_DB ?? '')) {
  throw new Error(`Refusing to run tests against database "${process.env.MONGODB_DB}". Use a *_dev or *_test database.`)
}

const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const { default: RateLimit } = await import('../src/models/RateLimit.js')
const { connectDB } = await import('../src/config/db.js')

await connectDB()
await RateLimit.deleteMany({}) // start every run with fresh rate-limit counters

const server = app.listen(5056)
const B = 'http://localhost:5056/api'
const call = async (path, body, { cookie, raw } = {}) => {
  const r = await fetch(B + path, {
    method: body !== undefined || raw ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  })
  return { status: r.status, json: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
}
const check = (label, actual, expected) => {
  assert.equal(actual, expected, label)
  console.log('✓', label)
}

const email = `test_${Date.now()}@example.com`
try {
  // Signup
  const su = await call('/auth/signup', { name: 'Test', email, password: 'secret123' })
  check('signup → 201', su.status, 201)
  check('signup response uses { data }', su.json.data.email, email)
  check('signup does not log the user in', su.cookie, undefined)
  check('duplicate signup → 409', (await call('/auth/signup', { name: 'Test', email, password: 'secret123' })).status, 409)

  // Validation: bad input must give 400, never 500
  const bad = await call('/auth/signup', { name: 'T', email: 'x' + email, password: '123' })
  check('short password → 400', bad.status, 400)
  check('error response uses { error: { message, code } }', bad.json.error.code, 'VALIDATION_ERROR')
  check('name over 60 chars → 400', (await call('/auth/signup', { name: 'x'.repeat(61), email: 'y' + email, password: 'secret123' })).status, 400)

  // Login (run before the rate-limit test below uses up the login allowance)
  check('login with object email (NoSQL injection shape) → 400', (await call('/auth/login', { email: { $gt: '' }, password: 'x' })).status, 400)
  check('malformed JSON → 400', (await call('/auth/login', undefined, { raw: '{bad json' })).status, 400)
  check('wrong password → 401', (await call('/auth/login', { email, password: 'wrongpass' })).status, 401)
  const login = await call('/auth/login', { email, password: 'secret123' })
  check('correct login → 200 with cookie', login.status === 200 && !!login.cookie, true)

  // Session
  const me = await call('/auth/me', undefined, { cookie: login.cookie })
  check('/me with cookie → 200', me.status, 200)
  check('/me never returns the password', 'password' in me.json.data, false)
  check('/me without cookie → 401', (await call('/auth/me')).status, 401)
  const stored = await User.findOne({ email }).select('+password')
  check('password is stored as a bcrypt hash', stored.password.startsWith('$2'), true)

  // Removed / unknown routes
  check('old public notes API is gone → 404', (await call('/notes')).status, 404)

  // Rate limits (5 signups per hour, 10 logins per 15 minutes, per IP)
  const signupStatuses = []
  for (let i = 0; i < 2; i++) signupStatuses.push((await call('/auth/signup', { name: 'R', email: `rl${i}${email}`, password: 'short' })).status)
  check('6th signup attempt in an hour → 429', signupStatuses.at(-1), 429)
  let last
  for (let i = 0; i < 8; i++) last = await call('/auth/login', { email, password: 'wrongpass' })
  check('11th login attempt in 15 minutes → 429', last.status, 429)
  check('rate-limit error code', last.json.error.code, 'RATE_LIMITED')

  console.log('ALL AUTH TESTS PASSED')
} finally {
  // A RegExp object, not {$regex}: sanitizeFilter (rightly) rejects $-operators in filters
  await User.deleteMany({ email: new RegExp(`${email.replace(/[.]/g, '\\.')}$`) })
  await RateLimit.deleteMany({})
  server.close()
  process.exit(process.exitCode ?? 0)
}
