// Anything that isn't a string (numbers, objects like {"$gt": ""}) becomes '' and fails validation
export const str = (v) => (typeof v === 'string' ? v.trim() : '')

// Turns what a user typed ("Example.com", "https://www.example.com/about") into
// { website: full URL, domain: "example.com" }, or null if it isn't a usable public website address.
export function normalizeWebsite(input) {
  const raw = str(input)
  if (!raw || raw.length > 2048) return null
  let url
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase()
  // Must be a domain name with a dot; IP addresses and names like "localhost" are rejected
  if (!host.includes('.') || /^[\d.]+$/.test(host) || host.startsWith('[') || url.username || url.password) return null
  return { website: url.href, domain: host.replace(/^www\./, '') }
}

// Escapes text so it can be used safely inside a RegExp (for search)
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
