import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import initSqlJs from 'sql.js'

const root = join(import.meta.dirname, '..')
const dbPath = join(root, 'data', `chat-test-${randomUUID()}.sqlite`)
const port = 3016
const base = `http://127.0.0.1:${port}`
const children = []
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

class Jar {
  constructor() { this.values = new Map() }
  absorb(response) {
    for (const header of response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')].filter(Boolean)) {
      const [pair] = header.split(';')
      const [name, value] = pair.split('=')
      this.values.set(name, decodeURIComponent(value))
    }
  }
  cookie() { return [...this.values].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ') }
}

const start = () => {
  const child = spawn(process.execPath, ['server/production-api.js'], {
    cwd: root,
    env: { ...process.env, QUORB_DATABASE_PATH: dbPath, QUORB_PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', (data) => process.stdout.write(`[api] ${data}`))
  child.stderr.on('data', (data) => process.stderr.write(`[api] ${data}`))
  children.push(child)
  return child
}

const stop = (child) => new Promise((resolve) => {
  if (child.exitCode !== null || child.signalCode !== null) return resolve()
  child.once('exit', resolve)
  child.kill()
})

const ready = async () => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { if ((await fetch(`${base}/api/health`)).ok) return } catch {}
    await wait(100)
  }
  throw new Error('API did not start')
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

const assert = (condition, message) => {
  if (!condition) throw new Error(`FAIL: ${message}`)
  console.log(`PASS: ${message}`)
}

const register = async (name, email) => {
  const password = 'Chat!test123'
  const created = await call(null, '/api/auth/register', { method: 'POST', body: { name, email, password } })
  assert(created.status === 201, `register ${name}`)
  return { email, password }
}

const login = async ({ email, password }) => {
  const jar = new Jar()
  const result = await call(jar, '/api/auth/login', { method: 'POST', body: { email, password } })
  assert(result.status === 200, `login ${email}`)
  return jar
}

let server
try {
  server = start()
  await ready()
  const customerCredentials = await register('Chat Customer', 'chat-customer@example.test')
  const producerCredentials = await register('Chat Producer', 'chat-producer@example.test')
  await stop(server)
  const SQL = await initSqlJs()
  const db = new SQL.Database(readFileSync(dbPath))
  const sellerRole = db.exec("SELECT id FROM roles WHERE name='Seller'")[0].values[0][0]
  db.run('UPDATE users SET role_id=? WHERE email=?', [sellerRole, producerCredentials.email])
  writeFileSync(dbPath, Buffer.from(db.export()))
  db.close()
  server = start()
  await ready()

  const customer = await login(customerCredentials)
  const producer = await login(producerCredentials)
  const producerUser = (await call(producer, '/api/auth/me')).data.user
  const search = await call(customer, '/api/chat/users?q=producer')
  assert(search.status === 200 && search.data.some((user) => user.id === producerUser.id && user.role === 'Seller'), 'find active producer accounts')

  const created = await call(customer, '/api/chat/conversations', { method: 'POST', body: { participantId: producerUser.id } })
  assert(created.status === 200 && created.data.id, 'start direct conversation with producer')
  const firstMessage = await call(customer, `/api/chat/conversations/${created.data.id}/messages`, { method: 'POST', body: { message: 'Is this available?' } })
  assert(firstMessage.status === 201 && firstMessage.data.body === 'Is this available?', 'send message to producer')

  const producerConversation = await call(producer, `/api/chat/conversations/${created.data.id}`)
  assert(producerConversation.status === 200 && producerConversation.data.messages.length === 1, 'producer can read incoming message')
  const reply = await call(producer, `/api/chat/conversations/${created.data.id}/messages`, { method: 'POST', body: { message: 'Yes, it is available.' } })
  assert(reply.status === 201, 'producer replies to customer')

  const customerConversation = await call(customer, `/api/chat/conversations/${created.data.id}`)
  assert(customerConversation.status === 200 && customerConversation.data.messages.length === 2, 'customer can read producer reply')
  const otherCustomer = await register('Other Customer', 'chat-other@example.test')
  const other = await login(otherCustomer)
  assert((await call(other, `/api/chat/conversations/${created.data.id}`)).status === 404, 'other users cannot read private conversations')
  assert((await call(customer, `/api/chat/conversations/${created.data.id}/messages`, { method: 'POST', body: { message: '   ' } })).status === 400, 'reject empty messages')
  console.log('CHAT_E2E_RESULT=PASS')
} catch (error) {
  console.error(`CHAT_E2E_RESULT=FAIL: ${error.message}`)
  process.exitCode = 1
} finally {
  for (const child of children) await stop(child)
  if (existsSync(dbPath)) rmSync(dbPath)
}
