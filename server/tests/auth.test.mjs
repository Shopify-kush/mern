// Run with: npm test  (uses your real database; creates a temporary user and deletes it)
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const assert = (await import('node:assert')).default
const s = app.listen(5056)
const B = 'http://localhost:5056/api/auth'
const call = async (p, body, cookie) => {
  const r = await fetch(B + p, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) })
  return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
}
const email = `test_${Date.now()}@example.com`
try {
  const su = await call('/signup', { name: 'Test', email, password: 'secret123' }); console.log('signup', su.status, su.data.name); assert.equal(su.status, 201); assert.equal(su.cookie, undefined, 'signup must not log the user in')
  const dup = await call('/signup', { name: 'Test', email, password: 'secret123' }); console.log('duplicate signup', dup.status, dup.data.message); assert.equal(dup.status, 409)
  const short = await call('/signup', { name: 'T', email: 'x' + email, password: '123' }); console.log('short password', short.status); assert.equal(short.status, 400)
  const bad = await call('/login', { email, password: 'wrongpass' }); console.log('wrong password', bad.status, bad.data.message); assert.equal(bad.status, 401)
  const ok = await call('/login', { email, password: 'secret123' }); console.log('login', ok.status, 'cookie set:', !!ok.cookie); assert.equal(ok.status, 200)
  const me = await call('/me', null, ok.cookie); console.log('me with cookie', me.status, me.data.email === email); assert.equal(me.status, 200)
  const anon = await call('/me'); console.log('me without cookie', anon.status); assert.equal(anon.status, 401)
  const stored = await User.findOne({ email }).select('+password')
  console.log('stored password is a bcrypt hash:', stored.password.startsWith('$2'), '| plain text stored:', stored.password === 'secret123')
  assert.ok(!('password' in me.data))
  console.log('ALL AUTH TESTS PASSED')
} finally {
  await User.deleteOne({ email }); s.close(); process.exit(0)
}
