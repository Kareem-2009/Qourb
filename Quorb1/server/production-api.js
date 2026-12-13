import express from 'express'
import initSqlJs from 'sql.js'
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'

const scrypt = promisify((await import('node:crypto')).scrypt)
const require = createRequire(import.meta.url)
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dataPath = process.env.QUORB_DATABASE_PATH || join(root, 'data', 'quorb.sqlite')
const reelDirectory = join(dirname(dataPath), 'reels')
mkdirSync(reelDirectory, { recursive: true })
const wasmPath = join(dirname(require.resolve('sql.js')), 'sql-wasm.wasm')
const SQL = await initSqlJs({ locateFile: () => wasmPath })
const db = existsSync(dataPath) ? new SQL.Database(readFileSync(dataPath)) : new SQL.Database()
db.run('PRAGMA foreign_keys = ON')
const save = () => writeFileSync(dataPath, Buffer.from(db.export()))
const rows = (sql, params = []) => { const statement = db.prepare(sql); if (params.length) statement.bind(params); const output = []; while (statement.step()) output.push(statement.getAsObject()); statement.free(); return output }
const row = (sql, params = []) => rows(sql, params)[0]
const run = (sql, params = []) => db.run(sql, params)

// Additive migration. Legacy products/reels are intentionally retained.
db.exec(`
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, store TEXT NOT NULL, merchant TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL, old REAL NOT NULL, image TEXT NOT NULL, color TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reels (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, caption TEXT NOT NULL, product TEXT NOT NULL DEFAULT '', media_url TEXT NOT NULL, likes INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reel_likes (reel_id INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(reel_id,user_id));
CREATE TABLE IF NOT EXISTS roles (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE, phone TEXT DEFAULT '', password_hash TEXT NOT NULL, role_id INTEGER NOT NULL REFERENCES roles(id), status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf_token TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS stores (id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', address TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS store_applications (id INTEGER PRIMARY KEY AUTOINCREMENT, store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE, applicant_id INTEGER NOT NULL REFERENCES users(id), status TEXT NOT NULL DEFAULT 'pending', reviewed_by INTEGER REFERENCES users(id), review_note TEXT, reviewed_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, slug TEXT UNIQUE NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS inventory (product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE, quantity INTEGER NOT NULL DEFAULT 0 CHECK(quantity >= 0), reserved_quantity INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS carts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS cart_items (cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, quantity INTEGER NOT NULL CHECK(quantity > 0), PRIMARY KEY(cart_id, product_id));
CREATE TABLE IF NOT EXISTS addresses (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, recipient_name TEXT NOT NULL, phone TEXT NOT NULL, address_line TEXT NOT NULL, city TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS user_profiles (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, goal TEXT NOT NULL DEFAULT '', budget TEXT NOT NULL DEFAULT 'Economy', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT UNIQUE NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), address_snapshot TEXT NOT NULL, subtotal REAL NOT NULL, delivery_fee REAL NOT NULL, total REAL NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS invoices (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE, invoice_number TEXT UNIQUE NOT NULL, customer_snapshot TEXT NOT NULL, seller_snapshot TEXT NOT NULL, subtotal REAL NOT NULL, delivery_fee REAL NOT NULL, discount REAL NOT NULL DEFAULT 0, total REAL NOT NULL, payment_method TEXT NOT NULL, issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES products(id), seller_id INTEGER REFERENCES users(id), title_snapshot TEXT NOT NULL, price REAL NOT NULL, quantity INTEGER NOT NULL, line_total REAL NOT NULL);
CREATE TABLE IF NOT EXISTS order_status_history (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, status TEXT NOT NULL, changed_by INTEGER REFERENCES users(id), note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id), method TEXT NOT NULL, status TEXT NOT NULL, amount REAL NOT NULL, provider_reference TEXT);
CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER REFERENCES orders(id), user_id INTEGER REFERENCES users(id), type TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL, metadata TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS commissions (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id), seller_id INTEGER NOT NULL REFERENCES users(id), gross_amount REAL NOT NULL, commission_amount REAL NOT NULL, net_amount REAL NOT NULL, rate REAL NOT NULL);
CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, read_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS wallets (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, cash_balance REAL NOT NULL DEFAULT 0 CHECK(cash_balance >= 0), reward_balance REAL NOT NULL DEFAULT 0 CHECK(reward_balance >= 0), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS wallet_transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL, amount REAL NOT NULL, balance_after REAL NOT NULL, reference TEXT UNIQUE NOT NULL, status TEXT NOT NULL DEFAULT 'completed', metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS q_coin_accounts (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, available INTEGER NOT NULL DEFAULT 0 CHECK(available >= 0), earned INTEGER NOT NULL DEFAULT 0 CHECK(earned >= 0), used INTEGER NOT NULL DEFAULT 0 CHECK(used >= 0), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS q_coin_transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL, amount INTEGER NOT NULL, balance_after INTEGER NOT NULL, reference TEXT UNIQUE NOT NULL, metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reward_rules (id INTEGER PRIMARY KEY CHECK(id=1), qcoin_per_egp REAL NOT NULL DEFAULT 0.01, minimum_order REAL NOT NULL DEFAULT 0, expiry_days INTEGER, updated_by INTEGER REFERENCES users(id), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reward_tiers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, minimum_spend REAL NOT NULL DEFAULT 0, reward_multiplier REAL NOT NULL DEFAULT 1, benefits TEXT NOT NULL DEFAULT '{}', duration_days INTEGER NOT NULL DEFAULT 365, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS coupons (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL COLLATE NOCASE, title TEXT NOT NULL, discount_type TEXT NOT NULL CHECK(discount_type IN ('fixed','percent')), discount_value REAL NOT NULL CHECK(discount_value >= 0), minimum_order REAL NOT NULL DEFAULT 0, maximum_discount REAL, store_id INTEGER REFERENCES stores(id), coin_cost INTEGER NOT NULL DEFAULT 0 CHECK(coin_cost >= 0), usage_limit INTEGER NOT NULL DEFAULT 1, per_user_limit INTEGER NOT NULL DEFAULT 1, starts_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, ends_at TEXT, status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS coupon_redemptions (id INTEGER PRIMARY KEY AUTOINCREMENT, coupon_id INTEGER NOT NULL REFERENCES coupons(id), user_id INTEGER NOT NULL REFERENCES users(id), code TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'redeemed', order_id INTEGER REFERENCES orders(id), reference TEXT UNIQUE NOT NULL, redeemed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, used_at TEXT);
CREATE TABLE IF NOT EXISTS directory_categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, slug TEXT UNIQUE NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS businesses (id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER REFERENCES users(id), name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', category_id INTEGER REFERENCES directory_categories(id), address TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', whatsapp TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '', latitude REAL, longitude REAL, status TEXT NOT NULL DEFAULT 'pending', cover_image TEXT NOT NULL DEFAULT '', logo_image TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS business_hours (id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, day INTEGER NOT NULL CHECK(day BETWEEN 0 AND 6), opens_at TEXT, closes_at TEXT, is_closed INTEGER NOT NULL DEFAULT 0, UNIQUE(business_id,day));
CREATE TABLE IF NOT EXISTS business_images (id INTEGER PRIMARY KEY AUTOINCREMENT, business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, url TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS review_images (id INTEGER PRIMARY KEY AUTOINCREMENT, review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE, url TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS review_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE, reporter_id INTEGER NOT NULL REFERENCES users(id), reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', event_type TEXT NOT NULL, start_at TEXT NOT NULL, end_at TEXT, location TEXT NOT NULL DEFAULT '', latitude REAL, longitude REAL, organizer TEXT NOT NULL DEFAULT '', cover_image TEXT NOT NULL DEFAULT '', terms TEXT NOT NULL DEFAULT '', capacity INTEGER, status TEXT NOT NULL DEFAULT 'draft', created_by INTEGER REFERENCES users(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS event_registrations (id INTEGER PRIMARY KEY AUTOINCREMENT, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'registered', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(event_id,user_id));
CREATE TABLE IF NOT EXISTS support_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE, sender_id INTEGER NOT NULL REFERENCES users(id), message TEXT NOT NULL, internal_note INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS support_attachments (id INTEGER PRIMARY KEY AUTOINCREMENT, message_id INTEGER NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE, url TEXT NOT NULL, original_name TEXT NOT NULL, mime_type TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS conversations (id INTEGER PRIMARY KEY AUTOINCREMENT, user_one_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, user_two_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, subject TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_one_id,user_two_id));
CREATE TABLE IF NOT EXISTS conversation_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, read_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notification_preferences (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, orders INTEGER NOT NULL DEFAULT 1, rewards INTEGER NOT NULL DEFAULT 1, directory INTEGER NOT NULL DEFAULT 1, events INTEGER NOT NULL DEFAULT 1, support INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id), product_id INTEGER REFERENCES products(id), store_id INTEGER REFERENCES stores(id), order_id INTEGER NOT NULL REFERENCES orders(id), rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'visible', UNIQUE(user_id, product_id, order_id));
CREATE TABLE IF NOT EXISTS favorites (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, product_id INTEGER REFERENCES products(id) ON DELETE CASCADE, store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE, PRIMARY KEY(user_id, product_id, store_id));
CREATE TABLE IF NOT EXISTS support_tickets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id), subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', admin_reply TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, metadata TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_applications (id INTEGER PRIMARY KEY AUTOINCREMENT, applicant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, vehicle_type TEXT NOT NULL, phone TEXT NOT NULL, coverage_area TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', reviewed_by INTEGER REFERENCES users(id), review_note TEXT, reviewed_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_agents (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'offline', vehicle_type TEXT NOT NULL, phone TEXT NOT NULL, coverage_area TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE, agent_id INTEGER REFERENCES delivery_agents(id), status TEXT NOT NULL DEFAULT 'Assigned', pickup_address TEXT NOT NULL, dropoff_address TEXT NOT NULL, dropoff_lat REAL, dropoff_lng REAL, current_lat REAL, current_lng REAL, current_note TEXT, proof_note TEXT, assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, accepted_at TEXT, picked_up_at TEXT, delivered_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_task_history (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL REFERENCES delivery_tasks(id) ON DELETE CASCADE, status TEXT NOT NULL, changed_by INTEGER REFERENCES users(id), note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_location_history (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL REFERENCES delivery_tasks(id) ON DELETE CASCADE, agent_id INTEGER NOT NULL REFERENCES delivery_agents(id), latitude REAL NOT NULL, longitude REAL NOT NULL, note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_fee_settings (id INTEGER PRIMARY KEY CHECK(id=1), base_fee REAL NOT NULL DEFAULT 50, per_km_fee REAL NOT NULL DEFAULT 0, free_threshold REAL NOT NULL DEFAULT 1000, agent_fee REAL NOT NULL DEFAULT 20, updated_by INTEGER REFERENCES users(id), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS delivery_earnings (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER UNIQUE NOT NULL REFERENCES delivery_tasks(id) ON DELETE CASCADE, agent_id INTEGER NOT NULL REFERENCES delivery_agents(id), amount REAL NOT NULL, status TEXT NOT NULL DEFAULT 'accrued', settlement_reference TEXT, accrued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, settled_at TEXT);
`)
try { run('ALTER TABLE products ADD COLUMN seller_id INTEGER REFERENCES users(id)') } catch {}
try { run('ALTER TABLE products ADD COLUMN store_id INTEGER REFERENCES stores(id)') } catch {}
try { run('ALTER TABLE products ADD COLUMN active INTEGER NOT NULL DEFAULT 1') } catch {}
try { run('ALTER TABLE orders ADD COLUMN delivery_fee_policy_snapshot TEXT NOT NULL DEFAULT \'{}\'') } catch {}
try { run('ALTER TABLE delivery_agents ADD COLUMN location_sharing INTEGER NOT NULL DEFAULT 0') } catch {}
try { run('ALTER TABLE addresses ADD COLUMN latitude REAL') } catch {}
try { run('ALTER TABLE addresses ADD COLUMN longitude REAL') } catch {}
try { run('ALTER TABLE addresses ADD COLUMN label TEXT NOT NULL DEFAULT \'\'' ) } catch {}
try { run('ALTER TABLE reels ADD COLUMN seller_id INTEGER REFERENCES users(id)') } catch {}
try { run('ALTER TABLE orders ADD COLUMN idempotency_key TEXT') } catch {}
try { run('ALTER TABLE stores ADD COLUMN cover_image TEXT NOT NULL DEFAULT \'\'') } catch {}
try { run('ALTER TABLE stores ADD COLUMN logo_image TEXT NOT NULL DEFAULT \'\'') } catch {}
try { run('ALTER TABLE stores ADD COLUMN phone TEXT NOT NULL DEFAULT \'\'') } catch {}
try { run('ALTER TABLE stores ADD COLUMN latitude REAL') } catch {}
try { run('ALTER TABLE stores ADD COLUMN longitude REAL') } catch {}
run('CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_user_idempotency ON orders(user_id,idempotency_key)')
for (const name of ['Customer', 'Seller', 'Admin', 'Super Admin', 'Delivery', 'Support']) run('INSERT OR IGNORE INTO roles(name) VALUES (?)', [name])
run('INSERT OR IGNORE INTO delivery_fee_settings(id) VALUES(1)')
run('INSERT OR IGNORE INTO reward_rules(id) VALUES(1)')
try { run('ALTER TABLE support_tickets ADD COLUMN ticket_number TEXT') } catch {}
try { run('ALTER TABLE support_tickets ADD COLUMN ticket_type TEXT NOT NULL DEFAULT \'complaint\'') } catch {}
try { run('ALTER TABLE support_tickets ADD COLUMN priority TEXT NOT NULL DEFAULT \'normal\'') } catch {}
try { run('ALTER TABLE support_tickets ADD COLUMN assigned_to INTEGER REFERENCES users(id)') } catch {}
try { run('ALTER TABLE support_tickets ADD COLUMN order_id INTEGER REFERENCES orders(id)') } catch {}
save()

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))
app.use('/uploads/reels', express.static(reelDirectory))
app.use((_request, response, next) => { response.setHeader('X-Content-Type-Options', 'nosniff'); response.setHeader('X-Frame-Options', 'DENY'); response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); next() })
const cookies = (value = '') => Object.fromEntries(value.split(';').map((part) => part.trim().split('=').map(decodeURIComponent)).filter(([key, val]) => key && val))
const cookie = (response, name, value, httpOnly = false, maxAge = 2592000) => {
  const secure = process.env.QUORB_SECURE_COOKIES === 'true'
  response.append('Set-Cookie', `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax${httpOnly ? '; HttpOnly' : ''}${secure ? '; Secure' : ''}; Max-Age=${maxAge}`)
}
const session = (request) => { const id = cookies(request.headers.cookie).quorb_session; return id ? row('SELECT s.*,u.id AS user_id,u.name,u.email,u.phone,u.status,r.name AS role FROM sessions s JOIN users u ON u.id=s.user_id JOIN roles r ON r.id=u.role_id WHERE s.id=? AND s.expires_at>CURRENT_TIMESTAMP', [id]) : null }
const auth = (request, response, next) => { request.session = session(request); if (!request.session || request.session.status !== 'active') return response.status(401).json({ error: 'Authentication required.' }); next() }
const role = (...allowed) => (request, response, next) => allowed.includes(request.session?.role) ? next() : response.status(403).json({ error: 'Insufficient permissions.' })
const csrf = (request, response, next) => { if (['GET', 'HEAD', 'OPTIONS'].includes(request.method) || request.path.includes('/auth/login') || request.path.includes('/auth/register')) return next(); request.session ??= session(request); if (!request.session || request.headers['x-csrf-token'] !== request.session.csrf_token) return response.status(403).json({ error: 'Invalid CSRF token.' }); next() }
app.use(csrf)
const rateLimitWindows = new Map()
const rateLimit = (scope, limit, windowMs) => (request, response, next) => {
  const now = Date.now()
  const key = `${scope}:${request.ip || request.socket?.remoteAddress || 'unknown'}`
  const state = rateLimitWindows.get(key)
  if (!state || state.resetAt <= now) {
    rateLimitWindows.set(key, { count: 1, resetAt: now + windowMs })
    return next()
  }
  state.count += 1
  if (state.count > limit) {
    response.setHeader('Retry-After', Math.ceil((state.resetAt - now) / 1000))
    return response.status(429).json({ error: 'Too many requests. Please try again later.' })
  }
  return next()
}
app.use('/api/auth/login', rateLimit('auth-login', 10, 15 * 60 * 1000))
app.use('/api/auth/register', rateLimit('auth-register', 5, 60 * 60 * 1000))
app.use('/api/orders', rateLimit('orders', 30, 10 * 60 * 1000))
const reelUpload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, reelDirectory),
    filename: (_request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (!file.mimetype.startsWith('video/')) return callback(new Error('Please upload a video file.'))
    callback(null, true)
  },
})
const hash = async (password) => { const salt = randomBytes(16).toString('hex'); const key = await scrypt(password, salt, 64); return `scrypt:${salt}:${Buffer.from(key).toString('hex')}` }
const matches = async (password, stored) => { const [, salt, digest] = String(stored).split(':'); if (!salt || !digest) return false; const actual = Buffer.from(await scrypt(password, salt, 64)); const expected = Buffer.from(digest, 'hex'); return actual.length === expected.length && timingSafeEqual(actual, expected) }
const publicUser = (user) => ({ id: Number(user.user_id || user.id), name: user.name, email: user.email, phone: user.phone, role: user.role, status: user.status })
const notify = (userId, type, title, body) => run('INSERT INTO notifications(user_id,type,title,body) VALUES(?,?,?,?)', [userId, type, title, body])
const audit = (actor, action, entity, id, metadata = {}) => run('INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,metadata) VALUES(?,?,?,?,?)', [actor, action, entity, String(id ?? ''), JSON.stringify(metadata)])
const ensureWallet = (userId) => { run('INSERT OR IGNORE INTO wallets(user_id) VALUES(?)', [userId]); run('INSERT OR IGNORE INTO q_coin_accounts(user_id) VALUES(?)', [userId]) }
const qCoinSummary = (userId) => { ensureWallet(userId); return row('SELECT * FROM q_coin_accounts WHERE user_id=?', [userId]) }
const reverseQCoins = (orderId) => {
  const order = row('SELECT * FROM orders WHERE id=?', [orderId])
  if (!order) return false
  const reference = `order-reward-refund:${orderId}`
  if (row('SELECT id FROM q_coin_transactions WHERE reference=?', [reference])) return false
  const reward = row('SELECT * FROM q_coin_transactions WHERE reference=?', [`order-reward:${orderId}`])
  if (!reward) return false
  ensureWallet(order.user_id)
  const account = qCoinSummary(order.user_id)
  const amount = Math.min(account.available, Math.abs(Number(reward.amount)))
  run('UPDATE q_coin_accounts SET available=MAX(0,available-?),earned=MAX(0,earned-?),updated_at=CURRENT_TIMESTAMP WHERE user_id=?', [amount, amount, order.user_id])
  run('INSERT INTO q_coin_transactions(user_id,type,amount,balance_after,reference,metadata) VALUES(?,?,?,?,?,?)', [order.user_id, 'refund_reversal', -amount, account.available - amount, reference, JSON.stringify({ orderId, orderNumber: order.order_number })])
  notify(order.user_id, 'reward', 'Q Coins reversed', `Q Coins earned for order ${order.order_number} were reversed.`)
  return true
}
const grantQCoins = (orderId) => {
  const order = row('SELECT * FROM orders WHERE id=?', [orderId])
  if (!order || order.status !== 'Delivered') return false
  const existing = row('SELECT id FROM q_coin_transactions WHERE reference=?', [`order-reward:${orderId}`])
  if (existing) return false
  ensureWallet(order.user_id)
  const rule = row('SELECT * FROM reward_rules WHERE id=1')
  const amount = Math.floor(Number(order.total) * Number(rule.qcoin_per_egp || 0))
  if (Number(order.total) < Number(rule.minimum_order || 0) || amount <= 0) return false
  const account = qCoinSummary(order.user_id)
  run('UPDATE q_coin_accounts SET available=available+?,earned=earned+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?', [amount, amount, order.user_id])
  run('INSERT INTO q_coin_transactions(user_id,type,amount,balance_after,reference,metadata) VALUES(?,?,?,?,?,?)', [order.user_id, 'earned_purchase', amount, account.available + amount, `order-reward:${orderId}`, JSON.stringify({ orderId, orderNumber: order.order_number })])
  notify(order.user_id, 'reward', 'Q Coins earned', `You earned ${amount} Q Coins for order ${order.order_number}.`)
  return true
}
const productBase = `SELECT p.*,COALESCE(i.quantity,0) AS stock,s.name AS store_name FROM products p LEFT JOIN inventory i ON i.product_id=p.id LEFT JOIN stores s ON s.id=p.store_id`
const readReels = () => rows('SELECT * FROM reels ORDER BY id DESC').map((reel) => ({
  id: reel.id,
  title: reel.title,
  caption: reel.caption,
  product: reel.product,
  mediaUrl: reel.media_url,
  mediaType: 'video',
  likes: reel.likes,
  createdAt: reel.created_at,
}))
const removeUploadedFile = (file) => { if (file && existsSync(file.path)) unlinkSync(file.path) }
const removeReelFile = (mediaUrl) => {
  if (!mediaUrl.startsWith('/uploads/reels/')) return
  const filename = basename(mediaUrl)
  const path = join(reelDirectory, filename)
  if (filename && existsSync(path)) unlinkSync(path)
}
const deliveryPolicy = () => row('SELECT * FROM delivery_fee_settings WHERE id=1')
const distanceKm = (latitude, longitude) => { const lat = Number(latitude); const lng = Number(longitude); if (!Number.isFinite(lat) || !Number.isFinite(lng)) return 0; const originLat = 27.557; const originLng = 30.812; const radians = (value) => value * Math.PI / 180; const dLat = radians(lat - originLat); const dLng = radians(lng - originLng); const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(originLat)) * Math.cos(radians(lat)) * Math.sin(dLng / 2) ** 2; return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) }
const deliveryQuote = (subtotal, address) => { const policy = deliveryPolicy(); const distance = distanceKm(address?.latitude, address?.longitude); const fee = Number(subtotal) >= policy.free_threshold ? 0 : Math.max(0, Number((policy.base_fee + distance * policy.per_km_fee).toFixed(2))); return { subtotal: Number(subtotal), distanceKm: Number(distance.toFixed(2)), deliveryFee: fee, total: Number((Number(subtotal) + fee).toFixed(2)), policy: { ...policy } } }
const staleAfterMs = Number(process.env.QUORB_LOCATION_STALE_MS || 10 * 60 * 1000)
const isStale = (timestamp) => !timestamp || (Date.now() - Date.parse(`${timestamp}Z`)) > staleAfterMs
const orderView = (orderId, viewer = null) => {
  const order = row('SELECT o.*,p.method AS payment_method,p.status AS payment_status,i.invoice_number FROM orders o LEFT JOIN payments p ON p.order_id=o.id LEFT JOIN invoices i ON i.order_id=o.id WHERE o.id=?', [orderId])
  if (!order) return null
  const task = row('SELECT t.*,a.user_id AS agent_user_id,a.location_sharing,u.name AS agent_name FROM delivery_tasks t LEFT JOIN delivery_agents a ON a.id=t.agent_id LEFT JOIN users u ON u.id=a.user_id WHERE t.order_id=?', [orderId])
  const locations = task ? rows('SELECT * FROM delivery_location_history WHERE task_id=? ORDER BY id', [task.id]) : []
  const lastLocation = locations.at(-1)
  const canSeeLocation = viewer && (['Admin', 'Super Admin', 'Delivery'].includes(viewer.role) || (viewer.user_id === order.user_id && task?.location_sharing === 1))
  const location = canSeeLocation && lastLocation ? { latitude: lastLocation.latitude, longitude: lastLocation.longitude, recordedAt: lastLocation.created_at, isStale: isStale(lastLocation.created_at), sharingEnabled: task.location_sharing === 1 } : null
  const delivery = task ? { id: task.id, order_id: task.order_id, status: task.status, agent_name: task.agent_name, pickup_address: task.pickup_address, dropoff_address: task.dropoff_address, locationSharing: task.location_sharing === 1, location, locations, history: rows('SELECT * FROM delivery_task_history WHERE task_id=? ORDER BY id', [task.id]) } : null
  return { ...order, address: JSON.parse(order.address_snapshot), delivery_fee_policy: JSON.parse(order.delivery_fee_policy_snapshot || '{}'), items: rows('SELECT * FROM order_items WHERE order_id=? ORDER BY id', [orderId]), history: rows('SELECT * FROM order_status_history WHERE order_id=? ORDER BY id', [orderId]), invoice: row('SELECT * FROM invoices WHERE order_id=?', [orderId]) || null, delivery }
}

