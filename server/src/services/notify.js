// Emails the team about a new enquiry, through Resend's HTTP API (no SDK needed).
// Never throws: if email fails, the enquiry is already saved and the client still gets their confirmation.
import { PROJECT_TYPES, BUDGETS, TIMELINES, COMPANY_TYPES, labelOf } from '../../../client/src/enquiryOptions.js'

// Everything in the email body comes from a public form, so it is escaped before going into HTML
const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// The admin link must not come from the request's Host header (a visitor could fake it), so it's built from config
export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  return 'http://localhost:5173'
}

export function buildEnquiryEmail(e) {
  const link = `${appUrl()}/admin/enquiries/${e.reference}`
  const rows = [
    ['Client', `${e.name} · ${e.company}`],
    ['Business', labelOf(COMPANY_TYPES, e.companyType)],
    ['Needs', labelOf(PROJECT_TYPES, e.projectType)],
    ['Budget', labelOf(BUDGETS, e.budget)],
    ['Start', labelOf(TIMELINES, e.timeline)],
    ['Email', e.email],
    ['Phone', e.phone || '—'],
    ['Current site', e.currentWebsite || '—'],
  ]
  // Subject: single line, limited length (it contains client-typed text)
  const subject = `New enquiry ${e.reference}: ${e.company} · ${labelOf(PROJECT_TYPES, e.projectType)}`.replace(/\s+/g, ' ').slice(0, 150)
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;color:#141210">
      <p style="font-size:13px;color:#ff5a1f;font-weight:bold;letter-spacing:1px">NEW PROJECT ENQUIRY · ${escapeHtml(e.reference)}</p>
      <h1 style="font-size:24px;margin:0 0 16px">${escapeHtml(e.company)}</h1>
      <table style="border-collapse:collapse;font-size:14px;width:100%">
        ${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#666;white-space:nowrap">${k}</td><td style="padding:6px 0">${escapeHtml(v)}</td></tr>`).join('')}
      </table>
      <p style="font-size:14px;line-height:1.5;background:#f6f1e7;padding:12px;white-space:pre-wrap">${escapeHtml(e.description)}</p>
      <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#141210;color:#f6f1e7;padding:12px 20px;text-decoration:none;font-weight:bold">Open in admin →</a></p>
      <p style="font-size:12px;color:#666">Reply to this email to answer ${escapeHtml(e.name)} directly.</p>
    </div>`
  const text = `New enquiry ${e.reference}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${e.description}\n\nOpen in admin: ${link}`
  return { subject, html, text }
}

export async function notifyNewEnquiry(enquiry) {
  const { RESEND_API_KEY, NOTIFY_EMAIL, NOTIFY_FROM } = process.env
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return { sent: false, reason: 'not configured' }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Without a verified domain Resend only allows its test sender, delivering to the account owner's address
        from: NOTIFY_FROM || "Kep's enquiries <onboarding@resend.dev>",
        to: NOTIFY_EMAIL.split(',').map((s) => s.trim()).filter(Boolean),
        reply_to: enquiry.email,
        ...buildEnquiryEmail(enquiry),
      }),
      signal: AbortSignal.timeout(5000), // a slow email service must never hold up the client's form
    })
    if (!res.ok) {
      console.error(`Enquiry email for ${enquiry.reference} failed: ${res.status} ${(await res.text()).slice(0, 300)}`)
      return { sent: false, reason: `resend ${res.status}` }
    }
    return { sent: true }
  } catch (err) {
    console.error(`Enquiry email for ${enquiry.reference} failed: ${err.message}`)
    return { sent: false, reason: err.message }
  }
}
