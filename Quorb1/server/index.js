import express from 'express'
import multer from 'multer'
import initSqlJs from 'sql.js'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const serverDirectory = dirname(fileURLToPath(import.meta.url))
const dataDirectory = join(serverDirectory, '..', 'data')
const databasePath = join(dataDirectory, 'quorb.sqlite')
const reelDirectory = join(dataDirectory, 'reels')
const wasmPath = join(dirname(require.resolve('sql.js')), 'sql-wasm.wasm')

mkdirSync(reelDirectory, { recursive: true })

const SQL = await initSqlJs({ locateFile: () => wasmPath })
const database = existsSync(databasePath)
  ? new SQL.Database(readFileSync(databasePath))
  : new SQL.Database()

database.run(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    store TEXT NOT NULL,
    merchant TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    old REAL NOT NULL,
    image TEXT NOT NULL,
    color TEXT NOT NULL
  )
`)
database.run(`
  CREATE TABLE IF NOT EXISTS reels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    caption TEXT NOT NULL,
    product TEXT NOT NULL DEFAULT '',
    media_url TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`)
database.run('CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
writeFileSync(databasePath, Buffer.from(database.export()))

const persistDatabase = () => {
  writeFileSync(databasePath, Buffer.from(database.export()))
}

const readProducts = (sql, params = []) => {
  const statement = database.prepare(sql)
  if (params.length) statement.bind(params)
  const rows = []
  while (statement.step()) rows.push(statement.getAsObject())
  statement.free()
  return rows
}

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use('/uploads/reels', express.static(reelDirectory))

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, reelDirectory),
    filename: (_request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (!file.mimetype.startsWith('video/')) {
      callback(new Error('Please upload a video file.'))
      return
    }
    callback(null, true)
  },
})

const readReels = () => readProducts('SELECT * FROM reels ORDER BY id DESC').map((reel) => ({
  id: reel.id,
  title: reel.title,
  caption: reel.caption,
  product: reel.product,
  mediaUrl: reel.media_url,
  mediaType: 'video',
  likes: reel.likes,
  createdAt: reel.created_at,
}))

const removeUploadedFile = (file) => {
  if (file) unlinkSync(file.path)
}

const removeReelFile = (mediaUrl) => {
  if (!mediaUrl.startsWith('/uploads/reels/')) return
  const filename = basename(mediaUrl)
  const filePath = join(reelDirectory, filename)
  if (filename && existsSync(filePath)) unlinkSync(filePath)
}

const [demoSeedStatus] = readProducts('SELECT value FROM app_meta WHERE key = ?', ['demo_reel_seeded'])
if (!demoSeedStatus) {
  const [existingReel] = readProducts('SELECT id FROM reels LIMIT 1')
  if (!existingReel) {
    database.run(
      'INSERT INTO reels (title, caption, product, media_url) VALUES (?, ?, ?, ?)',
      [
        'A little color for your day',
        'Presentation sample reel. Replace it with a real video from your shop.',
        'Local market',
        'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      ],
    )
  }
  database.run('INSERT INTO app_meta (key, value) VALUES (?, ?)', ['demo_reel_seeded', 'true'])
  persistDatabase()
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: 'connected' })
})

app.get('/api/products', (_request, response) => {
  response.json(readProducts('SELECT * FROM products ORDER BY id DESC'))
})

app.get('/api/reels', (_request, response) => {
  response.json(readReels())
})

app.post('/api/reels', upload.single('video'), (request, response) => {
  const { title, caption, product = '' } = request.body
  if (!request.file || !title?.trim() || !caption?.trim()) {
    removeUploadedFile(request.file)
    response.status(400).json({ error: 'A video, title, and caption are required.' })
    return
  }

  database.run(
    'INSERT INTO reels (title, caption, product, media_url) VALUES (?, ?, ?, ?)',
    [title.trim(), caption.trim(), product.trim(), `/uploads/reels/${request.file.filename}`],
  )
  persistDatabase()
  const [{ id }] = readProducts('SELECT last_insert_rowid() AS id')
  response.status(201).json(readReels().find((reel) => reel.id === id))
})

app.put('/api/reels/:id', upload.single('video'), (request, response) => {
  const reelId = Number(request.params.id)
  const [existing] = readProducts('SELECT * FROM reels WHERE id = ?', [reelId])
  if (!existing) {
    removeUploadedFile(request.file)
    response.status(404).json({ error: 'Reel not found.' })
    return
  }

  const title = request.body.title?.trim() ?? existing.title
  const caption = request.body.caption?.trim() ?? existing.caption
  const product = request.body.product?.trim() ?? existing.product
  if (!title || !caption) {
    removeUploadedFile(request.file)
    response.status(400).json({ error: 'A title and caption are required.' })
    return
  }

  const mediaUrl = request.file ? `/uploads/reels/${request.file.filename}` : existing.media_url
  database.run(
    'UPDATE reels SET title = ?, caption = ?, product = ?, media_url = ? WHERE id = ?',
    [title, caption, product, mediaUrl, reelId],
  )
  persistDatabase()
  if (request.file) removeReelFile(existing.media_url)
  response.json(readReels().find((reel) => reel.id === reelId))
})

app.delete('/api/reels/:id', (request, response) => {
  const reelId = Number(request.params.id)
  const [existing] = readProducts('SELECT * FROM reels WHERE id = ?', [reelId])
  if (!existing) {
    response.status(404).json({ error: 'Reel not found.' })
    return
  }

  database.run('DELETE FROM reels WHERE id = ?', [reelId])
  persistDatabase()
  removeReelFile(existing.media_url)
  response.status(204).end()
})

app.post('/api/reels/:id/like', (request, response) => {
  const reelId = Number(request.params.id)
  const liked = request.body?.liked === true
  const [existing] = readProducts('SELECT id FROM reels WHERE id = ?', [reelId])
  if (!existing) {
    response.status(404).json({ error: 'Reel not found.' })
    return
  }

  database.run('UPDATE reels SET likes = MAX(0, likes + ?) WHERE id = ?', [liked ? 1 : -1, reelId])
  persistDatabase()
  const [{ likes }] = readProducts('SELECT likes FROM reels WHERE id = ?', [reelId])
  response.json({ likes })
})

app.post('/api/products', (request, response) => {
  const { title, store, merchant, category, price, old, image, color } = request.body ?? {}
  const numericPrice = Number(price)

  if (
    typeof title !== 'string' || !title.trim() ||
    typeof store !== 'string' || !store.trim() ||
    typeof merchant !== 'string' || !merchant.trim() ||
    typeof category !== 'string' || !category.trim() ||
    !Number.isFinite(numericPrice) || numericPrice <= 0 ||
    typeof image !== 'string' || !image.trim() ||
    typeof color !== 'string' || !color.trim()
  ) {
    response.status(400).json({ error: 'Invalid product data.' })
    return
  }

  database.run(
    `INSERT INTO products (title, store, merchant, category, price, old, image, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [title.trim(), store.trim(), merchant.trim(), category.trim(), numericPrice, Number(old) || numericPrice, image.trim(), color.trim()],
  )
  persistDatabase()

  const [{ id }] = readProducts('SELECT last_insert_rowid() AS id')
  const [product] = readProducts('SELECT * FROM products WHERE id = ?', [id])
  response.status(201).json(product)
})

app.listen(3001, '127.0.0.1', () => {
  console.log(`API ready at http://127.0.0.1:3001 (SQLite: ${databasePath})`)
})

app.use((error, request, response, next) => {
  if (response.headersSent) {
    next(error)
    return
  }

  removeUploadedFile(request.file)
  const status = error instanceof multer.MulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
    : 400
  response.status(status).json({ error: error.message || 'Unable to process the uploaded file.' })
})