app.get('/api/health', (_request, response) => response.json({ status: 'ok', database: 'connected', mode: 'production-api' }))
app.post('/api/auth/register', async (request, response) => { const { name, email, phone = '', password } = request.body ?? {}; if (typeof name !== 'string' || name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 8) return response.status(400).json({ error: 'Name, valid email, and an 8+ character password are required.' }); const normalized = email.trim().toLowerCase(); if (row('SELECT id FROM users WHERE email=?', [normalized])) return response.status(409).json({ error: 'Email is already registered.' }); const roleId = row('SELECT id FROM roles WHERE name=?', ['Customer']).id; run('INSERT INTO users(name,email,phone,password_hash,role_id) VALUES(?,?,?,?,?)', [name.trim(), normalized, String(phone).trim(), await hash(password), roleId]); const id = row('SELECT last_insert_rowid() AS id').id; audit(id, 'account.created', 'user', id); save(); response.status(201).json({ message: 'Account created. Please sign in.' }) })
app.post('/api/auth/login', async (request, response) => { const { email, password } = request.body ?? {}; const user = row('SELECT u.*,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.email=?', [String(email).trim().toLowerCase()]); if (!user || !(await matches(password, user.password_hash)) || user.status !== 'active') return response.status(401).json({ error: 'Invalid credentials.' }); const id = randomBytes(32).toString('hex'); const token = randomBytes(24).toString('hex'); run("INSERT INTO sessions(id,user_id,csrf_token,expires_at) VALUES(?,?,?,datetime('now','+30 days'))", [id, user.id, token]); cookie(response, 'quorb_session', id, true); cookie(response, 'quorb_csrf', token); audit(user.id, 'auth.login', 'session', id); save(); response.json({ user: publicUser(user), csrfToken: token }) })
app.get('/api/auth/me', auth, (request, response) => response.json({ user: publicUser(request.session), csrfToken: request.session.csrf_token }))
app.post('/api/auth/logout', auth, (request, response) => { run('DELETE FROM sessions WHERE id=?', [request.session.id]); cookie(response, 'quorb_session', '', true, 0); cookie(response, 'quorb_csrf', '', false, 0); save(); response.status(204).end() })
app.post('/api/auth/logout-all', auth, (request, response) => { run('DELETE FROM sessions WHERE user_id=?', [request.session.user_id]); save(); response.status(204).end() })
app.post('/api/auth/change-password', auth, async (request, response) => { const user = row('SELECT password_hash FROM users WHERE id=?', [request.session.user_id]); const { currentPassword, newPassword } = request.body ?? {}; if (!(await matches(currentPassword, user.password_hash)) || typeof newPassword !== 'string' || newPassword.length < 8) return response.status(400).json({ error: 'Password change could not be verified.' }); run('UPDATE users SET password_hash=? WHERE id=?', [await hash(newPassword), request.session.user_id]); run('DELETE FROM sessions WHERE user_id=? AND id<>?', [request.session.user_id, request.session.id]); audit(request.session.user_id, 'auth.password_changed', 'user', request.session.user_id); save(); response.status(204).end() })

app.get('/api/account/profile', auth, (request, response) => {
  const preferences = row('SELECT * FROM user_profiles WHERE user_id=?', [request.session.user_id])
  response.json({
    id: request.session.user_id,
    name: request.session.name,
    email: request.session.email,
    phone: request.session.phone,
    goal: preferences?.goal || '',
    budget: preferences?.budget || 'Economy',
  })
})

