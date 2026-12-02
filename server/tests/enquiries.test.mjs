// Run with: npm test
import { app, RateLimit, client, check, createUser, cleanupTestUsers } from './helpers.mjs'
const { default: Enquiry, ...server } = await import('../src/models/Enquiry.js')
const ui = await import('../../client/src/enquiryOptions.js')

// The form's choices must match what the server accepts
for (const list of ['COMPANY_TYPES', 'PROJECT_TYPES', 'FEATURES', 'BUDGETS', 'TIMELINES', 'SOURCES']) {
  check(`form options match server: ${list}`, ui[list].map((o) => o.value), server[list])
}
check('form options match server: NEEDS_CURRENT_SITE', ui.NEEDS_CURRENT_SITE, server.NEEDS_CURRENT_SITE)

await Enquiry.syncIndexes()
await RateLimit.deleteMany({})
const server_ = app.listen(5059)
const call = client(5059)
const email = `test_enquiry_${Date.now()}@example.com`
const valid = {
  name: 'Asha Mehta', email, phone: '+91 98765 43210', company: 'Asha Bakes', companyType: 'restaurant', country: 'India',
  projectType: 'redesign', currentWebsite: 'ashabakes.in', referenceSites: ['www.example.com', 'https://example.org/menu'],
  features: ['booking', 'payments'], budget: '1l-3l', timeline: '1-3-months',
  description: 'We need a modern site where customers can order cakes online.', source: 'google', consent: true,
}
const submit = (overrides) => call('POST', '/enquiries', { ...valid, ...overrides })
const expect400 = async (label, overrides) => {
  await RateLimit.deleteMany({}) // so the rate limit doesn't interfere with validation checks
  const r = await submit(overrides)
  check(`${label} → 400`, [r.status, r.json.error?.code], [400, 'VALIDATION_ERROR'])
}

