// Run with: npm test
import { app, User, RateLimit, createUser, cleanupTestUsers, client, check } from './helpers.mjs'

await RateLimit.deleteMany({}) // fresh rate-limit counters
const server = app.listen(5056)
const call = client(5056)
const login = async (email, password = 'secret123') => call('POST', '/auth/login', { email, password })

try {
  const adminEmail = await createUser('admin', 'admin')
  const teamEmail = await createUser('team', 'team')
  const noRoleEmail = await createUser('norole', undefined)

  // Signup is closed
  check('public signup route is gone → 404', (await call('POST', '/auth/signup', { name: 'X', email: 'x@example.com', password: 'secret123' })).status, 404)

  // Validation: bad input gives 400, never 500
  check('login with object email (NoSQL injection shape) → 400', (await call('POST', '/auth/login', { email: { $gt: '' }, password: 'x' })).status, 400)
  check('malformed JSON → 400', (await call('POST', '/auth/login', null, { raw: '{bad json' })).status, 400)
  const missing = await call('POST', '/auth/login', { email: adminEmail })
  check('missing password → 400 with { error: { message, code } }', [missing.status, missing.json.error.code], [400, 'VALIDATION_ERROR'])

  // Login and session
  check('wrong password → 401', (await login(adminEmail, 'wrongpass')).status, 401)
  const admin = await login(adminEmail)
  check('correct login → 200 with cookie', admin.status === 200 && !!admin.cookie, true)
  const me = await call('GET', '/auth/me', null, { cookie: admin.cookie })
  check('/me returns the role', me.json.data.role, 'admin')
  check('/me never returns the password', 'password' in me.json.data, false)
  check('/me without cookie → 401', (await call('GET', '/auth/me')).status, 401)
  const stored = await User.findOne({ email: adminEmail }).select('+password')
  check('password is stored as a bcrypt hash', stored.password.startsWith('$2'), true)

  // Roles: only staff (admin, team) can use the admin APIs
  const team = await login(teamEmail)
  const noRole = await login(noRoleEmail)
  check('account without role can log in', noRole.status, 200)
  check('/me shows role null for it', (await call('GET', '/auth/me', null, { cookie: noRole.cookie })).json.data.role, null)
  check('admin can use admin APIs → 200', (await call('GET', '/prospects', null, { cookie: admin.cookie })).status, 200)
  check('team can use admin APIs → 200', (await call('GET', '/prospects', null, { cookie: team.cookie })).status, 200)
  const denied = await call('GET', '/prospects', null, { cookie: noRole.cookie })
  check('account without role → 403 FORBIDDEN', [denied.status, denied.json.error.code], [403, 'FORBIDDEN'])
  await User.updateOne({ email: teamEmail }, { $unset: { role: 1 } })
  check('removing a role takes effect immediately → 403', (await call('GET', '/prospects', null, { cookie: team.cookie })).status, 403)

  // Removed routes
  check('old public notes API is gone → 404', (await call('GET', '/notes')).status, 404)

  // Rate limit: 10 logins per 15 minutes per IP. Keep trying until blocked, then confirm it was attempt 11.
  let last
  for (let i = 0; i < 15 && last?.status !== 429; i++) last = await login(adminEmail, 'wrongpass')
  check('login gets blocked → 429 RATE_LIMITED', [last.status, last.json.error.code], [429, 'RATE_LIMITED'])
  check('blocked exactly on attempt 11', (await RateLimit.findOne({ key: /^login:/ })).count, 11)

  console.log('ALL AUTH TESTS PASSED')
} finally {
  await cleanupTestUsers()
  server.close()
}
process.exit(0)
