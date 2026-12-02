// Run with: npm test   (Resend is replaced by a fake, so no real emails are sent)
import { app, client, check, RateLimit } from './helpers.mjs'
const { default: Enquiry } = await import('../src/models/Enquiry.js')
const { notifyNewEnquiry, buildEnquiryEmail } = await import('../src/services/notify.js')

// Fake Resend: record what would be sent, or simulate an outage. Every other request uses the real fetch.
const realFetch = globalThis.fetch
let sent = [], resendMode = 'ok'
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://api.resend.com/')) return realFetch(url, options)
  if (resendMode === 'down') throw new Error('network down')
  if (resendMode === 'slow') return new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new Error('timed out'))))
  sent.push({ headers: options.headers, body: JSON.parse(options.body) })
  return new Response(JSON.stringify(resendMode === 'error' ? { message: 'bad key' } : { id: 'fake' }), { status: resendMode === 'error' ? 401 : 200 })
}

const evil = {
  reference: 'ENQ-1234', name: 'Eve <b>Hacker</b>', email: 'eve@example.com', phone: '', company: 'Bad <script>alert(1)</script> Co',
  companyType: 'retail', projectType: 'redesign', budget: '1l-3l', timeline: 'asap', currentWebsite: 'https://example.com/',
  description: 'Click <a href="https://phish.example">here</a>\nSecond line',
}

// Not configured: does nothing, never throws
delete process.env.RESEND_API_KEY
check('not configured → skipped quietly', await notifyNewEnquiry(evil), { sent: false, reason: 'not configured' })

process.env.RESEND_API_KEY = 'test-key'
process.env.NOTIFY_EMAIL = 'owner@example.com, partner@example.com'
process.env.APP_URL = 'https://keps.example/'
check('sends when configured', await notifyNewEnquiry(evil), { sent: true })
const mail = sent.at(-1)
check('uses the API key', mail.headers.Authorization, 'Bearer test-key')
check('goes to every NOTIFY_EMAIL address', mail.body.to, ['owner@example.com', 'partner@example.com'])
check("replying answers the client", mail.body.reply_to, 'eve@example.com')
check('subject has reference, company and project', mail.body.subject, 'New enquiry ENQ-1234: Bad <script>alert(1)</script> Co · Redesign')
check('client HTML is escaped in the email body', [mail.body.html.includes('<script>'), mail.body.html.includes('&lt;script&gt;'), mail.body.html.includes('<a href="https://phish')], [false, true, false])
check('admin link uses APP_URL, not the request', mail.body.html.includes('href="https://keps.example/admin/enquiries/ENQ-1234"'), true)
check('plain-text version included', mail.body.text.startsWith('New enquiry ENQ-1234'), true)
check('labels instead of codes', buildEnquiryEmail(evil).text.includes('Budget: ₹1 – 3 lakh'), true)

for (const mode of ['error', 'down', 'slow']) {
  resendMode = mode
  const started = Date.now()
  const result = await notifyNewEnquiry(evil)
  check(`Resend ${mode} → reported, not thrown`, result.sent, false)
  if (mode === 'slow') check('gives up after about 5 seconds', Date.now() - started < 6500, true)
}

// Through the real API: the enquiry is saved even when the email fails
await RateLimit.deleteMany({})
const server = app.listen(5072)
const call = client(5072)
const email = `test_notify_${Date.now()}@example.com`
const form = { name: 'Asha', email, company: 'Asha Bakes', companyType: 'restaurant', projectType: 'new-website', budget: 'not-sure', timeline: 'flexible', description: 'We need a website for our new bakery in Rajkot.', consent: true }
try {
  resendMode = 'down'
  const r = await call('POST', '/enquiries', form)
  check('email service down → client still gets 201 and a reference', [r.status, /^ENQ-/.test(r.json.data.reference)], [201, true])
  check('…and the enquiry is saved', await Enquiry.countDocuments({ email }), 1)
  resendMode = 'ok'; sent = []
  const r2 = await call('POST', '/enquiries', form)
  check('email service up → one email per enquiry, with its reference', [sent.length, sent[0]?.body.subject.includes(r2.json.data.reference)], [1, true])
  console.log('ALL NOTIFY TESTS PASSED')
} finally {
  await Enquiry.deleteMany({ email })
  await RateLimit.deleteMany({})
  server.close()
}
process.exit(0)
