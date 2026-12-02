import mongoose from 'mongoose'

// Allowed values. The labels people see live in client/src/enquiryOptions.js;
// a test checks that both files list the same values.
export const COMPANY_TYPES = ['restaurant', 'retail', 'healthcare', 'education', 'real-estate', 'saas', 'agency', 'nonprofit', 'other']
export const PROJECT_TYPES = ['new-website', 'redesign', 'tech-upgrade', 'ecommerce', 'seo-performance', 'maintenance', 'other']
export const FEATURES = ['contact-form', 'booking', 'payments', 'blog', 'multi-language', 'login-area']
export const BUDGETS = ['under-50k', '50k-1l', '1l-3l', '3l-5l', '5l-plus', 'not-sure']
export const TIMELINES = ['asap', '1-3-months', '3-6-months', 'flexible']
export const SOURCES = ['google', 'social-media', 'referral', 'other']
export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Proposal sent', 'Won', 'Lost']
// These project types are about a site that already exists, so its address is required
export const NEEDS_CURRENT_SITE = ['redesign', 'tech-upgrade', 'seo-performance', 'maintenance']

const enquirySchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true }, // e.g. "ENQ-1001", shown to the client
    // Step 1: about the client
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    companyType: { type: String, required: true, enum: COMPANY_TYPES },
    country: { type: String, trim: true, maxlength: 60, default: '' },
    // Step 2: what they need
    projectType: { type: String, required: true, enum: PROJECT_TYPES },
    currentWebsite: { type: String, default: '' },
    referenceSites: { type: [String], default: [] },
    features: { type: [{ type: String, enum: FEATURES }], default: [] },
    // Step 3: budget, timeline, details
    budget: { type: String, required: true, enum: BUDGETS },
    timeline: { type: String, required: true, enum: TIMELINES },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    source: { type: String, enum: [...SOURCES, ''], default: '' },
    consentAt: { type: Date, required: true }, // when the client agreed to be contacted
    // Internal (admin side): never shown to the client
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'New' },
    dealValue: { type: Number, min: 0, default: null }, // agreed project price in ₹, set when Won
    cost: { type: Number, min: 0, default: null }, // what delivering the project costs you in ₹ (profit = dealValue - cost)
    wonAt: { type: Date, default: null }, // when it was marked Won: revenue is counted in that month
    notes: {
      type: [
        new mongoose.Schema(
          {
            text: { type: String, required: true, trim: true, maxlength: 2000 },
            author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
            authorName: { type: String, required: true }, // kept so the note still shows a name if the user is removed
          },
          { timestamps: { createdAt: true, updatedAt: false } },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
)

enquirySchema.index({ createdAt: -1 })
enquirySchema.index({ status: 1, createdAt: -1 })
enquirySchema.index({ status: 1, wonAt: -1 })

export default mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema)