try {
  // A valid enquiry
  const first = await submit({})
  check('valid enquiry → 201 with reference', [first.status, /^ENQ-\d+$/.test(first.json.data.reference)], [201, true])
  const saved = await Enquiry.findOne({ reference: first.json.data.reference }).lean()
  check('saved with status New and consent time', [saved.status, saved.consentAt instanceof Date], ['New', true])
  check('websites are cleaned up', [saved.currentWebsite, saved.referenceSites], ['https://ashabakes.in/', ['https://www.example.com/', 'https://example.org/menu']])
  const second = await submit({ projectType: 'new-website', currentWebsite: '', referenceSites: [] })
  const n = (ref) => Number(ref.split('-')[1])
  check('reference numbers count up', n(second.json.data.reference), n(first.json.data.reference) + 1)
  check('response only returns the reference', Object.keys(second.json.data), ['reference'])

  // Validation (anyone can call this endpoint, so every field is checked)
  await expect400('missing name', { name: '' })
  await expect400('invalid email', { email: 'not-an-email' })
  await expect400('invalid phone', { phone: 'call me maybe' })
  await expect400('unknown company type', { companyType: 'spaceship' })
  await expect400('unknown project type', { projectType: 'magic' })
  await expect400('redesign without current website', { currentWebsite: '' })
  await expect400('current website is localhost', { currentWebsite: 'http://localhost:3000' })
  await expect400('4 reference sites', { referenceSites: ['a.com', 'b.com', 'c.com', 'd.com'] })
  await expect400('reference site is not a URL', { referenceSites: ['javascript:alert(1)'] })
  await expect400('unknown feature', { features: ['teleport'] })
  await expect400('missing budget', { budget: undefined })
  await expect400('description too short', { description: 'Need site' })
  await expect400('description too long', { description: 'x'.repeat(3001) })
  await expect400('no consent', { consent: undefined })
  await expect400('consent as text instead of true', { consent: 'yes' })
  await expect400('object instead of text (injection shape)', { name: { $gt: '' } })

  // Honeypot: looks like success, but nothing is saved
  const before = await Enquiry.countDocuments({ email })
  const bot = await submit({ companyWebsite: 'spam.example.com' })
  check('honeypot filled → 201 but nothing saved', [bot.status, await Enquiry.countDocuments({ email })], [201, before])

  // Rate limit: 10 attempts per hour per IP (successful, failed and honeypot attempts all count)
  await RateLimit.deleteMany({})
  let last
  for (let i = 0; i < 25 && last?.status !== 429; i++) last = await submit({})
  check('too many enquiries from one IP → 429', [last.status, last.json.error.code], [429, 'RATE_LIMITED'])
  check('blocked exactly on attempt 11', (await RateLimit.findOne({ key: /^enquiry:/ })).count, 11)

  // ---------------- Admin panel (staff-only routes) ----------------
  const login = async (role) => (await call('POST', '/auth/login', { email: await createUser(`enq${role ?? 'none'}`, role), password: 'secret123' })).cookie
  const admin = await login('admin'), team = await login('team'), noRole = await login(undefined)
  const ref = first.json.data.reference
  const as = (cookie) => ({ cookie })

  check('list without login → 401', (await call('GET', '/enquiries')).status, 401)
  check('list as account without role → 403', (await call('GET', '/enquiries', null, as(noRole))).status, 403)
  const list = await call('GET', `/enquiries?q=${encodeURIComponent(email)}`, null, as(team))
  check('team can list; search by email finds all test enquiries', [list.status, list.json.data.total], [200, await Enquiry.countDocuments({ email })])
  check('list view leaves out the long fields', ['description' in list.json.data.items[0], 'phone' in list.json.data.items[0]], [false, false])
  check('search by reference', (await call('GET', `/enquiries?q=${ref}`, null, as(team))).json.data.items.map((e) => e.reference), [ref])
  check('filter by project type', (await call('GET', `/enquiries?q=${encodeURIComponent(email)}&projectType=new-website`, null, as(team))).json.data.total, await Enquiry.countDocuments({ email, projectType: 'new-website' }))

  const detail = await call('GET', `/enquiries/${ref.toLowerCase()}`, null, as(team))
  check('detail by reference (any letter case) → full enquiry', [detail.status, detail.json.data.description, detail.json.data.phone], [200, valid.description, valid.phone])
  check('unknown reference → 404', (await call('GET', '/enquiries/ENQ-999999999', null, as(team))).status, 404)
  check('malformed reference → 400', (await call('GET', '/enquiries/hello', null, as(team))).status, 400)

  const statsBefore = (await call('GET', '/enquiries/stats', null, as(team))).json.data
  check('stats include this week and per-status counts', [typeof statsBefore.newThisWeek, typeof statsBefore.byStatus.New], ['number', 'number'])

  check('update status → 200', (await call('PATCH', `/enquiries/${ref}`, { status: 'Contacted' }, as(team))).json.data.status, 'Contacted')
  check('invalid status → 400', (await call('PATCH', `/enquiries/${ref}`, { status: 'Maybe' }, as(team))).status, 400)
  check('deal value must be a whole number → 400', (await call('PATCH', `/enquiries/${ref}`, { dealValue: '50000' }, as(team))).status, 400)
  const won = await call('PATCH', `/enquiries/${ref}`, { status: 'Won', dealValue: 150000 }, as(team))
  check('mark as Won with deal value', [won.json.data.status, won.json.data.dealValue], ['Won', 150000])
  const statsAfter = (await call('GET', '/enquiries/stats', null, as(team))).json.data
  check('stats: Won count went up by 1', statsAfter.byStatus.Won, statsBefore.byStatus.Won + 1)
  check('PATCH as account without role → 403', (await call('PATCH', `/enquiries/${ref}`, { status: 'Lost' }, as(noRole))).status, 403)

  const note = await call('POST', `/enquiries/${ref}/notes`, { text: 'Called the client, sending proposal.' }, as(team))
  check('add note → 201 with author name', [note.status, note.json.data.notes.at(-1).authorName, !!note.json.data.notes.at(-1).createdAt], [201, 'enqteam', true])
  check('empty note → 400', (await call('POST', `/enquiries/${ref}/notes`, { text: '  ' }, as(team))).status, 400)
  check('note too long → 400', (await call('POST', `/enquiries/${ref}/notes`, { text: 'x'.repeat(2001) }, as(team))).status, 400)

  check('team cannot delete → 403', (await call('DELETE', `/enquiries/${ref}`, null, as(team))).status, 403)
  check('admin can delete → 200', (await call('DELETE', `/enquiries/${ref}`, null, as(admin))).status, 200)
  check('deleted enquiry is gone → 404', (await call('GET', `/enquiries/${ref}`, null, as(admin))).status, 404)

  console.log('ALL ENQUIRY TESTS PASSED')
} finally {
  await Enquiry.deleteMany({ email })
  await cleanupTestUsers()
  await RateLimit.deleteMany({})
  server_.close()
}
process.exit(0)
