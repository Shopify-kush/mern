import { Router } from 'express'
import mongoose from 'mongoose'
import Enquiry, {
  COMPANY_TYPES, PROJECT_TYPES, FEATURES, BUDGETS, TIMELINES, SOURCES, NEEDS_CURRENT_SITE, ENQUIRY_STATUSES,
} from '../models/Enquiry.js'
import { STAFF_ROLES } from '../models/User.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { nextSeq } from '../models/Counter.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { ok, fail } from '../utils/respond.js'
import { str, normalizeWebsite, escapeRegex } from '../utils/validate.js'

const router = Router()

// Validates the public form. Returns { data } with clean values, or { error } with a message for the client.
// Every field is checked here because anyone on the internet can send anything to this endpoint.
export function readEnquiry(body) {
  const b = body ?? {}
  const text = (key, max, label, required) => {
    const value = str(b[key])
    if (required && !value) throw new Error(`${label} is required`)
    if (value.length > max) throw new Error(`${label} must be at most ${max} characters`)
    return value
  }
  const choice = (key, allowed, label) => {
    if (!allowed.includes(b[key])) throw new Error(`Please choose ${label}`)
    return b[key]
  }
  const site = (value, label) => {
    const normalized = normalizeWebsite(value)
    if (!normalized) throw new Error(`${label} is not a valid website address`)
    return normalized.website
  }

  try {
    const data = {
      name: text('name', 80, 'Your name', true),
      email: text('email', 254, 'Email', true).toLowerCase(),
      phone: text('phone', 30, 'Phone'),
      company: text('company', 100, 'Company name', true),
      companyType: choice('companyType', COMPANY_TYPES, 'your type of business'),
      country: text('country', 60, 'Country'),
      projectType: choice('projectType', PROJECT_TYPES, 'what you need'),
      budget: choice('budget', BUDGETS, 'a budget range'),
      timeline: choice('timeline', TIMELINES, 'a timeline'),
      description: text('description', 3000, 'Project description', true),
      source: b.source ? choice('source', SOURCES, 'how you found us') : '',
    }
    if (!/^\S+@\S+\.\S+$/.test(data.email)) throw new Error('Enter a valid email address')
    if (data.phone && !/^\+?[\d\s()-]{6,30}$/.test(data.phone)) throw new Error('Enter a valid phone number')
    if (data.description.length < 20) throw new Error('Please describe your project in at least 20 characters')

    const current = str(b.currentWebsite)
    if (NEEDS_CURRENT_SITE.includes(data.projectType) && !current) throw new Error('Please enter your current website address')
    data.currentWebsite = current ? site(current, 'Current website') : ''

    const refs = Array.isArray(b.referenceSites) ? b.referenceSites.map(str).filter(Boolean) : []
    if (refs.length > 3) throw new Error('You can add up to 3 reference websites')
    data.referenceSites = refs.map((r, i) => site(r, `Reference website ${i + 1}`))

    const features = Array.isArray(b.features) ? b.features : []
    if (!features.every((f) => FEATURES.includes(f))) throw new Error('Unknown feature selected')
    data.features = [...new Set(features)]

    if (b.consent !== true) throw new Error('Please agree to be contacted about your project')
    return { data }
  } catch (err) {
    return { error: err.message }
  }
}

// CREATE (public): POST /api/enquiries
router.post('/', rateLimit({ name: 'enquiry', max: 10, windowMs: 60 * 60 * 1000 }), async (req, res) => {
  // Honeypot: a hidden field people never see. Bots fill in every field, so if it has a value we
  // pretend it worked (so the bot doesn't adapt) but save nothing.
  if (str(req.body?.companyWebsite)) return ok(res, { reference: null }, 201)

  const { data, error } = readEnquiry(req.body)
  if (error) return fail(res, 400, error, 'VALIDATION_ERROR')

  const reference = `ENQ-${1000 + (await nextSeq('enquiry'))}`
  await Enquiry.create({ ...data, reference, consentAt: new Date() })
  ok(res, { reference }, 201) // only the reference goes back; the client already knows what they sent
})

// ---------------------------------------------------------------------------
// Staff-only routes (admin panel). Everything below needs a logged-in admin or team member.
// ---------------------------------------------------------------------------
const staff = [requireAuth, requireRole(...STAFF_ROLES)]
const MAX_NOTES = 200

