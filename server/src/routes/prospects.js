import { Router } from 'express'
import mongoose from 'mongoose'
import Prospect, { STATUSES } from '../models/Prospect.js'
import { ok, fail } from '../utils/respond.js'
import { str, normalizeWebsite, escapeRegex } from '../utils/validate.js'

// Every route here runs after requireAuth (see app.js), so req.userId is always the logged-in user.
// Every query includes { owner: req.userId }: that single filter is what keeps users' data separate.
const router = Router()

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  name: { name: 1, _id: 1 },
}

// Validates the request body. partial = true (for updates) means fields that weren't sent are left alone.
// Returns { data } with clean values, or { error } with a message for the user.
function readProspect(body, partial) {
  const data = {}
  const sent = (key) => body?.[key] !== undefined

  if (!partial || sent('name')) {
    const name = str(body?.name)
    if (!name) return { error: 'Business name is required' }
    if (name.length > 100) return { error: 'Business name must be at most 100 characters' }
    data.name = name
  }
  if (!partial || sent('website')) {
    const site = normalizeWebsite(body?.website)
    if (!site) return { error: 'Enter a valid website address, for example example.com' }
    Object.assign(data, site) // sets both website and domain
  }
  for (const key of ['country', 'industry']) {
    if (sent(key)) {
      const value = str(body[key])
      if (value.length > 60) return { error: `${key[0].toUpperCase() + key.slice(1)} must be at most 60 characters` }
      data[key] = value
    }
  }
  if (sent('status')) {
    if (!STATUSES.includes(body.status)) return { error: `Status must be one of: ${STATUSES.join(', ')}` }
    data.status = body.status
  }
  return { data }
}

const duplicate = (res) => fail(res, 409, 'You already have a prospect with this website', 'DUPLICATE_PROSPECT')

// CREATE: POST /api/prospects
router.post('/', async (req, res) => {
  const { data, error } = readProspect(req.body, false)
  if (error) return fail(res, 400, error, 'VALIDATION_ERROR')
  try {
    const prospect = await Prospect.create({ ...data, owner: req.userId })
    ok(res, prospect, 201)
  } catch (err) {
    if (err.code === 11000) return duplicate(res) // unique index { owner, domain }
    throw err
  }
})

// READ: GET /api/prospects?q=search&status=Qualified&sort=newest&page=1&limit=10
router.get('/', async (req, res) => {
  const filter = { owner: req.userId }
  const q = str(req.query.q).slice(0, 100)
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i') // escaped, so user input can't become a regex attack
    filter.$or = [{ name: pattern }, { domain: pattern }]
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status

  const sort = SORTS[req.query.sort] ?? SORTS.newest
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10))
  const page = Math.max(1, parseInt(req.query.page) || 1)

  const [items, total] = await Promise.all([
    Prospect.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Prospect.countDocuments(filter),
  ])
  ok(res, { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) })
})

// STATS: GET /api/prospects/stats → { total, byStatus: { New: 3, Qualified: 1, ... } }
// One grouped query instead of one request per status (the dashboard uses this).
router.get('/stats', async (req, res) => {
  const owner = mongoose.Types.ObjectId.createFromHexString(req.userId) // aggregate() doesn't auto-convert ids
  const groups = await Prospect.aggregate([{ $match: { owner } }, { $group: { _id: '$status', count: { $sum: 1 } } }])
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, groups.find((g) => g._id === s)?.count ?? 0]))
  ok(res, { total: groups.reduce((sum, g) => sum + g.count, 0), byStatus })
})

// UPDATE: PATCH /api/prospects/:id   (send only the fields you want to change)
router.patch('/:id', async (req, res) => {
  const { data, error } = readProspect(req.body, true)
  if (error) return fail(res, 400, error, 'VALIDATION_ERROR')
  if (Object.keys(data).length === 0) return fail(res, 400, 'Nothing to update', 'VALIDATION_ERROR')
  try {
    const prospect = await Prospect.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId }, // someone else's id simply isn't found
      data,
      { returnDocument: 'after', runValidators: true },
    )
    if (!prospect) return fail(res, 404, 'Prospect not found', 'NOT_FOUND')
    ok(res, prospect)
  } catch (err) {
    if (err.code === 11000) return duplicate(res)
    throw err
  }
})

// DELETE: DELETE /api/prospects/:id
router.delete('/:id', async (req, res) => {
  const result = await Prospect.deleteOne({ _id: req.params.id, owner: req.userId })
  if (result.deletedCount === 0) return fail(res, 404, 'Prospect not found', 'NOT_FOUND')
  ok(res, { deleted: true })
})

export default router
