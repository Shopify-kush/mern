// Shared test setup. Tests only run against a *_dev or *_test database.
import bcrypt from 'bcryptjs'

if (!/_(dev|test)$/.test(process.env.MONGODB_DB ?? '')) {
  throw new Error(`Refusing to run tests against database "${process.env.MONGODB_DB}". Use a *_dev or *_test database.`)
}

export const { default: app } = await import('../src/app.js')
export const { default: User } = await import('../src/models/User.js')
export const { default: RateLimit } = await import('../src/models/RateLimit.js')
const { connectDB } = await import('../src/config/db.js')
await connectDB()

// Public signup is closed, so tests create accounts directly. All test emails end in @example.com.
export async function createUser(tag, role) {
  const email = `test_${tag}_${Date.now()}@example.com`
  await User.create({ name: tag, email, password: await bcrypt.hash('secret123', 10), role })
  return email
}

export async function cleanupTestUsers(extra = async () => {}) {
  for (const u of await User.find({ email: /^test_.*@example\.com$/ })) {
    await extra(u)
    await u.deleteOne()
  }
  await RateLimit.deleteMany({})
}

export function client(port) {
  const B = `http://localhost:${port}/api`
  return async (method, path, body, { cookie, raw } = {}) => {
    const r = await fetch(B + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    })
    return { status: r.status, json: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
  }
}

export const check = (label, actual, expected) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`✗ ${label}\n   expected ${JSON.stringify(expected)}\n   got      ${JSON.stringify(actual)}`)
  }
  console.log('✓', label)
}
