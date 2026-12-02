import { Router } from 'express'
import Enquiry, {
  COMPANY_TYPES, PROJECT_TYPES, FEATURES, BUDGETS, TIMELINES, SOURCES, NEEDS_CURRENT_SITE,
} from '../models/Enquiry.js'
import { nextSeq } from '../models/Counter.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { ok, fail } from '../utils/respond.js'
import { str, normalizeWebsite } from '../utils/validate.js'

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

export default router