// Enquiries are addressed by their reference ("ENQ-1001"), which is also what appears in admin URLs
async function findByReference(req, res) {
  const reference = String(req.params.reference).toUpperCase()
  if (!/^ENQ-\d{1,9}$/.test(reference)) {
    fail(res, 400, 'Invalid reference number', 'VALIDATION_ERROR')
    return null
  }
  const enquiry = await Enquiry.findOne({ reference })
  if (!enquiry) fail(res, 404, 'Enquiry not found', 'NOT_FOUND')
  return enquiry
}

// STATS: GET /api/enquiries/stats → { total, newThisWeek, byStatus: { New: 3, ... } }
router.get('/stats', staff, async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const [groups, newThisWeek] = await Promise.all([
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    // trusted(): our own operator. sanitizeFilter would otherwise neutralise it like user input.
    Enquiry.countDocuments({ createdAt: mongoose.trusted({ $gte: weekAgo }) }),
  ])
  const byStatus = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, groups.find((g) => g._id === s)?.count ?? 0]))
  ok(res, { total: groups.reduce((sum, g) => sum + g.count, 0), newThisWeek, byStatus })
})

// LIST: GET /api/enquiries?q=&status=&projectType=&sort=newest|oldest&page=1&limit=10
router.get('/', staff, async (req, res) => {
  const filter = {}
  const q = str(req.query.q).slice(0, 100)
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i')
    filter.$or = [{ reference: pattern }, { name: pattern }, { company: pattern }, { email: pattern }]
  }
  if (ENQUIRY_STATUSES.includes(req.query.status)) filter.status = req.query.status
  if (PROJECT_TYPES.includes(req.query.projectType)) filter.projectType = req.query.projectType

  const sort = req.query.sort === 'oldest' ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 }
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10))
  const page = Math.max(1, parseInt(req.query.page) || 1)

  const [items, total] = await Promise.all([
    Enquiry.find(filter)
      .select('reference name company email projectType budget timeline status createdAt') // list view only
      .sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ])
  ok(res, { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) })
})

// DETAIL: GET /api/enquiries/ENQ-1001
router.get('/:reference', staff, async (req, res) => {
  const enquiry = await findByReference(req, res)
  if (enquiry) ok(res, enquiry)
})

// UPDATE STATUS / DEAL VALUE: PATCH /api/enquiries/ENQ-1001  { status?, dealValue? }
router.patch('/:reference', staff, async (req, res) => {
  const { status, dealValue } = req.body ?? {}
  if (status === undefined && dealValue === undefined) return fail(res, 400, 'Nothing to update', 'VALIDATION_ERROR')
  if (status !== undefined && !ENQUIRY_STATUSES.includes(status)) {
    return fail(res, 400, `Status must be one of: ${ENQUIRY_STATUSES.join(', ')}`, 'VALIDATION_ERROR')
  }
  // null clears it; otherwise a whole number of rupees up to ₹100 crore
  if (dealValue !== undefined && dealValue !== null && !(Number.isInteger(dealValue) && dealValue >= 0 && dealValue <= 1e9)) {
    return fail(res, 400, 'Deal value must be a whole number of rupees', 'VALIDATION_ERROR')
  }
  const enquiry = await findByReference(req, res)
  if (!enquiry) return
  if (status !== undefined) enquiry.status = status
  if (dealValue !== undefined) enquiry.dealValue = dealValue
  await enquiry.save()
  ok(res, enquiry)
})

// ADD NOTE: POST /api/enquiries/ENQ-1001/notes  { text }
router.post('/:reference/notes', staff, async (req, res) => {
  const text = str(req.body?.text)
  if (!text) return fail(res, 400, 'Note text is required', 'VALIDATION_ERROR')
  if (text.length > 2000) return fail(res, 400, 'Notes can be at most 2000 characters', 'VALIDATION_ERROR')
  const enquiry = await findByReference(req, res)
  if (!enquiry) return
  if (enquiry.notes.length >= MAX_NOTES) return fail(res, 400, 'This enquiry has reached the note limit', 'VALIDATION_ERROR')
  enquiry.notes.push({ text, author: req.user._id, authorName: req.user.name })
  await enquiry.save()
  ok(res, enquiry, 201)
})

// DELETE (admins only): DELETE /api/enquiries/ENQ-1001. For spam, or when a client asks for their data to be removed.
router.delete('/:reference', requireAuth, requireRole('admin'), async (req, res) => {
  const enquiry = await findByReference(req, res)
  if (!enquiry) return
  await enquiry.deleteOne()
  ok(res, { deleted: true })
})

export default router
