import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dbPath = join(root, 'data', 'phase1-test.sqlite')
const port = 3011
const base = `http://127.0.0.1:${port}`
const require = createRequire(import.meta.url)
const initSqlJs = require('sql.js')

if (existsSync(dbPath)) rmSync(dbPath)

const processes = []
const startServer = () => {
  const child = spawn(process.execPath, ['server/production-api.js'], { cwd: root, env: { ...process.env, QUORB_DATABASE_PATH: dbPath, QUORB_PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] })
  child.stdout.on('data', (data) => process.stdout.write(`[api] ${data}`))
  child.stderr.on('data', (data) => process.stderr.write(`[api] ${data}`))
  processes.push(child)
  return child
}
const stopServer = (child) => new Promise((resolve) => { child.once('exit', resolve); child.kill(); setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, 2000) })
const waitForServer = async () => { for (let attempt = 0; attempt < 60; attempt += 1) { try { if ((await fetch(`${base}/api/health`)).ok) return } catch {} await new Promise((resolve) => setTimeout(resolve, 100)) } throw new Error('Test API did not start.') }

class Jar {
  values = new Map()
  absorb(response) { const headers = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')].filter(Boolean); for (const header of headers) { const [pair] = header.split(';'); const [name, value] = pair.split('='); this.values.set(name, decodeURIComponent(value)) } }
  cookie() { return [...this.values].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('; ') }
}
const call = async (jar, path, options = {}) => {
  const headers = { ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(options.headers ?? {}) }
  if (jar) { headers.Cookie = jar.cookie(); if (!headers['x-csrf-token'] && options.method && options.method !== 'GET') headers['x-csrf-token'] = jar.values.get('quorb_csrf') ?? '' }
  const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
  if (jar) jar.absorb(response)
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data, headers: response.headers }
}
const upload = async (jar, path, body) => {
  const response = await fetch(`${base}${path}`, { method: 'POST', headers: { Cookie: jar.cookie(), 'x-csrf-token': jar.values.get('quorb_csrf') ?? '' }, body })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data }
}
const assert = (condition, message) => { if (!condition) throw new Error(`FAIL: ${message}`); console.log(`PASS: ${message}`) }
const authUser = async (name, email, password = 'Phase1!pass123') => { const registration = await call(null, '/api/auth/register', { method: 'POST', body: { name, email, password } }); assert([201, 409].includes(registration.status), `register or reuse ${email}`); const jar = new Jar(); const login = await call(jar, '/api/auth/login', { method: 'POST', body: { email, password } }); assert(login.status === 200, `login ${email}`); const me = await call(jar, '/api/auth/me'); assert(me.status === 200, `auth/me ${email}`); return { jar, user: me.data.user } }

