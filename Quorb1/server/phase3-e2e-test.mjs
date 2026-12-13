import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dbPath = join(root, 'data', 'phase3-test.sqlite')
const port = 3014
const base = `http://127.0.0.1:${port}`
if (existsSync(dbPath)) rmSync(dbPath)

const server = spawn(process.execPath, ['server/production-api.js'], { cwd: root, env: { ...process.env, QUORB_DATABASE_PATH: dbPath, QUORB_PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] })
server.stdout.on('data', (data) => process.stdout.write(`[api] ${data}`))
server.stderr.on('data', (data) => process.stderr.write(`[api] ${data}`))

class Jar {
  constructor() { this.values = new Map() }
  absorb(response) { for (const header of response.headers.getSetCookie?.() || [response.headers.get('set-cookie')].filter(Boolean)) { const [pair] = header.split(';'); const [name, value] = pair.split('='); this.values.set(name, decodeURIComponent(value)) } }
  cookie() { return [...this.values].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ') }
}
const call = async (jar, path, options = {}) => {
  const headers = { ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(jar ? { Cookie: jar.cookie() } : {}) }
  if (jar && options.method && options.method !== 'GET') headers['x-csrf-token'] = jar.values.get('quorb_csrf') || ''
  const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
  if (jar) jar.absorb(response)
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data }
}
const assert = (condition, message) => { if (!condition) throw new Error(`FAIL: ${message}`); console.log(`PASS: ${message}`) }
const auth = async (name, email) => { const password = 'Phase3!pass123'; const registered = await call(null, '/api/auth/register', { method: 'POST', body: { name, email, password } }); assert([201, 409].includes(registered.status), `register ${email}`); const jar = new Jar(); const login = await call(jar, '/api/auth/login', { method: 'POST', body: { email, password } }); assert(login.status === 200, `login ${email}`); return { jar, me: (await call(jar, '/api/auth/me')).data.user } }

try {
  for (let i = 0; i < 60; i += 1) { try { if ((await fetch(`${base}/api/health`)).ok) break } catch {} await new Promise((resolve) => setTimeout(resolve, 100)) }
  assert((await fetch(`${base}/api/health`)).ok, 'isolated API is healthy')
  const admin = await auth('Phase 3 Admin', 'phase3-admin@example.test')
  const adminRole = (await import('node:fs')).readFileSync
  const meAdmin = await call(admin.jar, '/api/auth/me')
  const couponUser = await auth('Phase 3 Customer', 'phase3-customer@example.test')

  assert((await call(couponUser.jar, '/api/wallet')).status === 200, 'customer can read wallet and Q Coin summary')
  const directory = await call(null, '/api/directory/businesses')
  assert(directory.status === 200, 'public directory API is available')
  const firstTicket = await call(couponUser.jar, '/api/support/tickets', { method: 'POST', body: { subject: 'Test complaint', message: 'Please help', type: 'complaint' } })
  assert(firstTicket.status === 201, 'customer creates support ticket')
  const otherCustomer = await auth('Phase 3 Other', 'phase3-other@example.test')
  assert((await call(otherCustomer.jar, `/api/support/tickets/${firstTicket.data.id}`)).status === 403, 'customer cannot read another customer ticket')

  console.log('PHASE3_E2E_RESULT=PASS')
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  server.kill()
}
