// Run with: npm test
import { app, RateLimit, client, check } from './helpers.mjs'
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

  console.log('ALL ENQUIRY TESTS PASSED')
} finally {
  await Enquiry.deleteMany({ email })
  await RateLimit.deleteMany({})
  server_.close()
}
process.exit(0)
