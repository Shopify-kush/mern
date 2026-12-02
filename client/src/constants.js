// Must match STATUSES in server/src/models/Prospect.js
export const STATUSES = ['New', 'Analysing', 'Qualified', 'Contacted', 'Converted', 'Rejected']

// Agency name shown in the navbar, login pages and footer. Change it here to rename the whole site.
export const BRAND = "Kep's"

// Must match ENQUIRY_STATUSES in server/src/models/Enquiry.js
export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Proposal sent', 'Won', 'Lost']
export const ENQUIRY_STATUS_COLORS = {
  New: 'bg-accent',
  Contacted: 'bg-sky-200',
  'Proposal sent': 'bg-violet-200',
  Won: 'bg-emerald-300',
  Lost: 'bg-slate-300',
}