let active
try {
  active = startServer()
  await waitForServer()
  const adminRegistration = await call(null, '/api/auth/register', { method: 'POST', body: { name: 'Phase Admin', email: 'phase-admin@example.test', password: 'Phase1!pass123' } })
  assert(adminRegistration.status === 201, 'register test admin seed account')
  await stopServer(active)
  const SQL = await initSqlJs()
  const db = new SQL.Database(readFileSync(dbPath))
  const roleId = db.exec("SELECT id FROM roles WHERE name='Super Admin'")[0].values[0][0]
  db.run('UPDATE users SET role_id=? WHERE email=?', [roleId, 'phase-admin@example.test'])
  writeFileSync(dbPath, Buffer.from(db.export()))
  db.close()
  active = startServer()
  await waitForServer()

  const admin = await authUser('Phase Admin', 'phase-admin@example.test')
  assert(admin.user.role === 'Super Admin', 'test admin has elevated role only in isolated database')
  const seller1 = await authUser('Phase Seller One', 'seller-one@example.test')
  const application1 = await call(seller1.jar, '/api/stores/apply', { method: 'POST', body: { name: 'Phase Store One', description: 'E2E store', address: 'Test Street 1', category: 'General' } })
  assert(application1.status === 201, 'seller submits store application')
  const applications1 = await call(admin.jar, '/api/admin/store-applications')
  assert(applications1.status === 200 && applications1.data.length === 1, 'admin sees pending store application')
  const review1 = await call(admin.jar, `/api/admin/store-applications/${applications1.data[0].id}/review`, { method: 'POST', body: { decision: 'approved' } })
  assert(review1.status === 200, 'admin approves store through official endpoint')
  const seller1After = await call(seller1.jar, '/api/auth/me')
  assert(seller1After.data.user.role === 'Seller', 'approved applicant becomes seller')
  const store1 = (await call(seller1.jar, '/api/stores/mine')).data[0]
  const productResponse = await call(seller1.jar, '/api/products', { method: 'POST', body: { storeId: store1.id, title: 'Phase Test Product', category: 'General', price: 125, old: 150, stock: 1, image: '', color: '#fff' } })
  assert(productResponse.status === 201, 'seller creates a real product')
  const product = productResponse.data

  const customer = await authUser('Phase Customer', 'customer-one@example.test')
  const seller2 = await authUser('Phase Seller Two', 'seller-two@example.test')
  const application2 = await call(seller2.jar, '/api/stores/apply', { method: 'POST', body: { name: 'Phase Store Two', description: 'Second E2E store', address: 'Test Street 2', category: 'General' } })
  assert(application2.status === 201, 'second seller submits store application')
  const applications2 = await call(admin.jar, '/api/admin/store-applications')
  const pending2 = applications2.data.find((item) => item.email === 'seller-two@example.test')
  assert(Boolean(pending2), 'admin sees second application')
  assert((await call(admin.jar, `/api/admin/store-applications/${pending2.id}/review`, { method: 'POST', body: { decision: 'approved' } })).status === 200, 'admin approves second store')
  assert((await call(seller2.jar, '/api/auth/me')).data.user.role === 'Seller', 'second applicant becomes seller')
  assert((await call(seller2.jar, `/api/products/${product.id}`, { method: 'PUT', body: { title: 'Unauthorized edit' } })).status === 403, 'seller cannot edit another seller product')
  const invalidProductUpdate = await call(seller1.jar, `/api/products/${product.id}`, { method: 'PUT', body: { stock: -1 } })
  assert(invalidProductUpdate.status === 400, 'product update rejects negative inventory')
  const invalidVideo = new FormData()
  invalidVideo.append('title', 'Invalid upload')
  invalidVideo.append('caption', 'Must be rejected')
  invalidVideo.append('video', new Blob(['not a video'], { type: 'text/plain' }), 'invalid.txt')
  const invalidUploadResult = await upload(seller1.jar, '/api/reels', invalidVideo)
  assert(invalidUploadResult.status === 400 && invalidUploadResult.data.error.includes('video file'), 'reel API returns a clear error for invalid media')
  const reelForm = new FormData()
  reelForm.append('title', 'Phase Test Reel')
  reelForm.append('caption', 'Reel ownership and likes regression')
  reelForm.append('video', new Blob(['test video bytes'], { type: 'video/mp4' }), 'phase-test.mp4')
  const reelCreate = await upload(seller1.jar, '/api/reels', reelForm)
  assert(reelCreate.status === 201, 'seller publishes reel through production API')
  const reel = reelCreate.data
  assert((await call(seller2.jar, `/api/reels/${reel.id}`, { method: 'DELETE' })).status === 403, 'seller cannot delete another seller reel')
  const firstLike = await call(customer.jar, `/api/reels/${reel.id}/like`, { method: 'POST', body: { liked: true } })
  const repeatedLike = await call(customer.jar, `/api/reels/${reel.id}/like`, { method: 'POST', body: { liked: true } })
  assert(firstLike.data.likes === 1 && repeatedLike.data.likes === 1, 'reel like is idempotent on repeated requests')
  assert((await call(customer.jar, `/api/reels/${reel.id}/like`, { method: 'POST', body: { liked: false } })).data.likes === 0, 'reel like can be removed once')
  assert((await call(seller1.jar, `/api/reels/${reel.id}`, { method: 'DELETE' })).status === 204, 'reel owner can delete reel')

  const customer2 = await authUser('Phase Customer Two', 'customer-two@example.test')
  assert((await call(customer.jar, '/api/admin/store-applications')).status === 403, 'customer cannot access admin dashboard API')
  assert((await call(null, '/api/orders', { method: 'POST', body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Unauthenticated', phone: '01000000002', address_line: 'Blocked Address', city: 'Cairo' } } })).status === 403, 'unauthenticated user cannot create an order')
  assert((await call(customer2.jar, '/api/cart/items', { method: 'POST', body: { productId: product.id, quantity: 1 } })).status === 200, 'second customer reserves cart quantity before first purchase')
  const addCart = await call(customer.jar, '/api/cart/items', { method: 'POST', body: { productId: product.id, quantity: 1 } })
  assert(addCart.status === 200 && addCart.data.subtotal === 125, 'customer adds product and server calculates subtotal')
  const orderResponse = await call(customer.jar, '/api/orders', { method: 'POST', body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Phase Customer', phone: '01000000000', address_line: 'Test Address', city: 'Cairo' } } })
  assert(orderResponse.status === 201, 'customer creates order')
  const order = orderResponse.data
  assert(order.status === 'Pending' && order.items[0].price === 125 && order.items[0].title_snapshot === 'Phase Test Product', 'order stores historical status, title, and price')
  assert(order.invoice?.invoice_number && order.invoice.total === 175, 'invoice is created in the order transaction with delivery fee')
  assert(order.history.some((entry) => entry.status === 'Pending'), 'initial status is recorded in tracking history')
  const orderDetails = await call(customer.jar, `/api/orders/${order.id}`)
  assert(orderDetails.status === 200 && orderDetails.data.invoice?.order_id === order.id, 'customer opens order details and invoice data')
  const invoice = await call(customer.jar, `/api/orders/${order.id}/invoice`)
  assert(invoice.status === 200 && invoice.data.invoice_number === order.invoice.invoice_number && invoice.headers.get('content-disposition')?.includes('.json'), 'invoice JSON download returns historical invoice data')
  assert(invoice.data.discount === 0 && invoice.data.subtotal === 125 && invoice.data.total === 175, 'invoice preserves historical subtotal, discount, and delivery total')
  assert((await call(seller1.jar, `/api/products/${product.id}`, { method: 'PUT', body: { price: 175 } })).status === 200, 'seller changes the live product price after purchase')
  const historicalDetails = await call(customer.jar, `/api/orders/${order.id}`)
  assert(historicalDetails.data.items[0].price === 125 && historicalDetails.data.invoice.subtotal === 125, 'order item and invoice retain the purchase-time price after product price changes')
  const failedOrder = await call(customer2.jar, '/api/orders', { method: 'POST', body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Phase Customer Two', phone: '01000000001', address_line: 'Test Address 2', city: 'Cairo' } } })
  assert(failedOrder.status === 400 && failedOrder.data.error.includes('Insufficient stock'), 'order creation fails atomically when stock is insufficient')
  const failedOrderList = await call(customer2.jar, '/api/orders')
  assert(failedOrderList.status === 200 && failedOrderList.data.length === 0, 'failed order does not leave a partial order record')
  const stockDuringFailure = (await call(null, '/api/products')).data.items.find((item) => item.id === product.id)
  assert(stockDuringFailure.stock === 0, 'failed order does not alter already exhausted inventory')
  assert((await call(seller1.jar, `/api/orders/${order.id}`)).status === 200, 'owning seller can view order')
  assert((await call(seller2.jar, `/api/orders/${order.id}`)).status === 403, 'seller cannot view another store order')
  assert((await call(customer2.jar, `/api/orders/${order.id}`)).status === 403, 'customer cannot view another customer order')
  assert((await call(customer.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Confirmed' } })).status === 403, 'customer cannot change order status')
  assert((await call(seller1.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Preparing', note: 'Invalid direct preparation' } })).status === 409, 'Pending order cannot jump directly to Preparing')
  assert((await call(seller1.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Rejected', note: '' } })).status === 400, 'Rejected order requires a reason')
  assert((await call(seller1.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Confirmed', note: 'Accepted by seller' } })).status === 200, 'owning seller can change order status')
  assert((await call(seller1.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Delivered', note: 'Invalid direct delivery' } })).status === 409, 'seller cannot bypass status transitions directly to delivered')
  const printableInvoice = await call(customer.jar, `/api/orders/${order.id}/invoice/print`)
  assert(printableInvoice.status === 200 && printableInvoice.headers.get('content-type')?.includes('text/html'), 'printable invoice HTML is available for the customer')
  const cancelled = await call(customer.jar, `/api/orders/${order.id}/cancel`, { method: 'POST', body: { reason: 'Customer requested cancellation' } })
  assert(cancelled.status === 200 && cancelled.data.status === 'Cancelled', 'customer cancels within allowed status window')
  assert(cancelled.data.history.filter((entry) => entry.status === 'Cancelled').length === 1, 'cancellation is recorded once in tracking history')
  const inventoryAfterCancel = (await call(null, '/api/products')).data.items.find((item) => item.id === product.id)
  assert(inventoryAfterCancel.stock === 1, 'cancellation restores inventory once')
  assert((await call(customer.jar, `/api/orders/${order.id}/cancel`, { method: 'POST', body: { reason: 'Repeat cancellation' } })).status === 409, 'second cancellation is rejected')
  assert((await call(seller1.jar, `/api/orders/${order.id}/status`, { method: 'PATCH', body: { status: 'Confirmed', note: 'Post-cancellation transition' } })).status === 409, 'Cancelled order cannot transition back to Confirmed')
  assert((await call(customer.jar, '/api/cart/items', { method: 'POST', body: { productId: product.id, quantity: 1 } })).status === 200, 'customer adds product for a separate rejection test')
  const rejectionOrder = await call(customer.jar, '/api/orders', { method: 'POST', body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Rejected Customer', phone: '01000000000', address_line: 'Reject Address', city: 'Dairout' } } })
  assert(rejectionOrder.status === 201, 'customer creates order for seller rejection')
  assert((await call(seller1.jar, `/api/orders/${rejectionOrder.data.id}/status`, { method: 'PATCH', body: { status: 'Rejected', note: 'Stock or fulfillment rejected' } })).status === 200, 'seller rejects Pending order with reason')
  assert((await call(seller1.jar, `/api/orders/${rejectionOrder.data.id}/status`, { method: 'PATCH', body: { status: 'Preparing', note: 'Rejected order transition' } })).status === 409, 'Rejected order cannot transition to Preparing')
  const stockAfterRejected = (await call(null, '/api/products')).data.items.find((item) => item.id === product.id)
  assert(stockAfterRejected.stock === 1, 'seller rejection restores the reserved stock exactly once')
  assert((await call(customer.jar, '/api/cart/items', { method: 'POST', body: { productId: product.id, quantity: 1 } })).status === 200, 'customer adds stock-restored product for full lifecycle')
  const checkoutKey = 'phase1-checkout-repeatable-key'
  const lifecycleFirst = await call(customer.jar, '/api/orders', { method: 'POST', headers: { 'x-idempotency-key': checkoutKey }, body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Lifecycle Customer', phone: '01000000000', address_line: 'Lifecycle Address', city: 'Dairout' } } })
  const lifecycleRepeated = await call(customer.jar, '/api/orders', { method: 'POST', headers: { 'x-idempotency-key': checkoutKey }, body: { paymentMethod: 'cash_on_delivery', address: { recipient_name: 'Lifecycle Customer', phone: '01000000000', address_line: 'Lifecycle Address', city: 'Dairout' } } })
  assert(lifecycleFirst.status === 201 && lifecycleRepeated.status === 201 && lifecycleFirst.data.id === lifecycleRepeated.data.id, 'repeated checkout with the same idempotency key returns the same order')
  const stockAfterReplay = (await call(null, '/api/products')).data.items.find((item) => item.id === product.id)
  assert(stockAfterReplay.stock === 0, 'same-key replay does not discount stock again')
  const lifecycleOrder = lifecycleRepeated.data
  assert((await call(seller1.jar, `/api/orders/${lifecycleOrder.id}/status`, { method: 'PATCH', body: { status: 'Confirmed', note: 'Accepted lifecycle order' } })).status === 200, 'seller confirms lifecycle order')
  assert((await call(seller1.jar, `/api/orders/${lifecycleOrder.id}/status`, { method: 'PATCH', body: { status: 'Preparing', note: 'Preparing lifecycle order' } })).status === 200, 'seller moves lifecycle order to preparing')
  assert((await call(seller1.jar, `/api/orders/${lifecycleOrder.id}/status`, { method: 'PATCH', body: { status: 'Ready for Pickup', note: 'Lifecycle order is ready' } })).status === 200, 'seller marks lifecycle order ready for pickup')
  assert((await call(seller1.jar, `/api/orders/${lifecycleOrder.id}/delivery-task`, { method: 'POST', body: {} })).status === 201, 'seller creates a delivery task from a ready order')
  assert((await call(seller1.jar, `/api/orders/${lifecycleOrder.id}/delivery-task`, { method: 'POST', body: {} })).status === 409, 'repeat delivery-task creation is prevented')
  await stopServer(active)
  console.log('PHASE1_E2E_RESULT=PASS')
} catch (error) {
  console.error(`PHASE1_E2E_RESULT=FAIL: ${error.message}`)
  process.exitCode = 1
} finally {
  for (const child of processes) { if (!child.killed) try { child.kill('SIGKILL') } catch {} }
  if (existsSync(dbPath)) rmSync(dbPath)
}