app.patch('/api/account/profile', auth, (request, response) => {
  const name = String(request.body?.name || '').trim()
  const email = String(request.body?.email || '').trim().toLowerCase()
  const phone = String(request.body?.phone || '').trim()
  const goal = String(request.body?.goal || '').trim()
  const budget = String(request.body?.budget || 'Economy').trim()
  if (name.length < 2) return response.status(400).json({ error: 'A valid name is required.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response.status(400).json({ error: 'A valid email is required.' })
  if (row('SELECT id FROM users WHERE email=? AND id<>?', [email, request.session.user_id])) return response.status(409).json({ error: 'Email is already registered.' })
  run('UPDATE users SET name=?,email=?,phone=? WHERE id=?', [name, email, phone, request.session.user_id])
  run('INSERT INTO user_profiles(user_id,goal,budget) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,budget=excluded.budget,updated_at=CURRENT_TIMESTAMP', [request.session.user_id, goal, budget])
  audit(request.session.user_id, 'account.profile_updated', 'user', request.session.user_id)
  save()
  const updated = row('SELECT u.*,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [request.session.user_id])
  const preferences = row('SELECT * FROM user_profiles WHERE user_id=?', [request.session.user_id])
  response.json({ id: updated.id, name: updated.name, email: updated.email, phone: updated.phone, goal: preferences.goal, budget: preferences.budget })
})

app.get('/api/account/addresses', auth, (request, response) => {
  response.json(rows('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,id DESC', [request.session.user_id]))
})

app.post('/api/account/addresses', auth, (request, response) => {
  const recipientName = String(request.body?.recipient_name || '').trim()
  const phone = String(request.body?.phone || '').trim()
  const addressLine = String(request.body?.address_line || '').trim()
  const city = String(request.body?.city || '').trim()
  const latitude = request.body?.latitude === '' || request.body?.latitude == null ? null : Number(request.body.latitude)
  const longitude = request.body?.longitude === '' || request.body?.longitude == null ? null : Number(request.body.longitude)
  if (!recipientName || !phone || !addressLine || !city) return response.status(400).json({ error: 'Recipient, phone, address, and city are required.' })
  if ((latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) return response.status(400).json({ error: 'Invalid coordinates.' })
  run('BEGIN IMMEDIATE')
  try {
    if (request.body?.is_default === true) run('UPDATE addresses SET is_default=0 WHERE user_id=?', [request.session.user_id])
    run('INSERT INTO addresses(user_id,recipient_name,phone,address_line,city,is_default,latitude,longitude,label) VALUES(?,?,?,?,?,?,?,?,?)', [request.session.user_id, recipientName, phone, addressLine, city, request.body?.is_default === true ? 1 : 0, latitude, longitude, String(request.body?.label || '').trim()])
    const id = row('SELECT last_insert_rowid() AS id').id
    audit(request.session.user_id, 'account.address_created', 'address', id)
    run('COMMIT')
    save()
    response.status(201).json(row('SELECT * FROM addresses WHERE id=?', [id]))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to save address.' })
  }
})

app.put('/api/account/addresses/:id', auth, (request, response) => {
  const id = Number(request.params.id)
  const existing = row('SELECT * FROM addresses WHERE id=? AND user_id=?', [id, request.session.user_id])
  if (!existing) return response.status(404).json({ error: 'Address not found.' })
  const recipientName = String(request.body?.recipient_name ?? existing.recipient_name).trim()
  const phone = String(request.body?.phone ?? existing.phone).trim()
  const addressLine = String(request.body?.address_line ?? existing.address_line).trim()
  const city = String(request.body?.city ?? existing.city).trim()
  const label = String(request.body?.label ?? existing.label).trim()
  const latitude = request.body?.latitude === undefined ? existing.latitude : (request.body.latitude === '' || request.body.latitude == null ? null : Number(request.body.latitude))
  const longitude = request.body?.longitude === undefined ? existing.longitude : (request.body.longitude === '' || request.body.longitude == null ? null : Number(request.body.longitude))
  if (!recipientName || !phone || !addressLine || !city) return response.status(400).json({ error: 'Recipient, phone, address, and city are required.' })
  if ((latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) return response.status(400).json({ error: 'Invalid coordinates.' })
  run('BEGIN IMMEDIATE')
  try {
    if (request.body?.is_default === true) run('UPDATE addresses SET is_default=0 WHERE user_id=?', [request.session.user_id])
    run('UPDATE addresses SET recipient_name=?,phone=?,address_line=?,city=?,is_default=?,latitude=?,longitude=?,label=? WHERE id=? AND user_id=?', [recipientName, phone, addressLine, city, request.body?.is_default === true ? 1 : existing.is_default, latitude, longitude, label, id, request.session.user_id])
    audit(request.session.user_id, 'account.address_updated', 'address', id)
    run('COMMIT')
    save()
    response.json(row('SELECT * FROM addresses WHERE id=?', [id]))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to update address.' })
  }
})

app.delete('/api/account/addresses/:id', auth, (request, response) => {
  const id = Number(request.params.id)
  if (!row('SELECT id FROM addresses WHERE id=? AND user_id=?', [id, request.session.user_id])) return response.status(404).json({ error: 'Address not found.' })
  run('DELETE FROM addresses WHERE id=? AND user_id=?', [id, request.session.user_id])
  audit(request.session.user_id, 'account.address_deleted', 'address', id)
  save()
  response.status(204).end()
})

app.get('/api/account/favorites', auth, (request, response) => {
  const items = rows('SELECT p.*,COALESCE(i.quantity,0) AS stock,s.name AS store_name FROM favorites f JOIN products p ON p.id=f.product_id LEFT JOIN inventory i ON i.product_id=p.id LEFT JOIN stores s ON s.id=p.store_id WHERE f.user_id=? AND p.active=1 ORDER BY f.rowid DESC', [request.session.user_id])
  response.json(items)
})

app.put('/api/account/favorites/:productId', auth, (request, response) => {
  const productId = Number(request.params.productId)
  if (!row('SELECT id FROM products WHERE id=? AND active=1', [productId])) return response.status(404).json({ error: 'Product not found.' })
  run('INSERT OR IGNORE INTO favorites(user_id,product_id,store_id) VALUES(?,?,NULL)', [request.session.user_id, productId])
  save()
  response.status(204).end()
})

app.delete('/api/account/favorites/:productId', auth, (request, response) => {
  const productId = Number(request.params.productId)
  run('DELETE FROM favorites WHERE user_id=? AND product_id=?', [request.session.user_id, productId])
  save()
  response.status(204).end()
})

app.get('/api/products', (request, response) => { const { q = '', category, minPrice, maxPrice, sort = 'newest', page = 1, limit = 24 } = request.query; let filter = ' WHERE p.active=1'; const params = []; if (q) { filter += ' AND (p.title LIKE ? OR p.store LIKE ? OR p.category LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`) } if (category) { filter += ' AND p.category=?'; params.push(category) } if (minPrice) { filter += ' AND p.price>=?'; params.push(Number(minPrice)) } if (maxPrice) { filter += ' AND p.price<=?'; params.push(Number(maxPrice)) } const order = sort === 'price_asc' ? 'p.price ASC' : sort === 'price_desc' ? 'p.price DESC' : 'p.id DESC'; const size = Math.min(100, Math.max(1, Number(limit) || 24)); const current = Math.max(1, Number(page) || 1); const items = rows(`${productBase}${filter} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, size, (current - 1) * size]); response.json({ items, page: current, limit: size, total: row(`SELECT COUNT(*) AS total FROM products p${filter}`, params).total }) })
app.post('/api/stores/apply', auth, async (request, response) => { const { name, description = '', address, category } = request.body ?? {}; if (![name, address, category].every((value) => typeof value === 'string' && value.trim())) return response.status(400).json({ error: 'Store name, address, and category are required.' }); run('INSERT INTO stores(owner_id,name,description,address,category) VALUES(?,?,?,?,?)', [request.session.user_id, name.trim(), description.trim(), address.trim(), category.trim()]); const id = row('SELECT last_insert_rowid() AS id').id; run('INSERT INTO store_applications(store_id,applicant_id) VALUES(?,?)', [id, request.session.user_id]); audit(request.session.user_id, 'store.application_created', 'store', id); save(); response.status(201).json(row('SELECT * FROM stores WHERE id=?', [id])) })
app.get('/api/stores/mine', auth, (request, response) => response.json(rows('SELECT * FROM stores WHERE owner_id=? ORDER BY id DESC', [request.session.user_id])))
app.patch('/api/stores/:id', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const store = row('SELECT * FROM stores WHERE id=?', [id]); if (!store) return response.status(404).json({ error: 'Store not found.' }); if (request.session.role === 'Seller' && store.owner_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot edit another seller store.' }); const fields = ['name','description','address','category','cover_image','logo_image','phone','latitude','longitude']; const updates = []; const params = []; for (const field of fields) if (request.body?.[field] !== undefined) { if (['latitude','longitude'].includes(field)) { const value = Number(request.body[field]); if (request.body[field] !== '' && request.body[field] != null && !Number.isFinite(value)) return response.status(400).json({ error: 'Invalid store location.' }); updates.push(`${field}=?`); params.push(request.body[field] === '' || request.body[field] == null ? null : value) } else { if (typeof request.body[field] !== 'string') return response.status(400).json({ error: `${field} must be text.` }); updates.push(`${field}=?`); params.push(request.body[field].trim()) } } if (!updates.length) return response.status(400).json({ error: 'No valid store fields supplied.' }); params.push(id); run(`UPDATE stores SET ${updates.join(',')} WHERE id=?`, params); audit(request.session.user_id, 'store.updated', 'store', id, request.body); save(); response.json(row('SELECT * FROM stores WHERE id=?', [id])) })
app.get('/api/merchant/stats', auth, role('Seller'), (request, response) => { const storeIds = rows('SELECT id FROM stores WHERE owner_id=?', [request.session.user_id]).map((store) => store.id); const orderFilter = storeIds.length ? `EXISTS(SELECT 1 FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=o.id AND p.store_id IN (${storeIds.map(() => '?').join(',')}))` : '0=1'; const params = storeIds; const totalOrders = row(`SELECT COUNT(*) AS count FROM orders o WHERE ${orderFilter}`, params)?.count || 0; const sales = row(`SELECT COALESCE(SUM(o.total),0) AS value FROM orders o WHERE o.status='Delivered' AND ${orderFilter}`, params)?.value || 0; const pending = row(`SELECT COUNT(*) AS count FROM orders o WHERE o.status='Pending' AND ${orderFilter}`, params)?.count || 0; const preparing = row(`SELECT COUNT(*) AS count FROM orders o WHERE o.status IN ('Confirmed','Preparing','Ready for Pickup') AND ${orderFilter}`, params)?.count || 0; const delivered = row(`SELECT COUNT(*) AS count FROM orders o WHERE o.status='Delivered' AND ${orderFilter}`, params)?.count || 0; const lowStock = row(`SELECT COUNT(*) AS count FROM inventory i JOIN products p ON p.id=i.product_id WHERE p.seller_id=? AND p.active=1 AND i.quantity<=5`, [request.session.user_id])?.count || 0; const storeReviews = rows(`SELECT r.*,u.name AS user_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.store_id IN (${storeIds.length ? storeIds.map(() => '?').join(',') : '0'}) AND r.status='visible' ORDER BY r.id DESC`, storeIds); const averageRating = storeReviews.length ? Number((storeReviews.reduce((sum, review) => sum + Number(review.rating), 0) / storeReviews.length).toFixed(2)) : 0; const recentOrders = rows(`SELECT o.* FROM orders o WHERE ${orderFilter} ORDER BY o.id DESC LIMIT 8`, params).map((order) => orderView(order.id, request.session)); response.json({ totalOrders, sales, pending, preparing, delivered, lowStock, averageRating, reviewCount: storeReviews.length, recentOrders, recentReviews: storeReviews.slice(0, 8) }) })
app.get('/api/admin/users', auth, role('Admin', 'Super Admin'), (request, response) => { const q = `%${String(request.query.q || '').trim()}%`; const roleFilter = String(request.query.role || '').trim(); const sql = `SELECT u.id,u.name,u.email,u.phone,u.status,u.created_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE (?='' OR u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)${roleFilter ? ' AND r.name=?' : ''} ORDER BY u.id DESC`; const params = [String(request.query.q || '').trim(), q, q, q]; if (roleFilter) params.push(roleFilter); response.json(rows(sql, params)) })
app.patch('/api/admin/users/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); if (!['active','disabled','blocked'].includes(status)) return response.status(400).json({ error: 'Invalid account status.' }); const target = row('SELECT u.*,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [id]); if (!target) return response.status(404).json({ error: 'User not found.' }); if (target.id === request.session.user_id) return response.status(403).json({ error: 'You cannot change your own account status.' }); run('UPDATE users SET status=? WHERE id=?', [status, id]); audit(request.session.user_id, 'user.status_changed', 'user', id, { status }); save(); response.json(row('SELECT u.id,u.name,u.email,u.phone,u.status,u.created_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [id])) })
app.patch('/api/admin/users/:id/role', auth, role('Super Admin'), (request, response) => { const id = Number(request.params.id); const roleName = String(request.body?.role || '').trim(); const allowed = ['Customer','Seller','Delivery','Support','Admin','Super Admin']; if (!allowed.includes(roleName)) return response.status(400).json({ error: 'Invalid role.' }); const target = row('SELECT id FROM users WHERE id=?', [id]); if (!target) return response.status(404).json({ error: 'User not found.' }); if (target.id === request.session.user_id) return response.status(403).json({ error: 'You cannot change your own role.' }); const roleId = row('SELECT id FROM roles WHERE name=?', [roleName])?.id; if (!roleId) return response.status(400).json({ error: 'Role not found.' }); run('UPDATE users SET role_id=? WHERE id=?', [roleId, id]); audit(request.session.user_id, 'user.role_changed', 'user', id, { role: roleName }); save(); response.json(row('SELECT u.id,u.name,u.email,u.phone,u.status,u.created_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [id])) })
app.patch('/api/admin/stores/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); const reason = String(request.body?.reason || '').trim(); if (!['approved','pending','rejected','suspended','hidden'].includes(status)) return response.status(400).json({ error: 'Invalid store status.' }); if (['rejected','suspended','hidden'].includes(status) && !reason) return response.status(400).json({ error: 'A reason is required for this store status.' }); const store = row('SELECT * FROM stores WHERE id=?', [id]); if (!store) return response.status(404).json({ error: 'Store not found.' }); run('UPDATE stores SET status=? WHERE id=?', [status, id]); notify(store.owner_id, 'store', 'Store status updated', `Your store status is now ${status}.${reason ? ` Reason: ${reason}` : ''}`); audit(request.session.user_id, 'store.status_changed', 'store', id, { status, reason }); save(); response.json(row('SELECT * FROM stores WHERE id=?', [id])) })
app.get('/api/admin/store-applications', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT a.*,s.name,s.description,s.address,s.category,u.email FROM store_applications a JOIN stores s ON s.id=a.store_id JOIN users u ON u.id=a.applicant_id ORDER BY a.id DESC')))
app.post('/api/admin/store-applications/:id/review', auth, role('Admin', 'Super Admin'), (request, response) => { const { decision, note = '' } = request.body ?? {}; if (decision === 'rejected' && !String(note).trim()) return response.status(400).json({ error: 'A rejection reason is required.' }); const application = row('SELECT * FROM store_applications WHERE id=? AND status="pending"', [Number(request.params.id)]); if (!application || !['approved', 'rejected'].includes(decision)) return response.status(400).json({ error: 'Invalid or already reviewed application.' }); run('UPDATE store_applications SET status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP,review_note=? WHERE id=?', [decision, request.session.user_id, String(note).trim(), application.id]); run('UPDATE stores SET status=? WHERE id=?', [decision, application.store_id]); if (decision === 'approved') { const sellerRole = row('SELECT id FROM roles WHERE name="Seller"').id; run('UPDATE users SET role_id=? WHERE id=? AND role_id=(SELECT id FROM roles WHERE name="Customer")', [sellerRole, application.applicant_id]) } notify(application.applicant_id, 'store', 'Store application update', decision === 'approved' ? 'Your store was approved.' : `Your store was rejected${note ? `: ${note}` : '.'}`); audit(request.session.user_id, `store.application_${decision}`, 'store_application', application.id); save(); response.json({ ok: true }) })

app.post('/api/products', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => { const { title, storeId, category, price, old = price, image = '', color = '#eee', stock = 0 } = request.body ?? {}; const store = row('SELECT * FROM stores WHERE id=? AND status="approved" AND owner_id=?', [Number(storeId), request.session.user_id]); if (request.session.role === 'Seller' && !store) return response.status(403).json({ error: 'An approved store owned by you is required.' }); const amount = Number(price); const quantity = Number(stock); if (!title?.trim() || !category?.trim() || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(quantity) || quantity < 0) return response.status(400).json({ error: 'Valid title, category, price, and stock are required.' }); run('INSERT INTO products(title,store,merchant,category,price,old,image,color,seller_id,store_id) VALUES(?,?,?,?,?,?,?,?,?,?)', [title.trim(), store?.name ?? 'Platform', request.session.name, category.trim(), amount, Number(old) > 0 ? Number(old) : amount, String(image).trim(), String(color).trim(), request.session.user_id, store?.id ?? null]); const id = row('SELECT last_insert_rowid() AS id').id; run('INSERT INTO inventory(product_id,quantity) VALUES(?,?)', [id, quantity]); audit(request.session.user_id, 'product.created', 'product', id); save(); response.status(201).json(row(`${productBase} WHERE p.id=?`, [id])) })
app.put('/api/products/:id', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => {
  const product = row('SELECT * FROM products WHERE id=?', [Number(request.params.id)])
  if (!product) return response.status(404).json({ error: 'Product not found.' })
  if (request.session.role === 'Seller' && product.seller_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot edit another seller’s product.' })
  const updates = []
  const params = []
  for (const field of ['title', 'category', 'image', 'color']) {
    if (request.body[field] === undefined) continue
    if (typeof request.body[field] !== 'string' || !request.body[field].trim()) return response.status(400).json({ error: `${field} must not be empty.` })
    updates.push(`${field}=?`)
    params.push(request.body[field].trim())
  }
  for (const field of ['price', 'old']) {
    if (request.body[field] === undefined) continue
    const value = Number(request.body[field])
    if (!Number.isFinite(value) || value <= 0) return response.status(400).json({ error: `${field} must be a positive number.` })
    updates.push(`${field}=?`)
    params.push(value)
  }
  if (request.body.stock !== undefined) {
    const stock = Number(request.body.stock)
    if (!Number.isInteger(stock) || stock < 0) return response.status(400).json({ error: 'Stock must be a non-negative whole number.' })
  }
  if (updates.length) {
    params.push(product.id)
    run(`UPDATE products SET ${updates.join(',')} WHERE id=?`, params)
  }
  if (request.body.stock !== undefined) run('INSERT INTO inventory(product_id,quantity) VALUES(?,?) ON CONFLICT(product_id) DO UPDATE SET quantity=excluded.quantity', [product.id, Number(request.body.stock)])
  audit(request.session.user_id, 'product.updated', 'product', product.id, request.body)
  save()
  response.json(row(`${productBase} WHERE p.id=?`, [product.id]))
})
app.delete('/api/products/:id', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => { const product = row('SELECT * FROM products WHERE id=?', [Number(request.params.id)]); if (!product) return response.status(404).json({ error: 'Product not found.' }); if (request.session.role === 'Seller' && product.seller_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot delete another seller’s product.' }); run('UPDATE products SET active=0 WHERE id=?', [product.id]); audit(request.session.user_id, 'product.archived', 'product', product.id); save(); response.status(204).end() })

app.get('/api/reels', (_request, response) => response.json(readReels()))
app.post('/api/reels', auth, role('Seller', 'Admin', 'Super Admin'), reelUpload.single('video'), (request, response) => {
  const title = String(request.body?.title || '').trim()
  const caption = String(request.body?.caption || '').trim()
  const product = String(request.body?.product || '').trim()
  if (!request.file || !title || !caption) {
    removeUploadedFile(request.file)
    return response.status(400).json({ error: 'A video, title, and caption are required.' })
  }
  run('INSERT INTO reels(title,caption,product,media_url,seller_id) VALUES(?,?,?,?,?)', [title, caption, product, `/uploads/reels/${request.file.filename}`, request.session.user_id])
  const id = row('SELECT last_insert_rowid() AS id').id
  audit(request.session.user_id, 'reel.created', 'reel', id)
  save()
  response.status(201).json(readReels().find((reel) => reel.id === id))
})
app.put('/api/reels/:id', auth, role('Seller', 'Admin', 'Super Admin'), reelUpload.single('video'), (request, response) => {
  const reel = row('SELECT * FROM reels WHERE id=?', [Number(request.params.id)])
  if (!reel) {
    removeUploadedFile(request.file)
    return response.status(404).json({ error: 'Reel not found.' })
  }
  if (request.session.role === 'Seller' && reel.seller_id !== request.session.user_id) {
    removeUploadedFile(request.file)
    return response.status(403).json({ error: 'You cannot edit another seller’s reel.' })
  }
  const title = String(request.body?.title ?? reel.title).trim()
  const caption = String(request.body?.caption ?? reel.caption).trim()
  const product = String(request.body?.product ?? reel.product).trim()
  if (!title || !caption) {
    removeUploadedFile(request.file)
    return response.status(400).json({ error: 'A title and caption are required.' })
  }
  const mediaUrl = request.file ? `/uploads/reels/${request.file.filename}` : reel.media_url
  run('UPDATE reels SET title=?,caption=?,product=?,media_url=? WHERE id=?', [title, caption, product, mediaUrl, reel.id])
  audit(request.session.user_id, 'reel.updated', 'reel', reel.id)
  save()
  if (request.file) removeReelFile(reel.media_url)
  response.json(readReels().find((item) => item.id === reel.id))
})
app.delete('/api/reels/:id', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => {
  const reel = row('SELECT * FROM reels WHERE id=?', [Number(request.params.id)])
  if (!reel) return response.status(404).json({ error: 'Reel not found.' })
  if (request.session.role === 'Seller' && reel.seller_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot delete another seller’s reel.' })
  run('DELETE FROM reels WHERE id=?', [reel.id])
  audit(request.session.user_id, 'reel.deleted', 'reel', reel.id)
  save()
  removeReelFile(reel.media_url)
  response.status(204).end()
})
app.post('/api/reels/:id/like', auth, (request, response) => {
  const reelId = Number(request.params.id)
  if (typeof request.body?.liked !== 'boolean') return response.status(400).json({ error: 'A like state is required.' })
  if (!row('SELECT id FROM reels WHERE id=?', [reelId])) return response.status(404).json({ error: 'Reel not found.' })
  if (request.body.liked) {
    run('INSERT OR IGNORE INTO reel_likes(reel_id,user_id) VALUES(?,?)', [reelId, request.session.user_id])
    if (db.getRowsModified()) run('UPDATE reels SET likes=likes+1 WHERE id=?', [reelId])
  } else {
    run('DELETE FROM reel_likes WHERE reel_id=? AND user_id=?', [reelId, request.session.user_id])
    if (db.getRowsModified()) run('UPDATE reels SET likes=MAX(0,likes-1) WHERE id=?', [reelId])
  }
  save()
  response.json({ likes: row('SELECT likes FROM reels WHERE id=?', [reelId]).likes })
})

const cartFor = (userId) => { const cart = row('SELECT * FROM carts WHERE user_id=?', [userId]); if (!cart) return { items: [], subtotal: 0 }; const items = rows(`${productBase} JOIN cart_items c ON c.product_id=p.id WHERE c.cart_id=?`, [cart.id]).map((item) => { const quantity = row('SELECT quantity FROM cart_items WHERE cart_id=? AND product_id=?', [cart.id, item.id]).quantity; return { ...item, quantity, lineTotal: item.price * quantity } }); return { items, subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0) } }
app.get('/api/cart', auth, (request, response) => response.json(cartFor(request.session.user_id)))
app.post('/api/cart/items', auth, (request, response) => { const product = row(`${productBase} WHERE p.id=? AND p.active=1`, [Number(request.body?.productId)]); const quantity = Number(request.body?.quantity ?? 1); if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) return response.status(400).json({ error: 'Product is unavailable or quantity exceeds stock.' }); run('INSERT INTO carts(user_id) VALUES(?) ON CONFLICT(user_id) DO UPDATE SET updated_at=CURRENT_TIMESTAMP', [request.session.user_id]); const cartId = row('SELECT id FROM carts WHERE user_id=?', [request.session.user_id]).id; run('INSERT INTO cart_items(cart_id,product_id,quantity) VALUES(?,?,?) ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=excluded.quantity', [cartId, product.id, quantity]); save(); response.json(cartFor(request.session.user_id)) })
app.delete('/api/cart/items/:productId', auth, (request, response) => { const cart = row('SELECT id FROM carts WHERE user_id=?', [request.session.user_id]); if (cart) run('DELETE FROM cart_items WHERE cart_id=? AND product_id=?', [cart.id, Number(request.params.productId)]); save(); response.json(cartFor(request.session.user_id)) })
app.patch('/api/cart/items/:productId', auth, (request, response) => { const cart = row('SELECT id FROM carts WHERE user_id=?', [request.session.user_id]); const product = row(`${productBase} WHERE p.id=? AND p.active=1`, [Number(request.params.productId)]); const quantity = Number(request.body?.quantity); if (!cart || !product || !Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) return response.status(400).json({ error: 'Invalid quantity or unavailable product.' }); run('UPDATE cart_items SET quantity=? WHERE cart_id=? AND product_id=?', [quantity, cart.id, product.id]); save(); response.json(cartFor(request.session.user_id)) })

app.post('/api/delivery/fee-quote', auth, (request, response) => { const address = request.body?.address ?? {}; const cart = cartFor(request.session.user_id); if (!cart.items.length) return response.status(400).json({ error: 'Your cart is empty.' }); response.json(deliveryQuote(cart.subtotal, address)) })
app.get('/api/admin/delivery/fee-policy', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(deliveryPolicy()))
app.patch('/api/admin/delivery/fee-policy', auth, role('Admin', 'Super Admin'), (request, response) => { const values = ['baseFee', 'perKmFee', 'freeThreshold', 'agentFee'].map((key) => Number(request.body?.[key])); if (values.some((value) => !Number.isFinite(value) || value < 0)) return response.status(400).json({ error: 'Fee values must be non-negative numbers.' }); run('UPDATE delivery_fee_settings SET base_fee=?,per_km_fee=?,free_threshold=?,agent_fee=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=1', [...values, request.session.user_id]); audit(request.session.user_id, 'delivery.fee_policy_updated', 'delivery_fee_settings', 1, { baseFee: values[0], perKmFee: values[1], freeThreshold: values[2], agentFee: values[3] }); save(); response.json(deliveryPolicy()) })
app.post('/api/orders', auth, (request, response) => {
  const address = request.body?.address
  const paymentMethod = request.body?.paymentMethod || 'cash_on_delivery'
  const idempotencyKey = String(request.headers['x-idempotency-key'] || request.body?.idempotencyKey || '').trim().slice(0, 128)
  if (paymentMethod !== 'cash_on_delivery') return response.status(400).json({ error: 'Only cash on delivery is currently available.' })
  if (!address?.recipient_name || !address?.phone || !address?.address_line || !address?.city) return response.status(400).json({ error: 'A complete delivery address is required.' })
  if (idempotencyKey) {
    const existing = row('SELECT id FROM orders WHERE user_id=? AND idempotency_key=?', [request.session.user_id, idempotencyKey])
    if (existing) return response.status(201).json(orderView(existing.id, request.session))
  }
  const cart = cartFor(request.session.user_id)
  if (!cart.items.length) return response.status(400).json({ error: 'Your cart is empty.' })
  const quote = deliveryQuote(cart.subtotal, address)
  const deliveryFee = quote.deliveryFee
  let discount = 0
  const couponCode = String(request.body?.couponCode || '').trim().toUpperCase()
  if (couponCode) {
    const coupon = row('SELECT c.*,cr.id AS redemption_id FROM coupons c JOIN coupon_redemptions cr ON cr.coupon_id=c.id AND cr.user_id=? WHERE c.code=? AND cr.status="redeemed" AND cr.used_at IS NULL', [request.session.user_id, couponCode])
    if (!coupon) return response.status(400).json({ error: 'Coupon is not redeemed or is not valid for this account.' })
    if (coupon.status !== 'active' || (coupon.ends_at && coupon.ends_at <= new Date().toISOString())) return response.status(400).json({ error: 'Coupon is expired or inactive.' })
    if (cart.subtotal < Number(coupon.minimum_order || 0)) return response.status(400).json({ error: `Minimum order for this coupon is ${coupon.minimum_order} EGP.` })
    if (coupon.store_id && cart.items.some((item) => Number(item.store_id) !== Number(coupon.store_id))) return response.status(400).json({ error: 'This coupon does not apply to all stores in the cart.' })
    discount = coupon.discount_type === 'percent' ? cart.subtotal * Number(coupon.discount_value) / 100 : Number(coupon.discount_value)
    if (coupon.maximum_discount != null) discount = Math.min(discount, Number(coupon.maximum_discount))
    discount = Number(Math.min(discount, cart.subtotal).toFixed(2))
  }
  const total = Number((quote.total - discount).toFixed(2))
  const number = `Q-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`
  const invoiceNumber = `INV-${number}`
  try {
    run('BEGIN IMMEDIATE')
    if (idempotencyKey) {
      const existing = row('SELECT id FROM orders WHERE user_id=? AND idempotency_key=?', [request.session.user_id, idempotencyKey])
      if (existing) {
        run('COMMIT')
        return response.status(201).json(orderView(existing.id, request.session))
      }
    }
    for (const item of cart.items) {
      const stock = row('SELECT quantity FROM inventory WHERE product_id=?', [item.id])
      if (!stock || stock.quantity < item.quantity) throw new Error(`Insufficient stock for ${item.title}.`)
    }
    run('INSERT INTO orders(order_number,user_id,address_snapshot,subtotal,delivery_fee,total,delivery_fee_policy_snapshot,idempotency_key) VALUES(?,?,?,?,?,?,?,?)', [number, request.session.user_id, JSON.stringify(address), cart.subtotal, deliveryFee, total, JSON.stringify(quote.policy), idempotencyKey || null])
    const id = row('SELECT last_insert_rowid() AS id').id
    for (const item of cart.items) {
      run('INSERT INTO order_items(order_id,product_id,seller_id,title_snapshot,price,quantity,line_total) SELECT ?,id,seller_id,title,price,?,price*? FROM products WHERE id=?', [id, item.quantity, item.quantity, item.id])
      run('UPDATE inventory SET quantity=quantity-? WHERE product_id=?', [item.quantity, item.id])
    }
    run('INSERT INTO order_status_history(order_id,status,changed_by) VALUES(?,?,?)', [id, 'Pending', request.session.user_id])
    run('INSERT INTO payments(order_id,method,status,amount) VALUES(?,?,?,?)', [id, paymentMethod, 'pending', total])
    run('INSERT INTO invoices(order_id,invoice_number,customer_snapshot,seller_snapshot,subtotal,delivery_fee,discount,total,payment_method) SELECT ?,?,?,?,?,?,?,?,? FROM users WHERE id=?', [id, invoiceNumber, JSON.stringify({ name: request.session.name, email: request.session.email, phone: address.phone }), JSON.stringify(cart.items.map((item) => ({ sellerId: item.seller_id, store: item.store_name }))), cart.subtotal, deliveryFee, discount, total, paymentMethod, request.session.user_id])
    run('INSERT INTO transactions(order_id,user_id,type,amount,status) VALUES(?,?,?,?,?)', [id, request.session.user_id, 'order', total, 'pending'])
    if (couponCode) {
      const usedCount = row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE coupon_id=(SELECT id FROM coupons WHERE code=?) AND used_at IS NOT NULL', [couponCode])?.count || 0
      const coupon = row('SELECT * FROM coupons WHERE code=?', [couponCode])
      if (usedCount >= coupon.usage_limit) throw new Error('This coupon has reached its usage limit.')
      run('UPDATE coupon_redemptions SET status="used",order_id=?,used_at=CURRENT_TIMESTAMP WHERE coupon_id=(SELECT id FROM coupons WHERE code=?) AND user_id=? AND used_at IS NULL', [id, couponCode, request.session.user_id])
    }
    run('DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE user_id=?)', [request.session.user_id])
    notify(request.session.user_id, 'order', 'Order created', `Your order ${number} was created successfully.`)
    audit(request.session.user_id, 'order.created', 'order', id, { total, invoiceNumber, deliveryFee, idempotencyKey })
    run('COMMIT')
    save()
    response.status(201).json(orderView(id, request.session))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to create order.' })
  }
})
app.get('/api/orders', auth, (request, response) => { const filter = request.session.role === 'Customer' ? 'o.user_id=?' : request.session.role === 'Seller' ? 'EXISTS(SELECT 1 FROM order_items oi WHERE oi.order_id=o.id AND oi.seller_id=?)' : '1=1'; const params = ['Customer', 'Seller'].includes(request.session.role) ? [request.session.user_id] : []; const orders = rows(`SELECT o.* FROM orders o WHERE ${filter} ORDER BY o.id DESC`, params); response.json(orders.map((order) => orderView(order.id, request.session))) })
app.get('/api/orders/:id', auth, (request, response) => { const order = row('SELECT * FROM orders WHERE id=?', [Number(request.params.id)]); if (!order) return response.status(404).json({ error: 'Order not found.' }); const canView = ['Admin', 'Super Admin'].includes(request.session.role) || order.user_id === request.session.user_id || (request.session.role === 'Seller' && row('SELECT 1 FROM order_items WHERE order_id=? AND seller_id=?', [order.id, request.session.user_id])); if (!canView) return response.status(403).json({ error: 'You cannot view this order.' }); response.json(orderView(order.id, request.session)) })
app.get('/api/orders/:id/invoice', auth, (request, response) => { const order = row('SELECT * FROM orders WHERE id=?', [Number(request.params.id)]); if (!order || (order.user_id !== request.session.user_id && !['Admin', 'Super Admin'].includes(request.session.role))) return response.status(404).json({ error: 'Invoice not found.' }); const invoice = row('SELECT * FROM invoices WHERE order_id=?', [order.id]); if (!invoice) return response.status(404).json({ error: 'Invoice is not available.' }); response.setHeader('Content-Disposition', `attachment; filename="${invoice.invoice_number}.json"`); response.json({ ...invoice, order: orderView(order.id, request.session) }) })
app.get('/api/orders/:id/invoice/print', auth, (request, response) => {
  const order = row('SELECT * FROM orders WHERE id=?', [Number(request.params.id)])
  if (!order || (order.user_id !== request.session.user_id && !['Admin', 'Super Admin'].includes(request.session.role))) return response.status(404).json({ error: 'Invoice not found.' })
  const invoice = row('SELECT * FROM invoices WHERE order_id=?', [order.id])
  if (!invoice) return response.status(404).json({ error: 'Invoice is not available.' })
  const items = rows('SELECT * FROM order_items WHERE order_id=? ORDER BY id', [order.id])
  const customer = JSON.parse(invoice.customer_snapshot)
  const seller = JSON.parse(invoice.seller_snapshot)
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
  const rowsHtml = items.map((item) => `<tr><td>${escapeHtml(item.title_snapshot)}</td><td>${item.quantity}</td><td>${Number(item.price).toFixed(2)} EGP</td><td>${Number(item.line_total).toFixed(2)} EGP</td></tr>`).join('')
  response.setHeader('Content-Type', 'text/html; charset=utf-8')
  response.send(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(invoice.invoice_number)}</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#172235}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:10px;text-align:right}tfoot td{font-weight:bold}.totals{margin-inline-start:auto;width:320px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">طباعة / حفظ PDF</button><h1>Quorb</h1><h2>فاتورة ${escapeHtml(invoice.invoice_number)}</h2><p>رقم الطلب: ${escapeHtml(order.order_number)}</p><p>العميل: ${escapeHtml(customer.name)} — ${escapeHtml(customer.phone)}</p><p>المتجر: ${escapeHtml(seller.map((item) => item.store).filter(Boolean).join('، '))}</p><p>التاريخ: ${escapeHtml(invoice.issued_at)} | طريقة الدفع: ${escapeHtml(invoice.payment_method)}</p><table><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rowsHtml}</tbody></table><table class="totals"><tbody><tr><td>إجمالي المنتجات</td><td>${Number(invoice.subtotal).toFixed(2)} EGP</td></tr><tr><td>رسوم التوصيل</td><td>${Number(invoice.delivery_fee).toFixed(2)} EGP</td></tr><tr><td>الخصم</td><td>${Number(invoice.discount).toFixed(2)} EGP</td></tr><tr><td>الإجمالي النهائي</td><td>${Number(invoice.total).toFixed(2)} EGP</td></tr></tbody></table></body></html>`)
})
app.post('/api/orders/:id/refund', auth, role('Admin', 'Super Admin'), (request, response) => {
  const order = row('SELECT * FROM orders WHERE id=?', [Number(request.params.id)])
  if (!order) return response.status(404).json({ error: 'Order not found.' })
  const reason = String(request.body?.reason || '').trim()
  if (!reason) return response.status(400).json({ error: 'A refund reason is required.' })
  if (!['Delivered','Out for Delivery','Failed Delivery'].includes(order.status)) return response.status(409).json({ error: 'This order is not eligible for the refund workflow.' })
  try {
    run('BEGIN IMMEDIATE')
    run('UPDATE orders SET status="Cancelled",updated_at=CURRENT_TIMESTAMP WHERE id=?', [order.id])
    run('INSERT INTO order_status_history(order_id,status,changed_by,note) VALUES(?,?,?,?)', [order.id, 'Cancelled', request.session.user_id, reason])
    run('UPDATE inventory SET quantity=quantity+(SELECT quantity FROM order_items WHERE order_id=? AND product_id=inventory.product_id) WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=?)', [order.id, order.id])
    run('UPDATE payments SET status="refunded" WHERE order_id=?', [order.id])
    run('UPDATE transactions SET status="refunded" WHERE order_id=?', [order.id])
    reverseQCoins(order.id)
    notify(order.user_id, 'order', 'Order refunded', `Order ${order.order_number} was refunded.`)
    audit(request.session.user_id, 'order.refunded', 'order', order.id, { reason })
    run('COMMIT')
    save()
    response.json(orderView(order.id, request.session))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to refund order.' })
  }
})
app.post('/api/orders/:id/cancel', auth, (request, response) => {
  const order = row('SELECT * FROM orders WHERE id=? AND user_id=?', [Number(request.params.id), request.session.user_id])
  if (!order) return response.status(404).json({ error: 'Order not found.' })
  if (!['Pending', 'Confirmed'].includes(order.status)) return response.status(409).json({ error: 'This order can no longer be cancelled.' })
  const reason = String(request.body?.reason || '').trim()
  if (!reason) return response.status(400).json({ error: 'A cancellation reason is required.' })
  try {
    run('BEGIN IMMEDIATE')
    run('UPDATE orders SET status="Cancelled",updated_at=CURRENT_TIMESTAMP WHERE id=?', [order.id])
    run('INSERT INTO order_status_history(order_id,status,changed_by,note) VALUES(?,?,?,?)', [order.id, 'Cancelled', request.session.user_id, reason])
    run('UPDATE inventory SET quantity=quantity+(SELECT quantity FROM order_items WHERE order_id=? AND product_id=inventory.product_id) WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=?)', [order.id, order.id])
    run('UPDATE payments SET status="cancelled" WHERE order_id=?', [order.id])
    run('UPDATE transactions SET status="cancelled" WHERE order_id=?', [order.id])
    notify(request.session.user_id, 'order', 'Order cancelled', `Order ${order.order_number} was cancelled.`)
    audit(request.session.user_id, 'order.cancelled', 'order', order.id, { reason })
    run('COMMIT')
    save()
    response.json(orderView(order.id, request.session))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to cancel order.' })
  }
})
app.patch('/api/orders/:id/status', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => {
  const { status, note = '' } = request.body ?? {}
  const order = row('SELECT * FROM orders WHERE id=?', [Number(request.params.id)])
  if (!order) return response.status(404).json({ error: 'Order not found.' })
  if (request.session.role === 'Seller' && !row('SELECT 1 FROM order_items WHERE order_id=? AND seller_id=?', [order.id, request.session.user_id])) return response.status(403).json({ error: 'This order does not belong to your store.' })
  const transitions = {
    Pending: ['Confirmed', 'Rejected', 'Cancelled'],
    Confirmed: ['Preparing', 'Rejected', 'Cancelled'],
    Preparing: ['Ready for Pickup', 'Cancelled', 'Rejected'],
    'Ready for Pickup': ['Out for Delivery', 'Cancelled'],
    'Out for Delivery': ['Delivered', 'Failed Delivery'],
  }
  if (!transitions[order.status]?.includes(status) || order.status === status) return response.status(409).json({ error: `Status transition from ${order.status} to ${status} is not allowed.` })
  if (['Rejected', 'Cancelled'].includes(status) && !String(note).trim()) return response.status(400).json({ error: `A reason is required to mark the order ${status}.` })
  if (['Out for Delivery', 'Delivered', 'Failed Delivery'].includes(status) && request.session.role !== 'Admin' && request.session.role !== 'Super Admin') return response.status(403).json({ error: 'Delivery status must be updated by delivery or administration.' })
  try {
    run('BEGIN IMMEDIATE')
    run('UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?', [status, order.id])
    run('INSERT INTO order_status_history(order_id,status,changed_by,note) VALUES(?,?,?,?)', [order.id, status, request.session.user_id, String(note).trim()])
    if (['Cancelled', 'Rejected'].includes(status)) {
      run('UPDATE inventory SET quantity=quantity+(SELECT quantity FROM order_items WHERE order_id=? AND product_id=inventory.product_id) WHERE product_id IN (SELECT product_id FROM order_items WHERE order_id=?)', [order.id, order.id])
      run('UPDATE payments SET status="cancelled" WHERE order_id=?', [order.id])
      run('UPDATE transactions SET status="cancelled" WHERE order_id=?', [order.id])
    }
    if (status === 'Delivered') {
      run('UPDATE payments SET status="paid" WHERE order_id=?', [order.id])
      run('UPDATE transactions SET status="completed" WHERE order_id=?', [order.id])
      grantQCoins(order.id)
    }
    notify(order.user_id, 'order', 'Order status updated', `Your order ${order.order_number} is now ${status}.`)
    audit(request.session.user_id, 'order.status_changed', 'order', order.id, { status, note: String(note).trim() })
    run('COMMIT')
    save()
    response.json(orderView(order.id, request.session))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to update order status.' })
  }
})

app.post('/api/orders/:id/delivery-task', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => {
  const orderId = Number(request.params.id)
  const order = row('SELECT * FROM orders WHERE id=?', [orderId])
  if (!order) return response.status(404).json({ error: 'Order not found.' })
  if (request.session.role === 'Seller' && !row('SELECT 1 FROM order_items WHERE order_id=? AND seller_id=?', [orderId, request.session.user_id])) return response.status(403).json({ error: 'This order does not belong to your store.' })
  if (order.status !== 'Ready for Pickup') return response.status(409).json({ error: 'Order must be ready for pickup before creating a delivery task.' })
  if (row('SELECT id FROM delivery_tasks WHERE order_id=?', [orderId])) return response.status(409).json({ error: 'A delivery task already exists for this order.' })
  const pickup = row('SELECT s.address FROM order_items oi JOIN products p ON p.id=oi.product_id LEFT JOIN stores s ON s.id=p.store_id WHERE oi.order_id=? LIMIT 1', [orderId])
  const address = JSON.parse(order.address_snapshot)
  try {
    run('BEGIN IMMEDIATE')
    run('INSERT INTO delivery_tasks(order_id,pickup_address,dropoff_address,dropoff_lat,dropoff_lng) VALUES(?,?,?,?,?)', [orderId, pickup?.address || 'Store pickup location', order.address_snapshot, Number.isFinite(Number(address.latitude)) ? Number(address.latitude) : null, Number.isFinite(Number(address.longitude)) ? Number(address.longitude) : null])
    const id = row('SELECT last_insert_rowid() AS id').id
    run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [id, 'Assigned', request.session.user_id, 'Task created from the store order workflow'])
    audit(request.session.user_id, 'delivery.task_created', 'delivery_task', id, { orderId })
    run('COMMIT')
    save()
    notify(order.user_id, 'delivery', 'Delivery task created', `A courier task was created for order ${order.order_number}.`)
    response.status(201).json(deliveryTaskView(id))
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to create delivery task.' })
  }
})

const deliveryTaskView = (taskId) => { const task = row('SELECT t.*,a.user_id AS agent_user_id,a.location_sharing,u.name AS agent_name,o.order_number,o.user_id AS customer_id FROM delivery_tasks t JOIN orders o ON o.id=t.order_id LEFT JOIN delivery_agents a ON a.id=t.agent_id LEFT JOIN users u ON u.id=a.user_id WHERE t.id=?', [taskId]); if (!task) return null; if (task.status === 'Delivered' && task.agent_id) { const policy = deliveryPolicy(); run('INSERT OR IGNORE INTO delivery_earnings(task_id,agent_id,amount) VALUES(?,?,?)', [task.id, task.agent_id, policy.agent_fee]); save() } return { ...task, earning: row('SELECT * FROM delivery_earnings WHERE task_id=?', [taskId]) || null, history: rows('SELECT * FROM delivery_task_history WHERE task_id=? ORDER BY id', [taskId]), locations: rows('SELECT * FROM delivery_location_history WHERE task_id=? ORDER BY id', [taskId]) } }
app.post('/api/delivery/apply', auth, (request, response) => { const { vehicleType, phone, coverageArea } = request.body ?? {}; if (![vehicleType, phone, coverageArea].every((value) => typeof value === 'string' && value.trim())) return response.status(400).json({ error: 'Vehicle type, phone, and coverage area are required.' }); if (row('SELECT id FROM delivery_applications WHERE applicant_id=? AND status IN ("pending","approved")', [request.session.user_id])) return response.status(409).json({ error: 'A delivery application already exists.' }); run('INSERT INTO delivery_applications(applicant_id,vehicle_type,phone,coverage_area) VALUES(?,?,?,?)', [request.session.user_id, vehicleType.trim(), phone.trim(), coverageArea.trim()]); const id = row('SELECT last_insert_rowid() AS id').id; audit(request.session.user_id, 'delivery.application_created', 'delivery_application', id); save(); response.status(201).json(row('SELECT * FROM delivery_applications WHERE id=?', [id])) })
app.get('/api/delivery/mine', auth, (request, response) => response.json({ application: row('SELECT * FROM delivery_applications WHERE applicant_id=? ORDER BY id DESC LIMIT 1', [request.session.user_id]) || null, agent: row('SELECT * FROM delivery_agents WHERE user_id=?', [request.session.user_id]) || null }))
app.get('/api/admin/delivery-applications', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT a.*,u.name,u.email FROM delivery_applications a JOIN users u ON u.id=a.applicant_id ORDER BY a.id DESC')))
app.post('/api/admin/delivery-applications/:id/review', auth, role('Admin', 'Super Admin'), (request, response) => { const { decision, note = '' } = request.body ?? {}; const application = row('SELECT * FROM delivery_applications WHERE id=? AND status="pending"', [Number(request.params.id)]); if (!application || !['approved', 'rejected'].includes(decision)) return response.status(400).json({ error: 'Invalid or already reviewed application.' }); run('UPDATE delivery_applications SET status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP,review_note=? WHERE id=?', [decision, request.session.user_id, String(note).trim(), application.id]); if (decision === 'approved') { const deliveryRole = row('SELECT id FROM roles WHERE name="Delivery"').id; run('UPDATE users SET role_id=? WHERE id=?', [deliveryRole, application.applicant_id]); run('INSERT INTO delivery_agents(user_id,vehicle_type,phone,coverage_area) VALUES(?,?,?,?)', [application.applicant_id, application.vehicle_type, application.phone, application.coverage_area]) } notify(application.applicant_id, 'delivery', 'Delivery application update', decision === 'approved' ? 'Your delivery application was approved.' : `Your delivery application was rejected${note ? `: ${note}` : '.'}`); audit(request.session.user_id, `delivery.application_${decision}`, 'delivery_application', application.id); save(); response.json({ ok: true }) })
app.get('/api/admin/delivery/tasks', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT t.*,o.order_number,o.status AS order_status,u.name AS customer_name,a.user_id AS agent_user_id,au.name AS agent_name FROM delivery_tasks t JOIN orders o ON o.id=t.order_id JOIN users u ON u.id=o.user_id LEFT JOIN delivery_agents a ON a.id=t.agent_id LEFT JOIN users au ON au.id=a.user_id ORDER BY t.id DESC').map((task) => deliveryTaskView(task.id))))
app.get('/api/admin/delivery/agents', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT a.*,u.name,u.email FROM delivery_agents a JOIN users u ON u.id=a.user_id ORDER BY a.id DESC')))
app.patch('/api/admin/delivery/agents/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const status = String(request.body?.status || ''); if (!['available', 'busy', 'offline'].includes(status)) return response.status(400).json({ error: 'Invalid delivery agent status.' }); const agent = row('SELECT * FROM delivery_agents WHERE id=?', [Number(request.params.id)]); if (!agent) return response.status(404).json({ error: 'Delivery agent not found.' }); run('UPDATE delivery_agents SET status=? WHERE id=?', [status, agent.id]); audit(request.session.user_id, 'delivery.agent_status_changed', 'delivery_agent', agent.id, { status }); save(); response.json(row('SELECT a.*,u.name,u.email FROM delivery_agents a JOIN users u ON u.id=a.user_id WHERE a.id=?', [agent.id])) })
app.post('/api/admin/delivery/tasks', auth, role('Admin', 'Super Admin'), (request, response) => { const orderId = Number(request.body?.orderId); const order = row('SELECT o.*,s.address AS pickup_address FROM orders o JOIN order_items oi ON oi.order_id=o.id LEFT JOIN stores s ON s.id=(SELECT store_id FROM products WHERE id=oi.product_id) WHERE o.id=? LIMIT 1', [orderId]); if (!order) return response.status(404).json({ error: 'Order not found.' }); if (row('SELECT id FROM delivery_tasks WHERE order_id=?', [orderId])) return response.status(409).json({ error: 'A delivery task already exists for this order.' }); if (!['Ready for Pickup'].includes(order.status)) return response.status(409).json({ error: 'Order must be ready for pickup before creating a delivery task.' }); const address = JSON.parse(order.address_snapshot); run('INSERT INTO delivery_tasks(order_id,pickup_address,dropoff_address,dropoff_lat,dropoff_lng) VALUES(?,?,?,?,?)', [orderId, order.pickup_address || 'Store pickup location', order.address_snapshot, Number.isFinite(Number(address.latitude)) ? Number(address.latitude) : null, Number.isFinite(Number(address.longitude)) ? Number(address.longitude) : null]); const id = row('SELECT last_insert_rowid() AS id').id; run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [id, 'Assigned', request.session.user_id, 'Task created by administration']); audit(request.session.user_id, 'delivery.task_created', 'delivery_task', id, { orderId }); save(); response.status(201).json(deliveryTaskView(id)) })
app.patch('/api/admin/delivery/tasks/:id/assign', auth, role('Admin', 'Super Admin'), (request, response) => { const task = row('SELECT * FROM delivery_tasks WHERE id=?', [Number(request.params.id)]); const agent = row('SELECT * FROM delivery_agents WHERE id=? AND status<>"offline"', [Number(request.body?.agentId)]); if (!task || !agent) return response.status(404).json({ error: 'Task or available delivery agent not found.' }); run('UPDATE delivery_tasks SET agent_id=?,status="Assigned",assigned_at=CURRENT_TIMESTAMP WHERE id=?', [agent.id, task.id]); run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [task.id, 'Assigned', request.session.user_id, `Assigned to delivery agent ${agent.user_id}`]); notify(agent.user_id, 'delivery', 'New delivery task', `Delivery task for order ${task.order_id} is assigned to you.`); audit(request.session.user_id, 'delivery.task_assigned', 'delivery_task', task.id, { agentId: agent.id }); save(); response.json(deliveryTaskView(task.id)) })
app.get('/api/delivery/tasks', auth, role('Delivery', 'Admin', 'Super Admin'), (request, response) => { const filter = ['Admin', 'Super Admin'].includes(request.session.role) ? '' : ' WHERE a.user_id=?'; const params = filter ? [request.session.user_id] : []; response.json(rows(`SELECT t.id FROM delivery_tasks t LEFT JOIN delivery_agents a ON a.id=t.agent_id${filter} ORDER BY t.id DESC`, params).map((task) => deliveryTaskView(task.id))) })
app.post('/api/delivery/tasks/:id/accept', auth, role('Delivery'), (request, response) => { const task = row('SELECT t.*,a.id AS agent_id,a.user_id FROM delivery_tasks t JOIN delivery_agents a ON a.id=t.agent_id WHERE t.id=? AND a.user_id=?', [Number(request.params.id), request.session.user_id]); if (!task) return response.status(404).json({ error: 'Assigned delivery task not found.' }); if (task.status !== 'Assigned') return response.status(409).json({ error: 'This task is no longer awaiting acceptance.' }); run('UPDATE delivery_tasks SET status="Accepted",accepted_at=CURRENT_TIMESTAMP WHERE id=?', [task.id]); run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [task.id, 'Accepted', request.session.user_id, String(request.body?.note || '').trim()]); audit(request.session.user_id, 'delivery.task_accepted', 'delivery_task', task.id); save(); response.json(deliveryTaskView(task.id)) })
app.post('/api/delivery/tasks/:id/reject', auth, role('Delivery'), (request, response) => { const task = row('SELECT t.* FROM delivery_tasks t JOIN delivery_agents a ON a.id=t.agent_id WHERE t.id=? AND a.user_id=?', [Number(request.params.id), request.session.user_id]); if (!task || task.status !== 'Assigned') return response.status(409).json({ error: 'This task cannot be rejected.' }); run('UPDATE delivery_tasks SET status="Rejected",agent_id=NULL WHERE id=?', [task.id]); run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [task.id, 'Rejected', request.session.user_id, String(request.body?.reason || 'Rejected by delivery agent').trim()]); audit(request.session.user_id, 'delivery.task_rejected', 'delivery_task', task.id); save(); response.json(deliveryTaskView(task.id)) })
app.patch('/api/delivery/tasks/:id/status', auth, role('Delivery', 'Admin', 'Super Admin'), (request, response) => { const task = row('SELECT t.*,a.user_id AS agent_user_id FROM delivery_tasks t LEFT JOIN delivery_agents a ON a.id=t.agent_id WHERE t.id=?', [Number(request.params.id)]); const status = String(request.body?.status || ''); const allowed = ['Accepted', 'Picked Up', 'Out for Delivery', 'Delivered', 'Failed']; if (!task || !allowed.includes(status)) return response.status(400).json({ error: 'Invalid task or delivery status.' }); const transitions = { Assigned: ['Accepted'], Accepted: ['Picked Up', 'Failed'], 'Picked Up': ['Out for Delivery', 'Failed'], 'Out for Delivery': ['Delivered', 'Failed'] }; if (!transitions[task.status]?.includes(status)) return response.status(409).json({ error: `Delivery status transition from ${task.status} to ${status} is not allowed.` }); if (request.session.role === 'Delivery' && task.agent_user_id !== request.session.user_id) return response.status(403).json({ error: 'This task is not assigned to you.' }); if (status === 'Delivered' && !String(request.body?.proofNote || '').trim()) return response.status(400).json({ error: 'Delivery proof note is required.' }); if (status === 'Failed' && !String(request.body?.note || '').trim()) return response.status(400).json({ error: 'A failed-delivery reason is required.' }); run('BEGIN IMMEDIATE'); try { run('UPDATE delivery_tasks SET status=?,picked_up_at=CASE WHEN ?="Picked Up" THEN CURRENT_TIMESTAMP ELSE picked_up_at END,delivered_at=CASE WHEN ?="Delivered" THEN CURRENT_TIMESTAMP ELSE delivered_at END,proof_note=CASE WHEN ?="Delivered" THEN ? ELSE proof_note END WHERE id=?', [status, status, status, status, String(request.body?.proofNote || '').trim(), task.id]); run('INSERT INTO delivery_task_history(task_id,status,changed_by,note) VALUES(?,?,?,?)', [task.id, status, request.session.user_id, String(request.body?.note || '').trim()]); const orderStatus = status === 'Picked Up' ? 'Out for Delivery' : status === 'Out for Delivery' ? 'Out for Delivery' : status === 'Delivered' ? 'Delivered' : status === 'Failed' ? 'Failed Delivery' : null; if (orderStatus) { run('UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?', [orderStatus, task.order_id]); run('INSERT INTO order_status_history(order_id,status,changed_by,note) VALUES(?,?,?,?)', [task.order_id, orderStatus, request.session.user_id, `Delivery task ${status}`]); if (status === 'Delivered') { run('UPDATE payments SET status="paid" WHERE order_id=?', [task.order_id]); run('UPDATE transactions SET status="completed" WHERE order_id=?', [task.order_id]); grantQCoins(task.order_id) } const order = row('SELECT user_id,order_number FROM orders WHERE id=?', [task.order_id]); notify(order.user_id, 'delivery', 'Delivery update', `Your order ${order.order_number} is now ${orderStatus}.`) } audit(request.session.user_id, 'delivery.task_status_changed', 'delivery_task', task.id, { status }); run('COMMIT'); save(); response.json(deliveryTaskView(task.id)) } catch (error) { try { run('ROLLBACK') } catch {} response.status(400).json({ error: error.message || 'Unable to update delivery task.' }) } })
app.post('/api/delivery/tasks/:id/location', auth, role('Delivery'), (request, response) => { const task = row('SELECT t.id AS task_id,a.id AS agent_id,a.user_id,a.location_sharing FROM delivery_tasks t JOIN delivery_agents a ON a.id=t.agent_id WHERE t.id=? AND a.user_id=?', [Number(request.params.id), request.session.user_id]); const latitude = Number(request.body?.latitude); const longitude = Number(request.body?.longitude); if (!task || task.location_sharing !== 1) return response.status(403).json({ error: 'Location sharing is disabled.' }); if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return response.status(400).json({ error: 'A valid delivery location is required.' }); run('UPDATE delivery_tasks SET current_lat=?,current_lng=?,current_note=? WHERE id=?', [latitude, longitude, String(request.body?.note || '').trim(), task.task_id]); run('INSERT INTO delivery_location_history(task_id,agent_id,latitude,longitude,note) VALUES(?,?,?,?,?)', [task.task_id, task.agent_id, latitude, longitude, String(request.body?.note || '').trim()]); save(); response.json(deliveryTaskView(task.task_id)) })
app.patch('/api/delivery/location-sharing', auth, role('Delivery'), (request, response) => { const enabled = request.body?.enabled === true; run('UPDATE delivery_agents SET location_sharing=? WHERE user_id=?', [enabled ? 1 : 0, request.session.user_id]); save(); response.json(row('SELECT * FROM delivery_agents WHERE user_id=?', [request.session.user_id])) })
app.get('/api/delivery/earnings', auth, role('Delivery'), (request, response) => response.json(rows('SELECT e.*,t.order_id,t.status AS task_status FROM delivery_earnings e JOIN delivery_tasks t ON t.id=e.task_id WHERE e.agent_id=(SELECT id FROM delivery_agents WHERE user_id=?) ORDER BY e.id DESC', [request.session.user_id])))
app.get('/api/admin/delivery/earnings', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT e.*,t.order_id,u.name AS agent_name,u.email FROM delivery_earnings e JOIN delivery_tasks t ON t.id=e.task_id JOIN delivery_agents a ON a.id=e.agent_id JOIN users u ON u.id=a.user_id ORDER BY e.id DESC')))
app.post('/api/admin/delivery/earnings/:id/settle', auth, role('Admin', 'Super Admin'), (request, response) => { const reference = String(request.body?.settlementReference || '').trim(); if (!reference) return response.status(400).json({ error: 'A settlement reference is required.' }); const earning = row('SELECT * FROM delivery_earnings WHERE id=?', [Number(request.params.id)]); if (!earning) return response.status(404).json({ error: 'Delivery earning not found.' }); if (earning.status === 'settled') return response.status(409).json({ error: 'This earning is already settled.' }); run('UPDATE delivery_earnings SET status="settled",settlement_reference=?,settled_at=CURRENT_TIMESTAMP WHERE id=? AND status="accrued"', [reference, earning.id]); audit(request.session.user_id, 'delivery.earning_settled', 'delivery_earning', earning.id, { reference }); save(); response.json(row('SELECT * FROM delivery_earnings WHERE id=?', [earning.id])) })
app.get('/api/wallet', auth, (request, response) => { ensureWallet(request.session.user_id); const wallet = row('SELECT * FROM wallets WHERE user_id=?', [request.session.user_id]); const qcoin = qCoinSummary(request.session.user_id); const transactions = rows('SELECT * FROM wallet_transactions WHERE user_id=? ORDER BY id DESC LIMIT 100', [request.session.user_id]); save(); response.json({ wallet, qcoin, transactions }) })
app.get('/api/rewards', auth, (request, response) => { const qcoin = qCoinSummary(request.session.user_id); const ledger = rows('SELECT * FROM q_coin_transactions WHERE user_id=? ORDER BY id DESC LIMIT 100', [request.session.user_id]); const coupons = rows('SELECT * FROM coupons WHERE status="active" AND (ends_at IS NULL OR ends_at>CURRENT_TIMESTAMP) ORDER BY id DESC'); const redemptions = rows('SELECT cr.*,c.title,c.discount_type,c.discount_value,c.minimum_order,c.maximum_discount,c.ends_at FROM coupon_redemptions cr JOIN coupons c ON c.id=cr.coupon_id WHERE cr.user_id=? ORDER BY cr.id DESC', [request.session.user_id]); const rule = row('SELECT * FROM reward_rules WHERE id=1'); const tiers = rows('SELECT * FROM reward_tiers WHERE active=1 ORDER BY minimum_spend ASC'); save(); response.json({ qcoin, ledger, coupons, redemptions, rule, tiers }) })
// Replaced below by a formatted atomic redemption route.
 /* LEGACY REMAINDER
(request, response) => { const couponId = Number(request.params.id); try { run('BEGIN IMMEDIATE'); const coupon = row('SELECT * FROM coupons WHERE id=? AND status="active"', [couponId]); if (!coupon) { run('ROLLBACK'); return response.status(404).json({ error: 'Coupon is not available.' } }); if (coupon.ends_at && coupon.ends_at <= new Date().toISOString()) { run('ROLLBACK'); return response.status(409).json({ error: 'This coupon has expired.' } }); const usedByUser = row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE coupon_id=? AND user_id=?', [couponId, request.session.user_id])?.count || 0; if (usedByUser >= coupon.per_user_limit) { run('ROLLBACK'); return response.status(409).json({ error: 'You have reached the limit for this coupon.' } }); const globalUsed = row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE coupon_id=? AND used_at IS NOT NULL', [couponId])?.count || 0; if (globalUsed >= coupon.usage_limit) { run('ROLLBACK'); return response.status(409).json({ error: 'This coupon is no longer available.' } }); ensureWallet(request.session.user_id); const account = qCoinSummary(request.session.user_id); if (account.available < coupon.coin_cost) throw new Error('Not enough Q Coins.'); const reference = `coupon-redeem:${randomUUID()}`; run('UPDATE q_coin_accounts SET available=available-?,used=used+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?', [coupon.coin_cost, coupon.coin_cost, request.session.user_id]); run('INSERT INTO q_coin_transactions(user_id,type,amount,balance_after,reference,metadata) VALUES(?,?,?,?,?,?)', [request.session.user_id, 'redeemed_coupon', -coupon.coin_cost, account.available - coupon.coin_cost, reference, JSON.stringify({ couponId, code: coupon.code })]); run('INSERT INTO coupon_redemptions(coupon_id,user_id,code,reference) VALUES(?,?,?,?)', [couponId, request.session.user_id, coupon.code, reference]); notify(request.session.user_id, 'coupon', 'Coupon redeemed', `You redeemed coupon ${coupon.code}.`); audit(request.session.user_id, 'coupon.redeemed', 'coupon', couponId, { code: coupon.code, coinCost: coupon.coin_cost }); run('COMMIT'); save(); response.status(201).json({ coupon, reference }); } catch (error) { try { run('ROLLBACK') } catch {}; response.status(400).json({ error: error.message || 'Unable to redeem coupon.' }) } })
*/
app.post('/api/rewards/coupons/:id/redeem', auth, (request, response) => {
  const couponId = Number(request.params.id)
  try {
    run('BEGIN IMMEDIATE')
    const coupon = row('SELECT * FROM coupons WHERE id=? AND status="active"', [couponId])
    if (!coupon) {
      run('ROLLBACK')
      return response.status(404).json({ error: 'Coupon is not available.' })
    }
    if (coupon.ends_at && coupon.ends_at <= new Date().toISOString()) {
      run('ROLLBACK')
      return response.status(409).json({ error: 'This coupon has expired.' })
    }
    const usedByUser = row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE coupon_id=? AND user_id=?', [couponId, request.session.user_id])?.count || 0
    if (usedByUser >= coupon.per_user_limit) {
      run('ROLLBACK')
      return response.status(409).json({ error: 'You have reached the limit for this coupon.' })
    }
    const globalUsed = row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE coupon_id=? AND used_at IS NOT NULL', [couponId])?.count || 0
    if (globalUsed >= coupon.usage_limit) {
      run('ROLLBACK')
      return response.status(409).json({ error: 'This coupon is no longer available.' })
    }
    ensureWallet(request.session.user_id)
    const account = qCoinSummary(request.session.user_id)
    if (account.available < coupon.coin_cost) throw new Error('Not enough Q Coins.')
    const reference = `coupon-redeem:${randomUUID()}`
    run('UPDATE q_coin_accounts SET available=available-?,used=used+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?', [coupon.coin_cost, coupon.coin_cost, request.session.user_id])
    run('INSERT INTO q_coin_transactions(user_id,type,amount,balance_after,reference,metadata) VALUES(?,?,?,?,?,?)', [request.session.user_id, 'redeemed_coupon', -coupon.coin_cost, account.available - coupon.coin_cost, reference, JSON.stringify({ couponId, code: coupon.code })])
    run('INSERT INTO coupon_redemptions(coupon_id,user_id,code,reference) VALUES(?,?,?,?)', [couponId, request.session.user_id, coupon.code, reference])
    notify(request.session.user_id, 'coupon', 'Coupon redeemed', `You redeemed coupon ${coupon.code}.`)
    audit(request.session.user_id, 'coupon.redeemed', 'coupon', couponId, { code: coupon.code, coinCost: coupon.coin_cost })
    run('COMMIT')
    save()
    response.status(201).json({ coupon, reference })
  } catch (error) {
    try { run('ROLLBACK') } catch {}
    response.status(400).json({ error: error.message || 'Unable to redeem coupon.' })
  }
})
app.patch('/api/admin/rewards/rules', auth, role('Admin', 'Super Admin'), (request, response) => { const qcoinPerEgp = Number(request.body?.qcoinPerEgp); const minimumOrder = Number(request.body?.minimumOrder ?? 0); const expiryDays = request.body?.expiryDays == null ? null : Number(request.body.expiryDays); if (!Number.isFinite(qcoinPerEgp) || qcoinPerEgp < 0 || !Number.isFinite(minimumOrder) || minimumOrder < 0) return response.status(400).json({ error: 'Invalid reward rule.' }); run('UPDATE reward_rules SET qcoin_per_egp=?,minimum_order=?,expiry_days=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=1', [qcoinPerEgp, minimumOrder, expiryDays, request.session.user_id]); audit(request.session.user_id, 'rewards.rule_updated', 'reward_rules', 1, { qcoinPerEgp, minimumOrder, expiryDays }); save(); response.json(row('SELECT * FROM reward_rules WHERE id=1')) })
app.post('/api/admin/coupons', auth, role('Admin', 'Super Admin'), (request, response) => { const body = request.body ?? {}; const code = String(body.code || '').trim().toUpperCase(); if (!code || !String(body.title || '').trim() || !['fixed','percent'].includes(body.discountType) || !Number.isFinite(Number(body.discountValue)) || Number(body.discountValue) <= 0) return response.status(400).json({ error: 'Invalid coupon data.' }); if (row('SELECT id FROM coupons WHERE code=?', [code])) return response.status(409).json({ error: 'Coupon code already exists.' }); run('INSERT INTO coupons(code,title,discount_type,discount_value,minimum_order,maximum_discount,store_id,coin_cost,usage_limit,per_user_limit,starts_at,ends_at,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', [code, String(body.title).trim(), body.discountType, Number(body.discountValue), Number(body.minimumOrder || 0), body.maximumDiscount == null ? null : Number(body.maximumDiscount), body.storeId ? Number(body.storeId) : null, Number(body.coinCost || 0), Number(body.usageLimit || 1), Number(body.perUserLimit || 1), body.startsAt || new Date().toISOString(), body.endsAt || null, body.status || 'active']); const coupon = row('SELECT * FROM coupons WHERE code=?', [code]); audit(request.session.user_id, 'coupon.created', 'coupon', coupon.id, { code }); save(); response.status(201).json(coupon) })
app.get('/api/admin/reward-tiers', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT * FROM reward_tiers ORDER BY minimum_spend ASC')))
app.post('/api/admin/reward-tiers', auth, role('Admin', 'Super Admin'), (request, response) => { const body = request.body ?? {}; const name = String(body.name || '').trim(); const minimumSpend = Number(body.minimumSpend); const rewardMultiplier = Number(body.rewardMultiplier ?? 1); const durationDays = Number(body.durationDays ?? 365); if (!name || !Number.isFinite(minimumSpend) || minimumSpend < 0 || !Number.isFinite(rewardMultiplier) || rewardMultiplier <= 0 || !Number.isInteger(durationDays) || durationDays < 1) return response.status(400).json({ error: 'Invalid loyalty tier.' }); if (row('SELECT id FROM reward_tiers WHERE name=?', [name])) return response.status(409).json({ error: 'A tier with this name already exists.' }); run('INSERT INTO reward_tiers(name,minimum_spend,reward_multiplier,benefits,duration_days,active) VALUES(?,?,?,?,?,?)', [name, minimumSpend, rewardMultiplier, JSON.stringify(body.benefits || {}), durationDays, body.active === false ? 0 : 1]); const id = row('SELECT last_insert_rowid() AS id').id; audit(request.session.user_id, 'reward_tier.created', 'reward_tier', id, { name }); save(); response.status(201).json(row('SELECT * FROM reward_tiers WHERE id=?', [id])) })
app.patch('/api/admin/reward-tiers/:id', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const tier = row('SELECT * FROM reward_tiers WHERE id=?', [id]); if (!tier) return response.status(404).json({ error: 'Reward tier not found.' }); const updates = []; const params = []; if (request.body?.name !== undefined) { if (!String(request.body.name).trim()) return response.status(400).json({ error: 'Tier name is required.' }); updates.push('name=?'); params.push(String(request.body.name).trim()) } if (request.body?.minimumSpend !== undefined) { updates.push('minimum_spend=?'); params.push(Number(request.body.minimumSpend)) } if (request.body?.rewardMultiplier !== undefined) { updates.push('reward_multiplier=?'); params.push(Number(request.body.rewardMultiplier)) } if (request.body?.durationDays !== undefined) { updates.push('duration_days=?'); params.push(Number(request.body.durationDays)) } if (request.body?.benefits !== undefined) { updates.push('benefits=?'); params.push(JSON.stringify(request.body.benefits)) } if (request.body?.active !== undefined) { updates.push('active=?'); params.push(request.body.active ? 1 : 0) } if (!updates.length) return response.status(400).json({ error: 'No tier changes supplied.' }); params.push(id); run(`UPDATE reward_tiers SET ${updates.join(',')} WHERE id=?`, params); audit(request.session.user_id, 'reward_tier.updated', 'reward_tier', id, request.body); save(); response.json(row('SELECT * FROM reward_tiers WHERE id=?', [id])) })
app.get('/api/admin/rewards/report', auth, role('Admin', 'Super Admin'), (_request, response) => response.json({ rule: row('SELECT * FROM reward_rules WHERE id=1'), totals: { earned: row('SELECT COALESCE(SUM(available),0) AS available,COALESCE(SUM(earned),0) AS earned,COALESCE(SUM(used),0) AS used FROM q_coin_accounts'), redeemedCoupons: row('SELECT COUNT(*) AS count FROM coupon_redemptions'), usedCoupons: row('SELECT COUNT(*) AS count FROM coupon_redemptions WHERE used_at IS NOT NULL') }, coupons: rows('SELECT * FROM coupons ORDER BY id DESC') }))
app.get('/api/admin/directory/categories', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT * FROM directory_categories ORDER BY name')))
app.post('/api/admin/directory/categories', auth, role('Admin', 'Super Admin'), (request, response) => { const name = String(request.body?.name || '').trim(); const slug = String(request.body?.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-'); if (!name || !slug) return response.status(400).json({ error: 'Category name and slug are required.' }); if (row('SELECT id FROM directory_categories WHERE name=? OR slug=?', [name, slug])) return response.status(409).json({ error: 'Category already exists.' }); run('INSERT INTO directory_categories(name,slug,active) VALUES(?,?,?)', [name, slug, request.body?.active === false ? 0 : 1]); const id = row('SELECT last_insert_rowid() AS id').id; audit(request.session.user_id, 'directory_category.created', 'directory_category', id, { name, slug }); save(); response.status(201).json(row('SELECT * FROM directory_categories WHERE id=?', [id])) })
app.get('/api/directory/categories', (_request, response) => response.json(rows('SELECT * FROM directory_categories WHERE active=1 ORDER BY name')))
app.get('/api/directory/businesses', (request, response) => { const q = `%${String(request.query.q || '').trim()}%`; const category = String(request.query.category || '').trim(); const lat = Number(request.query.latitude); const lng = Number(request.query.longitude); const sql = `SELECT b.*,c.name AS category_name,(SELECT AVG(r.rating) FROM reviews r WHERE r.store_id=b.id AND r.status='visible') AS rating FROM businesses b LEFT JOIN directory_categories c ON c.id=b.category_id WHERE b.status='approved' AND (?='' OR b.name LIKE ? OR b.description LIKE ?)${category ? ' AND c.slug=?' : ''} ORDER BY b.id DESC`; const params = [String(request.query.q || '').trim(), q, q]; if (category) params.push(category); response.json(rows(sql, params).map((business) => ({ ...business, images: rows('SELECT * FROM business_images WHERE business_id=?', [business.id]), hours: rows('SELECT * FROM business_hours WHERE business_id=?', [business.id]) })).filter((business) => !Number.isFinite(lat) || !Number.isFinite(lng) || !business.latitude || !business.longitude || Math.hypot(business.latitude - lat, business.longitude - lng) < 1)) })
app.get('/api/directory/businesses/:id', (request, response) => { const business = row('SELECT b.*,c.name AS category_name FROM businesses b LEFT JOIN directory_categories c ON c.id=b.category_id WHERE b.id=? AND b.status="approved"', [Number(request.params.id)]); if (!business) return response.status(404).json({ error: 'Approved business not found.' }); response.json({ ...business, images: rows('SELECT * FROM business_images WHERE business_id=?', [business.id]), hours: rows('SELECT * FROM business_hours WHERE business_id=?', [business.id]), reviews: rows('SELECT r.*,u.name AS user_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.store_id=? AND r.status="visible" ORDER BY r.id DESC', [business.id]) }) })
app.post('/api/directory/businesses', auth, role('Seller', 'Admin', 'Super Admin'), (request, response) => { const body = request.body ?? {}; if (!String(body.name || '').trim()) return response.status(400).json({ error: 'Business name is required.' }); run('INSERT INTO businesses(owner_id,name,description,category_id,address,phone,whatsapp,website,latitude,longitude,status,cover_image,logo_image) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', [request.session.user_id, String(body.name).trim(), String(body.description || '').trim(), body.categoryId ? Number(body.categoryId) : null, String(body.address || '').trim(), String(body.phone || '').trim(), String(body.whatsapp || '').trim(), String(body.website || '').trim(), body.latitude == null ? null : Number(body.latitude), body.longitude == null ? null : Number(body.longitude), 'pending', String(body.coverImage || '').trim(), String(body.logoImage || '').trim()]); const id = row('SELECT last_insert_rowid() AS id').id; for (const hour of Array.isArray(body.hours) ? body.hours : []) if (Number.isInteger(Number(hour.day)) && Number(hour.day) >= 0 && Number(hour.day) <= 6) run('INSERT OR REPLACE INTO business_hours(business_id,day,opens_at,closes_at,is_closed) VALUES(?,?,?,?,?)', [id, Number(hour.day), String(hour.opensAt || ''), String(hour.closesAt || ''), hour.isClosed ? 1 : 0]); audit(request.session.user_id, 'business.submitted', 'business', id, { name: body.name }); save(); response.status(201).json(row('SELECT * FROM businesses WHERE id=?', [id])) })
app.patch('/api/admin/directory/businesses/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); if (!['pending','approved','hidden','suspended'].includes(status)) return response.status(400).json({ error: 'Invalid business status.' }); if (!row('SELECT id FROM businesses WHERE id=?', [id])) return response.status(404).json({ error: 'Business not found.' }); run('UPDATE businesses SET status=? WHERE id=?', [status, id]); audit(request.session.user_id, 'business.status_changed', 'business', id, { status }); save(); response.json(row('SELECT * FROM businesses WHERE id=?', [id])) })
app.post('/api/reviews', auth, (request, response) => { const orderId = Number(request.body?.orderId); const productId = request.body?.productId == null ? null : Number(request.body.productId); const storeId = request.body?.storeId == null ? null : Number(request.body.storeId); const rating = Number(request.body?.rating); const comment = String(request.body?.comment || '').trim(); if (!orderId || !Number.isInteger(rating) || rating < 1 || rating > 5) return response.status(400).json({ error: 'A valid completed order and rating are required.' }); const order = row('SELECT * FROM orders WHERE id=? AND user_id=? AND status="Delivered"', [orderId, request.session.user_id]); if (!order) return response.status(403).json({ error: 'Only a delivered purchase can be reviewed.' }); if (productId && !row('SELECT 1 FROM order_items WHERE order_id=? AND product_id=?', [orderId, productId])) return response.status(403).json({ error: 'This product was not part of the purchase.' }); try { run('BEGIN IMMEDIATE'); run('INSERT INTO reviews(user_id,product_id,store_id,order_id,rating,comment,status) VALUES(?,?,?,?,?,?,?)', [request.session.user_id, productId, storeId, orderId, rating, comment, 'visible']); const id = row('SELECT last_insert_rowid() AS id').id; for (const url of Array.isArray(request.body?.images) ? request.body.images.slice(0, 5) : []) if (typeof url === 'string' && /^https?:\/\//i.test(url)) run('INSERT INTO review_images(review_id,url) VALUES(?,?)', [id, url]); notify(request.session.user_id, 'review', 'Review submitted', 'Thank you for sharing a verified purchase review.'); audit(request.session.user_id, 'review.created', 'review', id, { orderId, productId, storeId, rating }); run('COMMIT'); save(); response.status(201).json(row('SELECT * FROM reviews WHERE id=?', [id])); } catch (error) { try { run('ROLLBACK') } catch {}; response.status(409).json({ error: 'A review for this purchase already exists.' }) } })
app.post('/api/reviews/:id/report', auth, (request, response) => { const id = Number(request.params.id); const reason = String(request.body?.reason || '').trim(); if (!reason) return response.status(400).json({ error: 'A report reason is required.' }); if (!row('SELECT id FROM reviews WHERE id=?', [id])) return response.status(404).json({ error: 'Review not found.' }); run('INSERT INTO review_reports(review_id,reporter_id,reason) VALUES(?,?,?)', [id, request.session.user_id, reason]); save(); response.status(201).json({ status: 'reported' }) })
app.get('/api/reviews', (request, response) => { const productId = request.query.productId ? Number(request.query.productId) : null; const storeId = request.query.storeId ? Number(request.query.storeId) : null; const sql = `SELECT r.*,u.name AS user_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.status='visible'${productId ? ' AND r.product_id=?' : ''}${storeId ? ' AND r.store_id=?' : ''} ORDER BY r.id DESC`; const params = []; if (productId) params.push(productId); if (storeId) params.push(storeId); response.json(rows(sql, params).map((review) => ({ ...review, verifiedPurchase: true, images: rows('SELECT * FROM review_images WHERE review_id=?', [review.id]) }))) })
app.get('/api/events', (request, response) => { const status = String(request.query.status || 'published'); const type = String(request.query.type || '').trim(); const sql = `SELECT * FROM events WHERE status=?${type ? ' AND event_type=?' : ''} AND (?='past' OR end_at IS NULL OR end_at>=CURRENT_TIMESTAMP) ORDER BY start_at ASC`; response.json(rows(sql, type ? [status, type, String(request.query.status || '')] : [status, String(request.query.status || '')])) })
app.get('/api/admin/events', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT e.*,(SELECT COUNT(*) FROM event_registrations er WHERE er.event_id=e.id) AS registration_count FROM events e ORDER BY e.start_at DESC')))
app.patch('/api/admin/events/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); if (!['draft','published','cancelled','hidden'].includes(status)) return response.status(400).json({ error: 'Invalid event status.' }); if (!row('SELECT id FROM events WHERE id=?', [id])) return response.status(404).json({ error: 'Event not found.' }); run('UPDATE events SET status=? WHERE id=?', [status, id]); audit(request.session.user_id, 'event.status_changed', 'event', id, { status }); save(); response.json(row('SELECT * FROM events WHERE id=?', [id])) })
app.post('/api/admin/events', auth, role('Admin', 'Super Admin'), (request, response) => { const body = request.body ?? {}; if (!String(body.title || '').trim() || !String(body.startAt || '').trim()) return response.status(400).json({ error: 'Event title and start time are required.' }); run('INSERT INTO events(title,description,event_type,start_at,end_at,location,latitude,longitude,organizer,cover_image,terms,capacity,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [String(body.title).trim(), String(body.description || '').trim(), String(body.eventType || 'community'), String(body.startAt), body.endAt || null, String(body.location || '').trim(), body.latitude == null ? null : Number(body.latitude), body.longitude == null ? null : Number(body.longitude), String(body.organizer || '').trim(), String(body.coverImage || '').trim(), String(body.terms || '').trim(), body.capacity == null ? null : Number(body.capacity), body.status || 'draft', request.session.user_id]); const id = row('SELECT last_insert_rowid() AS id').id; audit(request.session.user_id, 'event.created', 'event', id, { title: body.title }); save(); response.status(201).json(row('SELECT * FROM events WHERE id=?', [id])) })
app.post('/api/events/:id/register', auth, (request, response) => { const id = Number(request.params.id); const event = row('SELECT * FROM events WHERE id=? AND status="published"', [id]); if (!event) return response.status(404).json({ error: 'Published event not found.' }); if (row('SELECT id FROM event_registrations WHERE event_id=? AND user_id=?', [id, request.session.user_id])) return response.status(409).json({ error: 'You are already registered for this event.' }); if (event.capacity != null) { const count = row('SELECT COUNT(*) AS count FROM event_registrations WHERE event_id=? AND status="registered"', [id])?.count || 0; if (count >= event.capacity) return response.status(409).json({ error: 'This event is full.' }); } run('BEGIN IMMEDIATE'); run('INSERT INTO event_registrations(event_id,user_id,status) VALUES(?,?,?)', [id, request.session.user_id, 'registered']); run('COMMIT'); notify(request.session.user_id, 'event', 'Event registration confirmed', `You registered for ${event.title}.`); save(); response.status(201).json({ eventId: id, status: 'registered' }) })
app.get('/api/chat/users', auth, (request, response) => {
  const q = `%${String(request.query.q || '').trim()}%`
  const users = rows(`SELECT u.id,u.name,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.status='active' AND u.id!=? AND (?='' OR u.name LIKE ? OR r.name LIKE ?) ORDER BY CASE WHEN r.name='Seller' THEN 0 ELSE 1 END,u.name ASC LIMIT 50`, [request.session.user_id, String(request.query.q || '').trim(), q, q])
  response.json(users)
})
app.get('/api/chat/conversations', auth, (request, response) => {
  response.json(rows(`SELECT c.*,uo.name AS user_one_name,ut.name AS user_two_name,
    CASE WHEN c.user_one_id=? THEN ut.name ELSE uo.name END AS participant_name,
    CASE WHEN c.user_one_id=? THEN ut.id ELSE uo.id END AS participant_id,
    (SELECT cm.body FROM conversation_messages cm WHERE cm.conversation_id=c.id ORDER BY cm.id DESC LIMIT 1) AS last_message,
    (SELECT cm.created_at FROM conversation_messages cm WHERE cm.conversation_id=c.id ORDER BY cm.id DESC LIMIT 1) AS last_message_at
    FROM conversations c
    JOIN users uo ON uo.id=c.user_one_id
    JOIN users ut ON ut.id=c.user_two_id
    WHERE c.user_one_id=? OR c.user_two_id=?
    ORDER BY c.updated_at DESC,c.id DESC`, [request.session.user_id, request.session.user_id, request.session.user_id, request.session.user_id]))
})
app.post('/api/chat/conversations', auth, (request, response) => {
  const participantId = Number(request.body?.participantId)
  if (!participantId || participantId === request.session.user_id) return response.status(400).json({ error: 'Choose a valid chat participant.' })
  const participant = row(`SELECT u.id,u.name,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? AND u.status='active'`, [participantId])
  if (!participant) return response.status(404).json({ error: 'Participant not found.' })
  const userOneId = Math.min(request.session.user_id, participantId)
  const userTwoId = Math.max(request.session.user_id, participantId)
  run('INSERT OR IGNORE INTO conversations(user_one_id,user_two_id,subject) VALUES(?,?,?)', [userOneId, userTwoId, String(request.body?.subject || '').trim()])
  const conversation = row('SELECT * FROM conversations WHERE user_one_id=? AND user_two_id=?', [userOneId, userTwoId])
  if (!conversation) return response.status(500).json({ error: 'Unable to start conversation.' })
  response.json({ ...conversation, participant })
})
app.get('/api/chat/conversations/:id', auth, (request, response) => {
  const id = Number(request.params.id)
  const conversation = row('SELECT * FROM conversations WHERE id=? AND (user_one_id=? OR user_two_id=?)', [id, request.session.user_id, request.session.user_id])
  if (!conversation) return response.status(404).json({ error: 'Conversation not found.' })
  const participantId = conversation.user_one_id === request.session.user_id ? conversation.user_two_id : conversation.user_one_id
  const participant = row(`SELECT u.id,u.name,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?`, [participantId])
  run('UPDATE conversation_messages SET read_at=CURRENT_TIMESTAMP WHERE conversation_id=? AND sender_id!=? AND read_at IS NULL', [id, request.session.user_id])
  save()
  response.json({ ...conversation, participant, messages: rows(`SELECT cm.*,u.name AS sender_name FROM conversation_messages cm JOIN users u ON u.id=cm.sender_id WHERE cm.conversation_id=? ORDER BY cm.id ASC`, [id]) })
})
app.post('/api/chat/conversations/:id/messages', auth, (request, response) => {
  const id = Number(request.params.id)
  const conversation = row('SELECT * FROM conversations WHERE id=? AND (user_one_id=? OR user_two_id=?)', [id, request.session.user_id, request.session.user_id])
  if (!conversation) return response.status(404).json({ error: 'Conversation not found.' })
  const body = String(request.body?.message || '').trim()
  if (!body) return response.status(400).json({ error: 'Message is required.' })
  run('INSERT INTO conversation_messages(conversation_id,sender_id,body) VALUES(?,?,?)', [id, request.session.user_id, body])
  run('UPDATE conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?', [id])
  const recipientId = conversation.user_one_id === request.session.user_id ? conversation.user_two_id : conversation.user_one_id
  notify(recipientId, 'chat', 'New chat message', `${request.session.name}: ${body.slice(0, 120)}`)
  save()
  response.status(201).json(row(`SELECT cm.*,u.name AS sender_name FROM conversation_messages cm JOIN users u ON u.id=cm.sender_id WHERE cm.id=(SELECT last_insert_rowid())`, []))
})
app.post('/api/support/tickets', auth, (request, response) => { const body = request.body ?? {}; const subject = String(body.subject || '').trim(); if (!subject) return response.status(400).json({ error: 'Ticket subject is required.' }); const orderId = body.orderId ? Number(body.orderId) : null; if (orderId && !row('SELECT 1 FROM orders WHERE id=? AND user_id=?', [orderId, request.session.user_id])) return response.status(403).json({ error: 'You cannot attach an order you do not own.' }); const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`; run('INSERT INTO support_tickets(user_id,subject,message,status,ticket_number,ticket_type,priority,order_id) VALUES(?,?,?,?,?,?,?,?)', [request.session.user_id, subject, String(body.message || '').trim(), 'open', ticketNumber, String(body.type || 'complaint'), String(body.priority || 'normal'), orderId]); const id = row('SELECT last_insert_rowid() AS id').id; run('INSERT INTO support_messages(ticket_id,sender_id,message) VALUES(?,?,?)', [id, request.session.user_id, String(body.message || '').trim()]); audit(request.session.user_id, 'support.ticket_created', 'support_ticket', id, { ticketNumber }); save(); response.status(201).json(row('SELECT * FROM support_tickets WHERE id=?', [id])) })
app.get('/api/support/tickets', auth, (request, response) => { const where = ['Admin','Super Admin'].includes(request.session.role) ? '1=1' : request.session.role === 'Support' ? '(t.assigned_to=? OR t.assigned_to IS NULL)' : 't.user_id=?'; const params = ['Admin','Super Admin'].includes(request.session.role) ? [] : [request.session.user_id]; if (request.session.role === 'Support') params[0] = request.session.user_id; response.json(rows(`SELECT t.* FROM support_tickets t WHERE ${where} ORDER BY t.id DESC`, params)) })
app.post('/api/support/tickets/:id/claim', auth, role('Support'), (request, response) => { const id = Number(request.params.id); const ticket = row('SELECT * FROM support_tickets WHERE id=?', [id]); if (!ticket) return response.status(404).json({ error: 'Ticket not found.' }); if (ticket.assigned_to && ticket.assigned_to !== request.session.user_id) return response.status(409).json({ error: 'This ticket is already assigned to another agent.' }); run('UPDATE support_tickets SET assigned_to=?,status="In Progress" WHERE id=?', [request.session.user_id, id]); audit(request.session.user_id, 'support.claimed', 'support_ticket', id); save(); response.json(row('SELECT * FROM support_tickets WHERE id=?', [id])) })
app.get('/api/support/tickets/:id', auth, (request, response) => { const id = Number(request.params.id); const ticket = row('SELECT * FROM support_tickets WHERE id=?', [id]); if (!ticket) return response.status(404).json({ error: 'Ticket not found.' }); if (request.session.role === 'Support' && ticket.assigned_to && ticket.assigned_to !== request.session.user_id) return response.status(403).json({ error: 'This ticket is assigned to another support agent.' })
  if (!['Admin','Super Admin','Support'].includes(request.session.role) && ticket.user_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot view another customer ticket.' }); response.json({ ...ticket, messages: rows('SELECT sm.*,u.name AS sender_name,r.name AS sender_role FROM support_messages sm JOIN users u ON u.id=sm.sender_id JOIN roles r ON r.id=u.role_id WHERE sm.ticket_id=? ORDER BY sm.id ASC', [id]).filter((message) => request.session.role === 'Admin' || request.session.role === 'Super Admin' || message.internal_note !== 1) }) })
app.post('/api/support/tickets/:id/messages', auth, (request, response) => { const id = Number(request.params.id); const ticket = row('SELECT * FROM support_tickets WHERE id=?', [id]); if (!ticket) return response.status(404).json({ error: 'Ticket not found.' }); const staff = ['Admin','Super Admin','Support'].includes(request.session.role); if (request.session.role === 'Support' && ticket.assigned_to !== request.session.user_id) return response.status(403).json({ error: 'Claim this ticket before replying.' }); if (!staff && ticket.user_id !== request.session.user_id) return response.status(403).json({ error: 'You cannot respond to another customer ticket.' }); const message = String(request.body?.message || '').trim(); if (!message) return response.status(400).json({ error: 'Message is required.' }); run('INSERT INTO support_messages(ticket_id,sender_id,message,internal_note) VALUES(?,?,?,?)', [id, request.session.user_id, message, staff && request.body?.internalNote === true ? 1 : 0]); if (!staff) run('UPDATE support_tickets SET status="open" WHERE id=?', [id]); if (staff) notify(ticket.user_id, 'support', 'Support replied', `A support reply was added to ${ticket.ticket_number}.`); if (!staff && ticket.assigned_to) notify(ticket.assigned_to, 'support', 'Customer replied', `Ticket ${ticket.ticket_number} received a customer reply.`); save(); response.status(201).json({ status: 'sent' }) })
app.patch('/api/support/tickets/:id/status', auth, role('Admin', 'Super Admin', 'Support'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); if (request.session.role === 'Support') { const ticket = row('SELECT assigned_to FROM support_tickets WHERE id=?', [id]); if (!ticket || ticket.assigned_to !== request.session.user_id) return response.status(403).json({ error: 'Claim this ticket before changing its status.' }) } if (!['Open','In Progress','Waiting for Customer','Resolved','Closed'].includes(status)) return response.status(400).json({ error: 'Invalid ticket status.' }); if (!row('SELECT id FROM support_tickets WHERE id=?', [id])) return response.status(404).json({ error: 'Ticket not found.' }); run('UPDATE support_tickets SET status=? WHERE id=?', [status, id]); audit(request.session.user_id, 'support.status_changed', 'support_ticket', id, { status }); save(); response.json(row('SELECT * FROM support_tickets WHERE id=?', [id])) })
app.patch('/api/support/tickets/:id/assign', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const assignedTo = Number(request.body?.assignedTo); const ticket = row('SELECT * FROM support_tickets WHERE id=?', [id]); if (!ticket) return response.status(404).json({ error: 'Ticket not found.' }); const assignedUser = row('SELECT u.*,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [assignedTo]); if (!assignedUser || !['Support','Admin','Super Admin'].includes(assignedUser.role)) return response.status(400).json({ error: 'Assigned user is not an authorized support agent.' }); run('UPDATE support_tickets SET assigned_to=? WHERE id=?', [assignedTo, id]); audit(request.session.user_id, 'support.assigned', 'support_ticket', id, { assignedTo }); save(); response.json(row('SELECT * FROM support_tickets WHERE id=?', [id])) })
app.get('/api/admin/review-reports', auth, role('Admin', 'Super Admin'), (_request, response) => response.json(rows('SELECT rr.*,r.rating,r.comment,r.status AS review_status,u.name AS reporter_name FROM review_reports rr JOIN reviews r ON r.id=rr.review_id JOIN users u ON u.id=rr.reporter_id ORDER BY rr.id DESC')))
app.patch('/api/admin/reviews/:id/status', auth, role('Admin', 'Super Admin'), (request, response) => { const id = Number(request.params.id); const status = String(request.body?.status || '').trim(); if (!['visible','hidden','pending'].includes(status)) return response.status(400).json({ error: 'Invalid review status.' }); if (!row('SELECT id FROM reviews WHERE id=?', [id])) return response.status(404).json({ error: 'Review not found.' }); run('UPDATE reviews SET status=? WHERE id=?', [status, id]); audit(request.session.user_id, 'review.status_changed', 'review', id, { status }); save(); response.json(row('SELECT * FROM reviews WHERE id=?', [id])) })
app.get('/api/admin/audit', auth, role('Admin', 'Super Admin'), (request, response) => { const limit = Math.min(200, Math.max(1, Number(request.query.limit) || 100)); response.json(rows('SELECT al.*,u.name AS actor_name,u.email AS actor_email FROM audit_logs al LEFT JOIN users u ON u.id=al.actor_id ORDER BY al.id DESC LIMIT ?', [limit])) })
app.get('/api/admin/stats', auth, role('Admin', 'Super Admin'), (_request, response) => { const totalOrders = row('SELECT COUNT(*) AS count FROM orders')?.count || 0; const deliveredOrders = row('SELECT COUNT(*) AS count FROM orders WHERE status="Delivered"')?.count || 0; const cancelledOrders = row('SELECT COUNT(*) AS count FROM orders WHERE status IN ("Cancelled","Rejected")')?.count || 0; const sales = row('SELECT COALESCE(SUM(total),0) AS value FROM orders WHERE status="Delivered"')?.value || 0; response.json({ totalOrders, deliveredOrders, cancelledOrders, sales, activeCustomers: row('SELECT COUNT(*) AS count FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name="Customer" AND u.status="active"')?.count || 0, stores: row('SELECT COUNT(*) AS count FROM stores')?.count || 0, openTickets: row('SELECT COUNT(*) AS count FROM support_tickets WHERE status IN ("open","Open","In Progress")')?.count || 0, qcoinsEarned: row('SELECT COALESCE(SUM(earned),0) AS value FROM q_coin_accounts')?.value || 0, qcoinsUsed: row('SELECT COALESCE(SUM(used),0) AS value FROM q_coin_accounts')?.value || 0, couponsRedeemed: row('SELECT COUNT(*) AS count FROM coupon_redemptions')?.count || 0 }) })
app.get('/api/notification-preferences', auth, (request, response) => { run('INSERT OR IGNORE INTO notification_preferences(user_id) VALUES(?)', [request.session.user_id]); save(); response.json(row('SELECT * FROM notification_preferences WHERE user_id=?', [request.session.user_id])) })
app.patch('/api/notification-preferences', auth, (request, response) => { run('INSERT OR IGNORE INTO notification_preferences(user_id) VALUES(?)', [request.session.user_id]); const allowed = ['orders','rewards','directory','events','support']; const updates = []; const params = []; for (const key of allowed) if (typeof request.body?.[key] === 'boolean') { updates.push(`${key}=?`); params.push(request.body[key] ? 1 : 0) } if (updates.length) { params.push(request.session.user_id); run(`UPDATE notification_preferences SET ${updates.join(',')},updated_at=CURRENT_TIMESTAMP WHERE user_id=?`, params) } save(); response.json(row('SELECT * FROM notification_preferences WHERE user_id=?', [request.session.user_id])) })
app.get('/api/notifications', auth, (request, response) => response.json(rows('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100', [request.session.user_id])))
app.patch('/api/notifications/:id/read', auth, (request, response) => { run('UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?', [Number(request.params.id), request.session.user_id]); save(); response.status(204).end() })
app.post('/api/notifications/read-all', auth, (request, response) => { run('UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE user_id=? AND read_at IS NULL', [request.session.user_id]); save(); response.status(204).end() })

app.use((error, request, response, next) => {
  if (error instanceof multer.MulterError) {
    removeUploadedFile(request.file)
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    return response.status(status).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Video must be 50MB or smaller.' : 'Unable to process uploaded video.' })
  }
  if (error.message === 'Please upload a video file.') {
    removeUploadedFile(request.file)
    return response.status(400).json({ error: error.message })
  }
  next(error)
})

const port = Number(process.env.QUORB_PORT || 3001)
app.listen(port, '127.0.0.1', () => console.log(`Production API ready at http://127.0.0.1:${port}`))
