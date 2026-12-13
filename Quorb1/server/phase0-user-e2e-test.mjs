import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dbPath = join(root, 'data', 'phase0-user-test.sqlite')
const port = 3013
const base = `http://127.0.0.1:${port}`
if (existsSync(dbPath)) rmSync(dbPath)
const children = []
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const start = () => {
  const child = spawn(process.execPath, ['server/production-api.js'], {
    cwd: root,
    env: { ...process.env, QUORB_DATABASE_PATH: dbPath, QUORB_PORT: String(port), QUORB_SECURE_COOKIES: 'true' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', (data) => process.stdout.write(`[api] ${data}`))
  child.stderr.on('data', (data) => process.stderr.write(`[api] ${data}`))
  children.push(child)
  return child
}
const stop = (child) => new Promise((resolve) => {
  child.once('exit', resolve)
  child.kill()
  setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, 1500)
})
const ready = async () => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { if ((await fetch(`${base}/api/health`)).ok) return } catch {}
    await wait(100)
  }
  throw new Error('API did not start')
}
class Jar {
  values = new Map()
  absorb(response) {
    const headers = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')].filter(Boolean)
    for (const header of headers) {
      const [pair] = header.split(';')
      const [name, value] = pair.split('=')
      this.values.set(name, decodeURIComponent(value))
    }
  }
  cookie() { return [...this.values].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ') }
}
const call = async (jar, path, options = {}) => {
  const headers = { ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(options.headers ?? {}) }
  if (jar) {
    headers.Cookie = jar.cookie()
    if (options.method && options.method !== 'GET') headers['x-csrf-token'] = jar.values.get('quorb_csrf') ?? ''
  }
  const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
  if (jar) jar.absorb(response)
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data, headers: response.headers }
}
const assert = (condition, message) => {
  if (!condition) throw new Error(`FAIL: ${message}`)
  console.log(`PASS: ${message}`)
}

let server
try {
  server = start()
  await ready()
  const jar = new Jar()
  assert((await call(null, '/api/auth/register', { method: 'POST', body: { name: 'Phase0 User', email: 'phase0-user@example.test', phone: '01000000010', password: 'Phase0!pass123' } })).status === 201, 'register isolated customer')
  const login = await call(jar, '/api/auth/login', { method: 'POST', body: { email: 'phase0-user@example.test', password: 'Phase0!pass123' } })
  assert(login.status === 200, 'login isolated customer')
  assert(login.headers.get('set-cookie')?.includes('Secure'), 'QA login cookie includes Secure when enabled')
  const profile = await call(jar, '/api/account/profile')
  assert(profile.status === 200, 'read account profile')
  const profileUpdate = await call(jar, '/api/account/profile', { method: 'PATCH', body: { name: 'Phase0 Updated', email: 'phase0-user@example.test', phone: '01000000011', goal: 'Fitness', budget: 'Standard' } })
  assert(profileUpdate.status === 200 && profileUpdate.data.name === 'Phase0 Updated' && profileUpdate.data.phone === '01000000011' && profileUpdate.data.goal === 'Fitness', 'update account profile including phone in backend')
  const savedProfile = await call(jar, '/api/account/profile')
  assert(savedProfile.data.phone === '01000000011' && savedProfile.data.goal === 'Fitness', 'updated profile fields remain readable')
  const addressCreate = await call(jar, '/api/account/addresses', { method: 'POST', body: { label: 'Home', recipient_name: 'Phase0 Updated', phone: '01000000011', address_line: 'Test Address', city: 'Dairout', latitude: 27.557, longitude: 30.812, is_default: true } })
  assert(addressCreate.status === 201 && addressCreate.data.is_default === 1, 'create saved address')
  const addresses = await call(jar, '/api/account/addresses')
  assert(addresses.status === 200 && addresses.data.length === 1, 'list owned addresses')
  assert((await call(jar, `/api/account/addresses/${addressCreate.data.id}`, { method: 'DELETE' })).status === 204, 'delete owned address')
  assert((await call(jar, '/api/account/addresses')).data.length === 0, 'deleted address is absent')
  const notifications = await call(jar, '/api/notifications')
  assert(notifications.status === 200, 'read database-backed notifications')
  let limited = null
  for (let attempt = 0; attempt < 11; attempt += 1) limited = await call(null, '/api/auth/login', { method: 'POST', body: { email: 'phase0-user@example.test', password: 'WrongPassword!' } })
  assert(limited.status === 429, 'login abuse is rate limited')
  await stop(server)
  console.log('PHASE0_USER_E2E_RESULT=PASS')
} catch (error) {
  console.error(`PHASE0_USER_E2E_RESULT=FAIL: ${error.message}`)
  process.exitCode = 1
} finally {
  for (const child of children) { if (!child.killed) try { child.kill('SIGKILL') } catch {} }
  if (existsSync(dbPath)) rmSync(dbPath)
}
