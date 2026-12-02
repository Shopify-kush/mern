import mongoose from 'mongoose'

export const STATUSES = ['New', 'Analysing', 'Qualified', 'Contacted', 'Converted', 'Rejected']

const prospectSchema = new mongoose.Schema(
  {
    // Who created it. Every query filters by owner, so users only ever see their own prospects.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    website: { type: String, required: true, trim: true, maxlength: 2048 },
    // Cleaned-up host (e.g. "example.com"), used to detect duplicates
    domain: { type: String, required: true, lowercase: true },
    country: { type: String, trim: true, maxlength: 60, default: '' },
    industry: { type: String, trim: true, maxlength: 60, default: '' },
    status: { type: String, enum: STATUSES, default: 'New' },
  },
  { timestamps: true },
)

// One domain per owner: the database itself blocks duplicates, even if two requests arrive at once
prospectSchema.index({ owner: 1, domain: 1 }, { unique: true })
// Speeds up the default list view (my prospects, newest first)
prospectSchema.index({ owner: 1, createdAt: -1 })

export default mongoose.models.Prospect || mongoose.model('Prospect', prospectSchema)
