// Choices shown in the "Start a project" form.
// The values must match server/src/models/Enquiry.js (a server test checks this).
export const COMPANY_TYPES = [
  { value: 'restaurant', label: 'Restaurant / Café' },
  { value: 'retail', label: 'Retail / Shop' },
  { value: 'healthcare', label: 'Healthcare / Clinic' },
  { value: 'education', label: 'Education / Coaching' },
  { value: 'real-estate', label: 'Real estate' },
  { value: 'saas', label: 'Software / SaaS' },
  { value: 'agency', label: 'Agency / Services' },
  { value: 'nonprofit', label: 'Non-profit' },
  { value: 'other', label: 'Other' },
]

export const PROJECT_TYPES = [
  { value: 'new-website', label: 'New website', hint: 'Build a site from scratch' },
  { value: 'redesign', label: 'Redesign', hint: 'Give my current site a modern look' },
  { value: 'tech-upgrade', label: 'Update technology', hint: 'Move my site to a faster, modern stack' },
  { value: 'ecommerce', label: 'Online store', hint: 'Sell products online' },
  { value: 'seo-performance', label: 'SEO & speed', hint: 'Get found on Google and load faster' },
  { value: 'maintenance', label: 'Maintenance', hint: 'Ongoing updates, fixes and backups' },
  { value: 'other', label: 'Something else', hint: 'Tell us in the description' },
]

// These project types are about a site that already exists, so the form asks for its address
export const NEEDS_CURRENT_SITE = ['redesign', 'tech-upgrade', 'seo-performance', 'maintenance']

export const FEATURES = [
  { value: 'contact-form', label: 'Contact / enquiry form' },
  { value: 'booking', label: 'Online booking' },
  { value: 'payments', label: 'Online payments' },
  { value: 'blog', label: 'Blog / news' },
  { value: 'multi-language', label: 'Multiple languages' },
  { value: 'login-area', label: 'Customer login area' },
]

export const BUDGETS = [
  { value: 'under-50k', label: 'Under ₹50,000' },
  { value: '50k-1l', label: '₹50,000 – ₹1 lakh' },
  { value: '1l-3l', label: '₹1 – 3 lakh' },
  { value: '3l-5l', label: '₹3 – 5 lakh' },
  { value: '5l-plus', label: '₹5 lakh +' },
  { value: 'not-sure', label: 'Not sure yet' },
]

export const TIMELINES = [
  { value: 'asap', label: 'As soon as possible' },
  { value: '1-3-months', label: 'In 1–3 months' },
  { value: '3-6-months', label: 'In 3–6 months' },
  { value: 'flexible', label: "I'm flexible" },
]

export const SOURCES = [
  { value: 'google', label: 'Google search' },
  { value: 'social-media', label: 'Social media' },
  { value: 'referral', label: 'Recommended by someone' },
  { value: 'other', label: 'Other' },
]

// Turns a stored value ("1l-3l") into what people read ("₹1 – 3 lakh")
export const labelOf = (options, value) => options.find((o) => o.value === value)?.label ?? value ?? '—'
