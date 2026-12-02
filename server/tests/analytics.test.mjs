// Run with: npm test
import { app, client, check, createUser, cleanupTestUsers, RateLimit } from './helpers.mjs'
const { default: Enquiry } = await import('../src/models/Enquiry.js')
const { bucketStart } = await import('../src/routes/enquiries.js')

// --- Unit checks: grouping dates in India time (IST = UTC+5:30) ---
check('month: 31 Mar 20:00 UTC is 1 Apr in India → April bucket', bucketStart(new Date('2026-03-31T20:00:00Z'), 'month').toISOString(), '2026-03-31T18:30:00.000Z')
check('month: 31 Mar 18:00 UTC is still 31 Mar in India → March bucket', bucketStart(new Date('2026-03-31T18:00:00Z'), 'month').toISOString(), '2026-02-28T18:30:00.000Z')
check('week: starts Monday 00:00 India time', bucketStart(new Date('2026-12-10T10:00:00Z'), 'week').toISOString(), '2026-12-06T18:30:00.000Z')
check('week: Monday 00:30 India time belongs to that Monday', bucketStart(new Date('2026-12-06T19:00:00Z'), 'week').toISOString(), '2026-12-06T18:30:00.000Z')

await RateLimit.deleteMany({})
const server = app.listen(5071)
const call = client(5071)
const email = `test_analytics_${Date.now()}@example.com`
const DAY = 24 * 60 * 60 * 1000
const now = Date.now()
const monthStart = bucketStart(new Date(), 'month')

// Test enquiries with chosen dates (inserted directly so createdAt can be set)
let seq = 0
const doc = (fields) => ({
  reference: `ENQ-9${Date.now() % 100000}${seq++}`, name: 'Test', email, company: 'Test Co', companyType: 'retail',
  projectType: 'ecommerce', budget: '1l-3l', timeline: 'asap', description: 'Analytics test enquiry', consentAt: new Date(),
  referenceSites: [], features: [], notes: [], status: 'New', dealValue: null, cost: null, wonAt: null, updatedAt: new Date(), ...fields,
})
const A = doc({ createdAt: new Date(now - 2 * DAY), status: 'Won', dealValue: 200000, cost: 120000, wonAt: new Date(now - DAY) })
const B = doc({ createdAt: new Date(now - 3 * DAY), status: 'Lost', projectType: 'redesign' })
const C = doc({ createdAt: new Date(now - 40 * DAY), status: 'Won', dealValue: 100000, wonAt: new Date(now - 35 * DAY) }) // no cost recorded
const D = doc({ createdAt: new Date(now - 200 * DAY) })
const E = doc({ createdAt: new Date(monthStart.getTime() + 10 * 60 * 1000) }) // 10 min after midnight IST on the 1st
const F = doc({ createdAt: new Date(monthStart.getTime() - 10 * 60 * 1000) }) // 10 min before → previous month

try {
  const admin = (await call('POST', '/auth/login', { email: await createUser('analytics', 'admin'), password: 'secret123' })).cookie
  const noRole = (await call('POST', '/auth/login', { email: await createUser('analyticsnone', undefined), password: 'secret123' })).cookie
  const get = async (range) => (await call('GET', `/enquiries/analytics?range=${range}`, null, { cookie: admin })).json.data

  check('analytics without login → 401', (await call('GET', '/enquiries/analytics')).status, 401)
  check('analytics for account without role → 403', (await call('GET', '/enquiries/analytics', null, { cookie: noRole })).status, 403)

  // Compare before/after inserting, so other data in the dev database doesn't matter
  const before = { '30d': await get('30d'), '90d': await get('90d'), '12m': await get('12m') }
  await Enquiry.collection.insertMany([A, B, C, D, E, F])
  const after = { '30d': await get('30d'), '90d': await get('90d'), '12m': await get('12m') }
  const delta = (range, pick) => pick(after[range]) - pick(before[range])
  const status = (s) => (d) => d.byStatus.find((x) => x.value === s).count
  const bucket = (date, unit, field) => (d) => d[field === 'enquiries' ? 'overTime' : 'money'].find((b) => new Date(b.start).getTime() === bucketStart(date, unit).getTime())?.[field] ?? 0

  check('30 days: weekly buckets', after['30d'].unit, 'week')
  check('12 months: 12 monthly buckets', [after['12m'].unit, after['12m'].overTime.length], ['month', 12])
  check('30 days counts only recent enquiries (A, B + E if this month started <30 days ago)',
    delta('30d', (d) => d.totals.enquiries), 2 + (now - E.createdAt.getTime() < 30 * DAY ? 1 : 0) + (now - F.createdAt.getTime() < 30 * DAY ? 1 : 0))
  check('30 days: won +1 and lost +1', [delta('30d', status('Won')), delta('30d', status('Lost'))], [1, 1])
  check('30 days: revenue counts the deal won 1 day ago', delta('30d', (d) => d.totals.revenue), 200000)
  check('30 days: profit = deal value − cost', delta('30d', (d) => d.totals.profit), 80000)
  check('90 days: both won deals count', delta('90d', (d) => d.totals.revenue), 300000)
  check('90 days: warns about the won deal with no cost', delta('90d', (d) => d.totals.wonWithoutCost), 1)
  check('12 months: all six test enquiries count', delta('12m', (d) => d.totals.enquiries), 6)
  const sameWeek = [A, B, C, D, E, F].filter((x) => bucketStart(x.createdAt, 'week').getTime() === bucketStart(A.createdAt, 'week').getTime()).length
  check(`enquiry lands in its week bucket (${sameWeek} test enquiries share that week)`, delta('30d', bucket(A.createdAt, 'week', 'enquiries')), sameWeek)
  check('revenue lands in the week it was won', delta('30d', bucket(A.wonAt, 'week', 'revenue')), 200000)
  check('India time: 00:10 IST on the 1st counts in the new month (database agrees)', delta('12m', bucket(E.createdAt, 'month', 'enquiries')) >= 1, true)
  check('India time: 23:50 IST the night before counts in the old month', delta('12m', bucket(F.createdAt, 'month', 'enquiries')) >= 1, true)
  check('budget keeps its natural order', after['12m'].byBudget.map((b) => b.value).slice(0, 3), ['under-50k', '50k-1l', '1l-3l'])
  const types = after['12m'].byProjectType
  check('project types are ranked biggest first', types.every((t, i) => i === 0 || types[i - 1].count >= t.count), true)

  // wonAt is set when an enquiry is marked Won, and cleared if it moves away
  const ref = D.reference
  const won = await call('PATCH', `/enquiries/${ref}`, { status: 'Won', dealValue: 50000, cost: 30000 }, { cookie: admin })
  check('marking Won records when it was won', [won.status, !!won.json.data.wonAt, won.json.data.cost], [200, true, 30000])
  const lost = await call('PATCH', `/enquiries/${ref}`, { status: 'Lost' }, { cookie: admin })
  check('moving away from Won clears the won date', lost.json.data.wonAt, null)
  check('cost must be whole rupees → 400', (await call('PATCH', `/enquiries/${ref}`, { cost: -5 }, { cookie: admin })).status, 400)
  check('unknown range falls back to 12 months', (await get('forever')).range, '12m')

  console.log('ALL ANALYTICS TESTS PASSED')
} finally {
  await Enquiry.deleteMany({ email })
  await cleanupTestUsers()
  server.close()
}
process.exit(0)
