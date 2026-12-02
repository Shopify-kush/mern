// Run with: npm test   (dev/test database only; creates two temporary users and deletes everything afterwards)
import assert from 'node:assert'
import { normalizeWebsite } from '../src/utils/validate.js'

if (!/_(dev|test)$/.test(process.env.MONGODB_DB ?? '')) {
  throw new Error(`Refusing to run tests against database "${process.env.MONGODB_DB}". Use a *_dev or *_test database.`)
}

const check = (label, actual, expected) => {
  assert.deepEqual(actual, expected, label)
  console.log('✓', label)
}

// --- Unit checks: website cleanup ---
check('adds https:// and strips www', normalizeWebsite('www.Example.com'), { website: 'https://www.example.com/', domain: 'example.com' })
check('keeps path of a full URL', normalizeWebsite('http://shop.example.co.uk/about')?.domain, 'shop.example.co.uk')
for (const bad of ['', 'localhost', '127.0.0.1', 'http://[::1]/', 'javascript:alert(1)', 'not a url', 'https://user:pass@example.com', { $gt: '' }]) {
  check(`rejects ${JSON.stringify(bad)}`, normalizeWebsite(bad), null)
}

// --- API checks ---
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const { default: Prospect } = await import('../src/models/Prospect.js')
const { default: RateLimit } = await import('../src/models/RateLimit.js')
const { connectDB } = await import('../src/config/db.js')
await connectDB()
await Prospect.syncIndexes() // make sure the unique { owner, domain } index exists before testing duplicates
await RateLimit.deleteMany({})

const server = app.listen(5058)
const B = 'http://localhost:5058/api'
const call = async (method, path, body, cookie) => {
  const r = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  })
  return { status: r.status, json: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
}
async function makeUser(tag) {
  const email = `test_${tag}_${Date.now()}@example.com`
  await call('POST', '/auth/signup', { name: tag, email, password: 'secret123' })
  return (await call('POST', '/auth/login', { email, password: 'secret123' })).cookie
}

try {
  const alice = await makeUser('alice')
  const bob = await makeUser('bob')

  check('list without login → 401', (await call('GET', '/prospects')).status, 401)

  // CREATE
  const created = await call('POST', '/prospects', { name: 'Acme Bakery', website: 'www.AcmeBakery.com', country: 'India', industry: 'Food' }, alice)
  check('create → 201', created.status, 201)
  check('create cleans the domain', created.json.data.domain, 'acmebakery.com')
  check('new prospect starts as New', created.json.data.status, 'New')
  const id = created.json.data._id
  check('same website again (different spelling) → 409', (await call('POST', '/prospects', { name: 'Dup', website: 'https://acmebakery.com/menu' }, alice)).status, 409)
  check('another user may save the same website → 201', (await call('POST', '/prospects', { name: 'Acme (Bob)', website: 'acmebakery.com' }, bob)).status, 201)
  check('missing name → 400', (await call('POST', '/prospects', { website: 'x.com' }, alice)).status, 400)
  check('bad website → 400', (await call('POST', '/prospects', { name: 'X', website: 'localhost' }, alice)).status, 400)
  check('invalid status → 400', (await call('POST', '/prospects', { name: 'X', website: 'x-site.com', status: 'Maybe' }, alice)).status, 400)
  for (const [name, website, status] of [['Zen Yoga', 'zenyoga.in', 'Qualified'], ['Blue Dental', 'bluedental.com', 'Contacted'], ['Metro Gym', 'metrogym.com', 'Qualified']]) {
    await call('POST', '/prospects', { name, website, status }, alice)
  }

  // READ
  const all = await call('GET', '/prospects', null, alice)
  check('alice sees only her 4 prospects', all.json.data.total, 4)
  check('newest first by default', all.json.data.items[0].name, 'Metro Gym')
  check('search by name', (await call('GET', '/prospects?q=yoga', null, alice)).json.data.items.map((p) => p.name), ['Zen Yoga'])
  check('search by domain', (await call('GET', '/prospects?q=bluedental', null, alice)).json.data.total, 1)
  check('regex characters in search are safe', (await call('GET', '/prospects?q=(.*', null, alice)).status, 200)
  check('filter by status', (await call('GET', '/prospects?status=Qualified', null, alice)).json.data.total, 2)
  check('sort by name', (await call('GET', '/prospects?sort=name', null, alice)).json.data.items[0].name, 'Acme Bakery')
  const page2 = (await call('GET', '/prospects?limit=3&page=2', null, alice)).json.data
  check('pagination: page 2 of 2 has 1 item', [page2.pages, page2.items.length], [2, 1])
  check('bob sees only his own prospect', (await call('GET', '/prospects', null, bob)).json.data.total, 1)

  // UPDATE
  const upd = await call('PATCH', `/prospects/${id}`, { status: 'Contacted', industry: 'Bakery' }, alice)
  check('update status and industry → 200', [upd.status, upd.json.data.status, upd.json.data.industry], [200, 'Contacted', 'Bakery'])
  check('update only changes sent fields', upd.json.data.name, 'Acme Bakery')
  check('update to a duplicate website → 409', (await call('PATCH', `/prospects/${id}`, { website: 'zenyoga.in' }, alice)).status, 409)
  check('empty update → 400', (await call('PATCH', `/prospects/${id}`, {}, alice)).status, 400)
  check('invalid id → 400', (await call('PATCH', '/prospects/not-an-id', { status: 'New' }, alice)).status, 400)
  check("bob can't update alice's prospect → 404", (await call('PATCH', `/prospects/${id}`, { status: 'Rejected' }, bob)).status, 404)

  // DELETE
  check("bob can't delete alice's prospect → 404", (await call('DELETE', `/prospects/${id}`, null, bob)).status, 404)
  check('delete → 200', (await call('DELETE', `/prospects/${id}`, null, alice)).status, 200)
  check('delete again → 404', (await call('DELETE', `/prospects/${id}`, null, alice)).status, 404)
  check('alice now has 3 prospects', (await call('GET', '/prospects', null, alice)).json.data.total, 3)

  console.log('ALL PROSPECT TESTS PASSED')
} finally {
  const users = await User.find({ email: new RegExp(`^test_(alice|bob)_\\d+@example\\.com$`) })
  // One by one, because sanitizeFilter (rightly) neutralises operators like $in in filters
  for (const u of users) {
    await Prospect.deleteMany({ owner: u._id })
    await u.deleteOne()
  }
  await RateLimit.deleteMany({})
  server.close()
  process.exit(process.exitCode ?? 0)
}
