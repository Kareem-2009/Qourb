import { useCallback, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

const apiFetch = async (path, options = {}, csrfToken = '') => {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (csrfToken) headers.set('x-csrf-token', csrfToken)
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : null
  if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status})`)
  return payload
}

const emptyAccountProfile = { name: '', email: '', phone: '', goal: '', budget: 'Economy', storeName: '', storeCategory: '', storeAddress: '' }

const profileForUser = (user, accountProfile = {}, stores = []) => {
  const store = Array.isArray(stores) ? stores[0] : null
  return {
    name: accountProfile.name ?? user.name ?? '',
    email: accountProfile.email ?? user.email ?? '',
    phone: accountProfile.phone ?? user.phone ?? '',
    goal: accountProfile.goal ?? '',
    budget: accountProfile.budget ?? 'Economy',
    storeName: store?.name ?? '',
    storeCategory: store?.category ?? '',
    storeAddress: store?.address ?? '',
  }
}

const productsForStores = (products, stores) => {
  const storeIds = new Set(stores.map((store) => String(store.id)))
  return products.filter((product) => storeIds.has(String(product.store_id)))
}

const loadAccountProfile = async (user, setProfile, setNotice) => {
  try {
    const accountProfile = await apiFetch('/api/account/profile')
    let stores = []
    try {
      stores = await apiFetch('/api/stores/mine')
    } catch (error) {
      setNotice(error.message)
    }
    setProfile(profileForUser(user, accountProfile, stores))
  } catch (error) {
    setNotice(error.message)
  }
}

// Catalog data must come from the API. Keeping this empty prevents UI-only demo
// products from being presented as real inventory.
const defaultProducts = []

const gyms = [
  { id: 1, name: 'Barbell Gym', type: 'Strength and fitness', place: 'Army Street, Dairout', rating: '4.9', members: '320+', price: 450, image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1000&q=85', accent: '#da7049' },
  { id: 2, name: 'The Fit House', type: 'Crossfit and training', place: 'Near the Dairout station', rating: '4.7', members: '180+', price: 380, image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=1000&q=85', accent: '#5c9b78' },
  { id: 3, name: 'Ladies First', type: 'Women only', place: 'Station Street', rating: '4.8', members: '210+', price: 420, image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=85', accent: '#aa748c' },
]

const mapCenter = [27.557, 30.812]

function ThemeToggle({ theme, onToggleTheme }) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  return <button type="button" className="theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`}>{theme === 'dark' ? '☀️' : '🌙'}<span>{theme === 'dark' ? 'Light' : 'Dark'}</span></button>
}

function Header({ page, goHome, goPage, cartCount, userRole = 'user', theme, onToggleTheme }) {
  const [navOpen, setNavOpen] = useState(false)
  const navigate = (nextPage) => {
    setNavOpen(false)
    goPage(nextPage)
  }

  return (
    <header className="site-header">
      <button className="site-brand" onClick={() => { setNavOpen(false); goHome() }}><span className="brand-mark">Q</span><span>Quorb</span></button>
      <div className="header-location"><i /> Dairout, Assiut <em /> Thursday 12 Dec 2024</div>
      <button type="button" className="mobile-nav-toggle" aria-label={navOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={navOpen} onClick={() => setNavOpen((open) => !open)}>☰</button>
      <nav className={'page-nav' + (navOpen ? ' is-open' : '')} aria-label="Site navigation">
        <button className={page === 'market' ? 'current' : ''} onClick={() => navigate('market')}>Market</button>
        <button className={page === 'gym' ? 'current' : ''} onClick={() => navigate('gym')}>Gym</button>
        <button className={page === 'services' ? 'current' : ''} onClick={() => navigate('services')}>Services</button>
        <button className={page === 'reels' ? 'current' : ''} onClick={() => navigate('reels')}>Reels</button>
        <button className={'dashboard-nav-link' + (page === 'account-dashboard' ? ' current' : '')} onClick={() => navigate('account-dashboard')}>User Dashboard</button>
        <button className={'dashboard-nav-link' + (page === 'seller-dashboard' ? ' current' : '')} onClick={() => navigate('seller-dashboard')}>Seller Dashboard</button>
        <button className={page === 'chat' ? 'current' : ''} onClick={() => navigate('chat')}>Chats</button>
        {userRole === 'Delivery' && <button className={'dashboard-nav-link' + (page === 'delivery-dashboard' ? ' current' : '')} onClick={() => navigate('delivery-dashboard')}>Delivery Dashboard</button>}
        {userRole === 'Support' && <button className={'dashboard-nav-link' + (page === 'support-dashboard' ? ' current' : '')} onClick={() => navigate('support-dashboard')}>Support Dashboard</button>}
        {['Seller', 'Admin', 'Super Admin'].includes(userRole) && <button className={page === 'merchant' ? 'current' : ''} onClick={() => navigate('merchant')}>Merchant Studio</button>}
        <button className={page === 'admin' ? 'current' : ''} onClick={() => navigate('admin')}>Admin</button>
      </nav>
      <div className="header-actions">
        <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
        <button type="button" onClick={() => navigate('cart')} aria-label={`Open cart, ${cartCount} items`}>Cart ({cartCount})</button>
        <button type="button" onClick={() => navigate('account-dashboard')} aria-label="Open notifications">◌</button>
        <button type="button" className="cart-top" onClick={() => navigate('cart')} aria-label={`Open cart, ${cartCount} items`}>▢<b>{cartCount}</b></button>
        <button className="profile" onClick={() => navigate('account')} aria-label="Account">M</button>
      </div>
    </header>
  )
}

function HomePage({ openPage, notice, setNotice, onSearch, featuredProducts, cartCount, setCart, onAddToCart, pendingCartAdds = [], userRole, theme, onToggleTheme }) {
  const [hovered, setHovered] = useState(null)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMood, setSelectedMood] = useState('')
  const [planChoices, setPlanChoices] = useState({ budget: '$', time: '4h', distance: 'Nearby', people: '1–2' })
  const [planReady, setPlanReady] = useState(false)
  const [surpriseReady, setSurpriseReady] = useState(false)

  const categories = [
    { icon: '🍔', name: 'Eat', page: 'market' },
    { icon: '💈', name: 'Beauty', page: 'services' },
    { icon: '🏋️', name: 'Fitness', page: 'gym' },
    { icon: '🎮', name: 'Entertainment', page: 'reels' },
    { icon: '🛍️', name: 'Shopping', page: 'market' },
    { icon: '🏨', name: 'Stay', page: 'services' },
    { icon: '🔧', name: 'Services', page: 'services' },
    { icon: '🏛️', name: 'Government', page: 'services' },
    { icon: '🎉', name: 'Events', page: 'reels' },
    { icon: '🚗', name: 'Transportation', page: 'services' },
  ]
  const pulseItems = [
    { tag: 'TRENDING', name: 'Burger House', detail: 'Popular right now · 4.8 ★', page: 'market' },
    { tag: 'NO WAITING', name: 'Elite Barber', detail: 'Walk-ins available now', page: 'services' },
    { tag: 'STARTING SOON', name: 'City Music Festival', detail: 'Explore local videos and events', page: 'reels' },
    { tag: 'NEW', name: 'Urban Coffee', detail: 'Opened this week', page: 'market' },
    { tag: 'OPEN NOW', name: 'City Records Office', detail: 'Government services nearby', page: 'services' },
    { tag: 'LIVE', name: 'Riverside Night Market', detail: 'Discover the local market', page: 'market' },
  ]
  const hiddenGems = [
    { icon: '🍜', name: "Nonna's Kitchen", detail: 'Family-run · 12 seats', page: 'market' },
    { icon: '💈', name: 'The Fade Room', detail: 'New barber · opened in August', page: 'services' },
    { icon: '☕', name: 'Slow Drip Co.', detail: 'Independent café', page: 'market' },
    { icon: '🎨', name: 'Studio 12 Pottery', detail: 'Local activity space', page: 'services' },
  ]
  const civicServices = [
    ['📄', 'Documents', 'IDs, certificates, records'],
    ['🪪', 'Licenses', 'Business, driving, permits'],
    ['📅', 'Appointments', 'Book a city office visit'],
    ['🚌', 'Transportation', 'Transit passes and routes'],
    ['💡', 'Utilities', 'Water, power, waste'],
    ['🏢', 'City offices', 'Find the right desk'],
    ['🛂', 'Public services', 'Requests and complaints'],
    ['ℹ️', 'City information', 'Announcements and alerts'],
  ]
  const cityLeaders = [
    ['01', 'Best restaurant', 'Burger House'],
    ['02', 'Best barber', 'Elite Barber'],
    ['03', 'Best café', 'Slow Drip Co.'],
    ['04', 'Best gym', 'Iron Yard Fitness'],
    ['05', 'Best hidden gem', "Nonna's Kitchen"],
    ['06', 'Best new business', 'Urban Coffee'],
  ]

  const updatePlanChoice = (key, value) => {
    setPlanChoices((choices) => ({ ...choices, [key]: value }))
    setPlanReady(false)
  }

  const updatePointer = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    setPointer({
      x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
      y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
    })
  }

  return (
    <main className="kinetic-page" dir="rtl">
      <header className="prism-header">
        <button className="kinetic-brand" onClick={() => openPage('home')}><span className="brand-mark">Q</span><span>Quorb</span></button>
        <nav className="home-page-nav" aria-label="Main navigation">
          <button onClick={() => openPage('market')}>Market</button>
          <button onClick={() => openPage('gym')}>Gym</button>
          <button onClick={() => openPage('services')}>Services</button>
          <button onClick={() => openPage('reels')}>Reels</button>
          <button onClick={() => openPage('chat')}>Chats</button>
          <button onClick={() => openPage('account-dashboard')}>User Dashboard</button>
          <button onClick={() => openPage('seller-dashboard')}>Seller Dashboard</button>
          {userRole === 'Delivery' && <button onClick={() => openPage('delivery-dashboard')}>Delivery Dashboard</button>}
        </nav>
        <div className="header-center"><span className="live-dot" /> Dairout, Assiut <span className="header-divider" /> Thursday 12 Dec 2024</div>
        <div className="header-actions">
          <button type="button" className="home-admin-link" onClick={() => openPage('admin')}>Admin</button>
          <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
          <button type="button" className="home-cart-button" onClick={() => openPage('cart')} aria-label={`Open cart, ${cartCount} items`}>▢<b>{cartCount}</b></button>
          <button type="button" onClick={() => openPage('account-dashboard')} aria-label="Open notifications">◌</button>
          <button className="profile" onClick={() => openPage('account')} aria-label="Account">M</button>
        </div>
      </header>

      <section id="discover" className={'prism-stage ' + (hovered ? 'is-' + hovered : '')} onPointerMove={updatePointer} onPointerLeave={() => setHovered(null)}>
        <div className="prism-grid" aria-hidden="true" />
        {[
          { key: 'store', title: 'Everything near you.', copy: 'Discover trusted local products selected from shops you know and love.', action: 'Browse store', detail: '1,240 products available', image: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1800&q=90', kicker: 'Local market' },
          { key: 'gym', title: 'Power up your routine.', copy: 'Book the right gym and trainers near you and start today.', action: 'Book training', detail: '18 gyms nearby', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=90', kicker: 'Daily movement' },
        ].map((panel) => (
          <button
            type="button"
            className={'prism-panel ' + panel.key + '-panel'}
            key={panel.key}
            onPointerEnter={() => setHovered(panel.key)}
            onFocus={() => setHovered(panel.key)}
            onClick={() => openPage(panel.key)}
            style={{ '--pointer-x': `${pointer.x * (panel.key === 'store' ? -14 : -20)}px`, '--pointer-y': `${pointer.y * (panel.key === 'store' ? -8 : -12)}px` }}
          >
            <img src={panel.image} alt={panel.title} />
            <div className="panel-tint" />
            <div className="panel-content">
              <span className="panel-kicker">{panel.key === 'store' ? '01' : '02'} / {panel.kicker}</span>
              <h1>{panel.title}</h1>
              <p>{panel.copy}</p>
              <span className="panel-detail">{panel.detail}</span>
              <span className="panel-action">{panel.action} <b>←</b></span>
            </div>
            <span className="panel-index">{panel.key === 'store' ? '01' : '02'}</span>
          </button>
        ))}
        <div className="prism-separator" aria-hidden="true"><span>Move pointer</span><i /></div>
        <div className="scroll-note"><span>Scroll</span><i /></div>
      </section>

      <div className="home-content">
        <section className="home-section home-discover">
          <div className="home-section-heading">
            <div><span className="home-kicker">MADE FOR DAIROUT</span><h2>Your city has more to offer.</h2><p>Find places, services, and experiences around you in one place.</p></div>
          </div>
          <form className="home-search" onSubmit={(event) => { event.preventDefault(); onSearch(searchQuery) }}>
            <span aria-hidden="true">⌕</span>
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search local products or shops..." aria-label="Search local products or shops" />
            <button type="submit">Search</button>
          </form>
          <div className="home-moods">
            <span>Pick a mood</span>
            {['Chill', 'Exciting', 'Romantic', 'Family', 'Budget-friendly', 'Treat myself'].map((mood) => (
              <button type="button" className={selectedMood === mood ? 'selected' : ''} key={mood} onClick={() => setSelectedMood(mood)}>{mood}</button>
            ))}
          </div>
        </section>

        <section id="categories" className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">01 / GET STARTED</span><h2>What can we help you with?</h2></div></div>
          <div className="home-category-grid">
            {categories.map((category) => (
              <button type="button" className="home-category-card" key={category.name} onClick={() => openPage(category.page)}>
                <span>{category.icon}</span><strong>{category.name}</strong><i>↗</i>
              </button>
            ))}
          </div>
        </section>

        <section id="market-featured" className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">LOCAL MARKET</span><h2>Picked from nearby shops.</h2><p>Browse products already available in the Quorb market.</p></div><button type="button" className="home-text-link" onClick={() => openPage('market')}>View all products ↗</button></div>
          <div className="home-products-grid">
            {featuredProducts.slice(0, 4).map((product) => (
              <article className="home-product-card" key={product.id}>
                <div className="home-product-image" style={{ background: product.color }}><img src={product.image} alt={product.title} /><span>{product.category}</span></div>
                  <div className="home-product-copy"><small>{product.store}</small><strong>{product.title}</strong><div><b>{Number(product.price).toLocaleString('en-US')} EGP</b><button type="button" disabled={pendingCartAdds.includes(product.id) || product.stock === 0} onClick={() => onAddToCart ? onAddToCart(product) : setCart((items) => [...items, product])}>{pendingCartAdds.includes(product.id) ? 'Adding…' : 'Add'}</button></div></div>
              </article>
            ))}
          </div>
        </section>

        <section id="pulse" className="home-section home-pulse-section">
          <div className="home-section-heading"><div><span className="home-kicker">02 / RIGHT NOW</span><h2>Happening in your city</h2></div><button type="button" className="home-text-link" onClick={() => openPage('reels')}>Explore local stories ↗</button></div>
          <div className="home-pulse-grid">
            {pulseItems.map((item) => (
              <button type="button" className="home-pulse-card" key={item.name} onClick={() => openPage(item.page)}>
                <span>{item.tag}</span><strong>{item.name}</strong><small>{item.detail}</small>
              </button>
            ))}
          </div>
        </section>

        <section id="map" className="home-section">
          <div className="home-map-card">
            <div><span className="home-kicker">03 / EXPLORE NEARBY</span><h2>Discover your city.</h2><p>Explore local places on the map, filter by service, and find what is close to home.</p><button type="button" onClick={() => openPage('services')}>Explore the map <b>↗</b></button></div>
            <div className="home-map-clusters" aria-hidden="true">{categories.slice(0, 6).map((item) => <span key={item.name}>{item.icon}<small>{item.name}</small></span>)}</div>
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">04 / EXPERIENCE BUILDER</span><h2>Build your day.</h2><p>Choose what works for you and get a simple local plan.</p></div></div>
          <div className="home-builder">
            <div className="home-itinerary"><span>☕</span><b>Café</b><i>↓</i><span>🛍️</span><b>Shopping</b><i>↓</i><span>🍔</span><b>Lunch</b><i>↓</i><span>🎮</span><b>Entertainment</b></div>
            <div className="home-builder-controls">
              {[
                ['budget', 'Budget', ['$', '$$', '$$$']],
                ['time', 'Time available', ['2h', '4h', 'Full day']],
                ['distance', 'Distance', ['Nearby', 'City-wide']],
                ['people', 'People', ['1–2', '3–5', '6+']],
              ].map(([key, label, options]) => (
                <div className="home-choice-row" key={key}><strong>{label}</strong><div>{options.map((option) => <button type="button" className={planChoices[key] === option ? 'selected' : ''} key={option} onClick={() => updatePlanChoice(key, option)}>{option}</button>)}</div></div>
              ))}
              <button type="button" className="home-primary-button" onClick={() => setPlanReady(true)}>Build my day <b>↗</b></button>
              {planReady && <p className="home-plan-result">Sample plan · {planChoices.budget} budget · {planChoices.time} · {planChoices.distance.toLowerCase()} · {planChoices.people} people. Start with a café, explore the market, then find a nearby activity.</p>}
            </div>
          </div>
        </section>

        <section className="home-section home-surprise-section">
          <span className="home-kicker">05 / CAN'T DECIDE?</span><h2>Let your city choose for you.</h2>
          <button type="button" className="home-surprise-button" onClick={() => setSurpriseReady(true)}>🎲 Surprise me</button>
          {surpriseReady && <div className="home-surprise-result"><strong>Your city has a plan for you</strong><span>☕ Café <i>→</i> 🎮 Local activity <i>→</i> 🍕 Dinner</span><button type="button" onClick={() => openPage('market')}>Explore the plan ↗</button></div>}
        </section>

        <section className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">06 / UNDISCOVERED</span><h2>Hidden in your city.</h2><p>Meet a few local places you might not know yet.</p></div></div>
          <div className="home-gem-grid">
            {hiddenGems.map((gem) => <button type="button" className="home-gem-card" key={gem.name} onClick={() => openPage(gem.page)}><span>{gem.icon}</span><strong>{gem.name}</strong><small>{gem.detail}</small></button>)}
          </div>
        </section>

        <section id="services-list" className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">07 / CIVIC SERVICES</span><h2>Everything your city offers.</h2><p>City essentials and everyday services, made easier to find.</p></div><button type="button" className="home-text-link" onClick={() => openPage('services')}>Explore services ↗</button></div>
          <div className="home-civic-grid">
            {civicServices.map(([icon, name, detail]) => <button type="button" key={name} onClick={() => openPage('services')}><span>{icon}</span><strong>{name}</strong><small>{detail}</small></button>)}
          </div>
        </section>

        <section id="leaderboard" className="home-section">
          <div className="home-section-heading"><div><span className="home-kicker">08 / COMMUNITY RANKED</span><h2>Best of the city.</h2></div><button type="button" className="home-text-link" onClick={() => openPage('market')}>Browse local businesses ↗</button></div>
          <div className="home-leaderboard">
            {cityLeaders.map(([rank, category, name]) => <button type="button" key={rank} onClick={() => openPage(category.includes('gym') ? 'gym' : 'market')}><b>{rank}</b><span><small>{category}</small><strong>{name}</strong></span><i>↗</i></button>)}
          </div>
        </section>

        <section className="home-finale"><span className="home-kicker">QUORB · DAIROUT</span><h2>Your city. One place.</h2><p>Explore more. Do more. Live more.</p></section>
      </div>

      <section className="kinetic-footer">
        <div>
          <span className="footer-label">Made for Dairout</span>
          <p>Local shopping, real movement, one community.</p>
        </div>
        <div className="footer-links"><a href="#categories">Categories</a><a href="#market-featured">Market</a><a href="#map">Map</a><a href="#services-list">Services</a><button type="button" onClick={() => openPage('admin')}>Admin dashboard</button><span>© 2026 Quorb</span></div>
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function MarketPage({ goHome, goPage, cart, setCart, onAddToCart, pendingCartAdds = [], notice, setNotice, merchantProducts = [], initialSearch = '', favoriteIds = [], onToggleFavorite, onStartChat, userRole, theme, onToggleTheme }) {
  const [category, setCategory] = useState('All')
  const [merchant, setMerchant] = useState('All')
  const [query, setQuery] = useState(() => initialSearch || new URLSearchParams(window.location.search).get('search') || '')

  const allProducts = [...merchantProducts, ...defaultProducts]
  const categories = ['All', ...new Set(allProducts.map((item) => item.category))]
  const merchants = ['All', ...new Set(allProducts.map((item) => item.store))]

  const visible = allProducts.filter((item) => {
    const categoryMatch = category === 'All' || item.category === category
    const merchantMatch = merchant === 'All' || item.store === merchant
    const queryMatch = item.title.toLowerCase().includes(query.toLowerCase())
    return categoryMatch && merchantMatch && queryMatch
  })

  const add = (product) => {
    if (onAddToCart) onAddToCart(product)
    else { setCart((items) => [...items, product]); setNotice('Added ' + product.title + ' to cart') }
  }

  return (
    <main className="inner-page market-page" dir="rtl">
      <Header page="market" goHome={goHome} goPage={goPage} cartCount={cart.length} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="page-hero market-hero">
        <div>
          <span className="eyebrow">01 / DAIROUT MARKET</span>
          <h1>Products you know.<br /><em>Delivered to your door.</em></h1>
          <p>Curated goods from Dairout sellers in one experience.</p>
        </div>
        <div className="hero-orbit"><span>local</span><strong>100%</strong><small>supported by<br />the city</small></div>
      </section>

      <section className="content-wrap">
        <div className="section-intro">
          <div>
            <span className="eyebrow">Explore</span>
            <h2>Everything in one screen.</h2>
          </div>
          <div className="search-field"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search for a product..." /></div>
        </div>

        <div className="market-filters">
          <div className="filter-group">
            <span>By category</span>
            {categories.map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="filter-group">
            <span>By merchant</span>
            {merchants.map((item) => <button className={merchant === item ? 'selected' : ''} key={item} onClick={() => setMerchant(item)}>{item}</button>)}
          </div>
        </div>

        <div className="category-tabs"><span>{visible.length} items</span></div>

        <div className="market-grid">
          {visible.map((product) => (
            <article className="market-card" key={product.id}>
              <div className="market-image" style={{ background: product.color }}>
                <img src={product.image} alt={product.title} />
                <button onClick={async () => { if (!onToggleFavorite) return; try { await onToggleFavorite(product.id, !favoriteIds.includes(product.id)) } catch (error) { setNotice(error.message) } }} aria-label={favoriteIds.includes(product.id) ? 'Remove from favorites' : 'Add to favorites'}>{favoriteIds.includes(product.id) ? '♥' : '♡'}</button>
                <span>{product.category}</span>
              </div>
              <div className="market-card-body">
                <small>{product.store}</small>
                <h3>{product.title}</h3>
                {product.seller_id && onStartChat && <button type="button" className="chat-producer-button" onClick={() => onStartChat(product.seller_id)}>Chat with producer</button>}
                <div className="product-price">
                  <strong>{product.price.toLocaleString('en-US')} EGP</strong>
                  <del>{product.old.toLocaleString('en-US')}</del>
                  <button type="button" onClick={() => add(product)} disabled={product.stock === 0 || pendingCartAdds.includes(product.id)} aria-label={`Add ${product.title} to cart`}>{pendingCartAdds.includes(product.id) ? '…' : '+'}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {visible.length === 0 && <p className="market-empty">No products match this search. Check back when local sellers publish inventory.</p>}
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function GymPage({ goHome, goPage, notice, setNotice, userRole, theme, onToggleTheme }) {
  const book = (gym) => setNotice(`Online booking for ${gym.name} is not available yet. Please contact the gym directly.`)

  return (
    <main className="inner-page gym-page" dir="rtl">
      <Header page="gym" goHome={goHome} goPage={goPage} cartCount={0} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="page-hero gym-hero">
        <div>
          <span className="eyebrow">02 / DAIROUT FITNESS</span>
          <h1>Make your space<br /><em>stronger every day.</em></h1>
          <p>Choose the best gym near you and begin your routine.</p>
        </div>
        <div className="gym-hero-stat"><strong>18</strong><span>gyms<br />nearby</span><i>↗</i></div>
      </section>

      <section className="content-wrap">
        <div className="section-intro">
          <div><span className="eyebrow">Pick your place</span><h2>Your workout starts here.</h2></div>
          <button className="filter-button" onClick={() => setNotice('Gym distance sorting is not available until verified gym locations are provided.')}>⌖ Closest</button>
        </div>

        <div className="gym-list">
          {gyms.map((gym) => (
            <article className="gym-list-card" key={gym.id}>
              <div className="gym-photo"><img src={gym.image} alt={gym.name} /><span>★ {gym.rating}</span></div>
              <div className="gym-card-main">
                <div>
                  <span className="gym-type">{gym.type}</span>
                  <h3>{gym.name}</h3>
                  <p>⌖ {gym.place}</p>
                </div>
                <div className="gym-stats"><span><b>{gym.members}</b> active members</span><span><b>06:00</b> — <b>12:00</b></span></div>
              </div>
              <div className="gym-card-action">
                <span>from <strong>{gym.price} EGP</strong><small>/ month</small></span>
                <button onClick={() => book(gym)}>Book now <b>←</b></button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function ServiceMapController({ services, selectedService, currentLocation }) {
  const map = useMap()

  useEffect(() => {
    if (currentLocation) {
      map.flyTo(currentLocation, 15, { duration: 0.7 })
      return
    }

    if (selectedService) {
      map.flyTo(selectedService.position, 15, { duration: 0.7 })
      return
    }

    if (services.length > 1) {
      map.fitBounds(L.latLngBounds(services.map((service) => service.position)), { padding: [40, 40], maxZoom: 14 })
    } else if (services.length === 1) {
      map.setView(services[0].position, 15)
    }
  }, [currentLocation, map, selectedService, services])

  return null
}

function ServicesPage({ goHome, goPage, notice, setNotice, userRole, theme, onToggleTheme }) {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [currentLocation, setCurrentLocation] = useState(null)
  const [directoryBusinesses, setDirectoryBusinesses] = useState([])
  const [directoryCategories, setDirectoryCategories] = useState([])
  const [directoryLoading, setDirectoryLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([apiFetch('/api/directory/categories'), apiFetch('/api/directory/businesses')])
      .then(([categories, businesses]) => { if (active) { setDirectoryCategories(categories); setDirectoryBusinesses(businesses) } })
      .catch((error) => { if (active) setNotice(error.message) })
      .finally(() => { if (active) setDirectoryLoading(false) })
    return () => { active = false }
  }, [])

  const serviceLocations = directoryBusinesses.map((business) => ({
    id: business.id,
    name: business.name,
    category: business.category_name || 'General',
    detail: business.description || 'Local business',
    place: business.address,
    position: [business.latitude || mapCenter[0], business.longitude || mapCenter[1]],
    rating: business.rating,
    phone: business.phone,
    website: business.website,
    hours: business.hours || [],
  }))

  const filteredServices = serviceLocations.filter((service) => {
    const selectedCategory = directoryCategories.find((item) => item.slug === category)
    const categoryMatch = category === 'All' || service.category === (selectedCategory?.name || category)
    const queryMatch = `${service.name} ${service.detail} ${service.place}`.toLowerCase().includes(query.toLowerCase())
    return categoryMatch && queryMatch
  })
  const selectedService = filteredServices.find((service) => service.id === selectedId)

  const selectService = (service) => {
    setCurrentLocation(null)
    setSelectedId(service.id)
  }

  const locateUser = () => {
    if (!navigator.geolocation) {
      setNotice('Location is not available in this browser')
      return
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setSelectedId(null)
        setCurrentLocation([coords.latitude, coords.longitude])
      },
      () => setNotice('Location permission was not granted'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <main className="inner-page services-page" dir="rtl">
      <Header page="services" goHome={goHome} goPage={goPage} cartCount={0} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="services-hero">
        <div>
          <span className="eyebrow">03 / DAIROUT SERVICES</span>
          <h1>Find what you need.<br /><em>Close to home.</em></h1>
          <p>Explore local places by category and see them on the map.</p>
        </div>
        <div className="services-count"><strong>{filteredServices.length.toString().padStart(2, '0')}</strong><span>places<br />nearby</span></div>
      </section>

      <section className="services-content">
        <div className="services-toolbar">
          <div className="service-categories" aria-label="Filter by service type">
            <button className={category === 'All' ? 'selected' : ''} onClick={() => setCategory('All')}>All</button>
            {directoryCategories.map((item) => (
              <button key={item.id} className={category === item.slug ? 'selected' : ''} onClick={() => setCategory(item.slug)}>{item.name}</button>
            ))}
          </div>
          <label className="service-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services..." /></label>
        </div>

        <div className="services-layout">
          <div className="services-map-shell">
            <MapContainer center={mapCenter} zoom={14} scrollWheelZoom={false} aria-label="Map of local services">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ServiceMapController services={filteredServices} selectedService={selectedService} currentLocation={currentLocation} />
              {filteredServices.map((service, index) => (
                <Marker
                  key={service.id}
                  position={service.position}
                  icon={L.divIcon({
                    className: 'service-marker-wrap',
                    html: `<span class="service-marker${selectedId === service.id ? ' is-selected' : ''}"><b>${index + 1}</b></span>`,
                    iconSize: [34, 40],
                    iconAnchor: [17, 38],
                  })}
                  eventHandlers={{ click: () => selectService(service) }}
                >
                  <Popup><strong>{service.name}</strong><br />{service.place}</Popup>
                </Marker>
              ))}
              {currentLocation && <CircleMarker center={currentLocation} radius={8} pathOptions={{ color: '#fff', weight: 3, fillColor: '#4389b5', fillOpacity: 1 }}><Popup>Your location</Popup></CircleMarker>}
            </MapContainer>
            <button type="button" className="locate-button" onClick={locateUser} aria-label="Find my location" title="Find my location">⌖</button>
            <span className="map-credit">Map data &copy; OpenStreetMap</span>
          </div>

          <div className="services-results" aria-live="polite">
            <div className="services-results-heading"><strong>{filteredServices.length} places</strong><span>in Dairout</span></div>
            <div className="services-list">
              {directoryLoading && <p className="services-empty">Loading verified businesses…</p>}
              {filteredServices.map((service, index) => (
                <article className={'service-listing' + (selectedId === service.id ? ' is-selected' : '')} key={service.id}>
                  <button type="button" className="service-listing-main" onClick={() => selectService(service)}>
                    <span className="service-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="service-listing-copy"><small>{service.category} · {service.detail}</small><strong>{service.name}</strong><span>{service.place}</span></span>
                    {service.rating && <span className="service-rating">★ {service.rating}</span>}
                  </button>
                  <span className="service-listing-actions">
                    {service.phone && <a href={`tel:${service.phone}`} className="service-map-link">Call</a>}
                    {service.website && <a href={service.website} target="_blank" rel="noreferrer" className="service-map-link">Website</a>}
                    <a href={`https://www.openstreetmap.org/?mlat=${service.position[0]}&mlon=${service.position[1]}#map=16/${service.position[0]}/${service.position[1]}`} target="_blank" rel="noreferrer" className="service-map-link">Open map <span aria-hidden="true">↗</span></a>
                  </span>
                </article>
              ))}
              {filteredServices.length === 0 && <p className="services-empty">No places match this search.</p>}
            </div>
            <p className="services-disclaimer">Public listings appear after administrator approval.</p>
          </div>
        </div>
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function ChatPage({ goHome, goPage, authenticated, csrfToken, notice, setNotice, initialParticipantId, userRole, theme, onToggleTheme }) {
  const [conversations, setConversations] = useState([])
  const [users, setUsers] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [conversation, setConversation] = useState(null)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')

  const loadConversations = useCallback(async () => {
    if (!authenticated) return
    try { setConversations(await apiFetch('/api/chat/conversations')) } catch (error) { setNotice(error.message) }
  }, [authenticated, setNotice])

  const openConversation = useCallback(async (id) => {
    setSelectedId(id)
    try { setConversation(await apiFetch(`/api/chat/conversations/${id}`)) } catch (error) { setNotice(error.message) }
  }, [setNotice])

  useEffect(() => {
    if (!authenticated) return
    loadConversations()
    apiFetch(`/api/chat/users?q=${encodeURIComponent(query)}`).then(setUsers).catch(() => setUsers([]))
  }, [authenticated, loadConversations, query])

  useEffect(() => {
    if (!authenticated || !initialParticipantId) return
    apiFetch('/api/chat/conversations', { method: 'POST', body: JSON.stringify({ participantId: initialParticipantId }) }, csrfToken)
      .then((created) => { loadConversations(); openConversation(created.id) })
      .catch((error) => setNotice(error.message))
  }, [authenticated, csrfToken, initialParticipantId, loadConversations, openConversation, setNotice])

  useEffect(() => {
    if (!authenticated) return undefined
    const refresh = () => {
      loadConversations()
      if (selectedId) openConversation(selectedId)
    }
    const interval = window.setInterval(refresh, 5000)
    return () => window.clearInterval(interval)
  }, [authenticated, loadConversations, openConversation, selectedId])

  const sendMessage = async (event) => {
    event.preventDefault()
    if (!selectedId || !message.trim()) return
    try {
      const sent = await apiFetch(`/api/chat/conversations/${selectedId}/messages`, { method: 'POST', body: JSON.stringify({ message }) }, csrfToken)
      setConversation((current) => current ? { ...current, messages: [...current.messages, sent] } : current)
      setMessage('')
      loadConversations()
    } catch (error) { setNotice(error.message) }
  }

  const startConversation = async (participantId) => {
    try {
      const created = await apiFetch('/api/chat/conversations', { method: 'POST', body: JSON.stringify({ participantId }) }, csrfToken)
      await loadConversations()
      await openConversation(created.id)
    } catch (error) { setNotice(error.message) }
  }

  if (!authenticated) {
    return <main className="inner-page account-page" dir="rtl"><Header page="chat" goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} /><section className="account-content"><h1>Chats</h1><p>Please sign in to message users or sellers.</p><button type="button" onClick={() => goPage('login')}>Sign in</button></section></main>
  }

  return (
    <main className="inner-page account-page" dir="rtl">
      <Header page="chat" goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="account-content chat-layout">
        <aside className="chat-sidebar">
          <h1>Chats</h1>
          <label className="chat-search"><span>Find a person or seller</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users and sellers..." /></label>
          {query.trim() && <div className="chat-user-results">{users.map((user) => <button type="button" key={user.id} onClick={() => startConversation(user.id)}><b>{user.name}</b><small>{user.role}</small></button>)}</div>}
          <div className="chat-conversation-list">
            {conversations.map((item) => <button type="button" className={selectedId === item.id ? 'selected' : ''} key={item.id} onClick={() => openConversation(item.id)}><b>{item.participant_name}</b><small>{item.last_message || 'Start a conversation'}</small></button>)}
            {conversations.length === 0 && <p>No conversations yet.</p>}
          </div>
        </aside>
        <section className="chat-window" aria-live="polite">
          {conversation ? <>
            <header><b>{conversation.participant.name}</b><small>{conversation.participant.role}</small></header>
            <div className="chat-messages">
              {conversation.messages.map((item) => <article className={item.sender_id === conversation.participant.id ? 'incoming' : 'outgoing'} key={item.id}><small>{item.sender_name}</small><p>{item.body}</p></article>)}
            </div>
            <form className="chat-compose" onSubmit={sendMessage}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a message..." /><button type="submit" disabled={!message.trim()}>Send</button></form>
          </> : <div className="chat-empty"><h2>Select a conversation</h2><p>Search for a user or producer to start chatting.</p></div>}
        </section>
      </section>
      {notice && <div className="kinetic-toast">{notice}</div>}
    </main>
  )
}

function AccountPage({ goHome, goPage, profile, setProfile, userRole, notice, setNotice, onLogout, onApplyStore, onSaveProfile, theme, onToggleTheme }) {
  const [draft, setDraft] = useState(() => ({
    name: '',
    email: '',
    phone: '',
    goal: '',
    budget: 'Economy',
    storeName: '',
    storeCategory: '',
    storeAddress: '',
    ...profile,
  }))
  const [role, setRole] = useState(['Seller', 'Admin', 'Super Admin'].includes(userRole) ? 'merchant' : 'user')

  useEffect(() => {
    setDraft((current) => ({ ...current, ...profile }))
  }, [profile])

  const saveProfile = async (event) => {
    event.preventDefault()
    const requiredFields = role === 'merchant'
      ? [draft.name, draft.email, draft.phone, draft.storeName, draft.storeCategory, draft.storeAddress]
      : [draft.name, draft.email, draft.phone, draft.goal]
    if (requiredFields.some((value) => !value?.trim())) {
      setNotice(role === 'merchant' ? 'Complete your contact and business details first' : 'Complete your contact details and main goal first')
      return
    }

    if (role === 'merchant' && onApplyStore) {
      try {
        await onApplyStore({ name: draft.storeName, category: draft.storeCategory, address: draft.storeAddress, description: '' })
      } catch (error) {
        setNotice(error.message)
        return
      }
    }
    let savedProfile = role === 'merchant'
      ? draft
      : { ...draft, storeName: '', storeCategory: '', storeAddress: '' }
    if (onSaveProfile) {
      try {
        const result = await onSaveProfile({ name: draft.name, email: draft.email, phone: draft.phone, goal: draft.goal, budget: draft.budget })
        savedProfile = { ...savedProfile, name: result.name, email: result.email, phone: result.phone, goal: result.goal, budget: result.budget }
      } catch (error) {
        setNotice(error.message)
        return
      }
    }
    setProfile(savedProfile)
    setNotice(role === 'merchant' ? 'Seller application submitted. It is pending administrator approval.' : 'User profile saved successfully')
  }

  const recommendedProducts = defaultProducts.filter((item) => (draft.goal === 'Fitness' ? item.category === 'Sports' : item.category === 'Fashion')).slice(0, 2)
  const recommendedGyms = gyms.filter((gym) => (draft.goal === 'Fitness' ? gym.type !== 'Women only' : true)).slice(0, 2)

  return (
    <main className="inner-page account-page" dir="rtl">
      <Header page="account" goHome={goHome} goPage={goPage} cartCount={0} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="account-hero">
        <div>
          <span className="eyebrow">{role === 'merchant' ? 'MERCHANT REGISTRATION / 00' : 'USER REGISTRATION / 00'}</span>
          <h1>{role === 'merchant' ? <>Set up your shop.<br /><em>Meet your customers.</em></> : <>Make Quorb<br /><em>work for you.</em></>}</h1>
          <p>{role === 'merchant' ? 'Add your contact and business details to create a merchant profile.' : 'Add your details and interests for recommendations that fit you.'}</p>
        </div>
        <div className="account-orbit"><span>Suggestions</span><strong>01</strong><small>based on<br />your choices</small></div>
      </section>

      <section className="account-content">
        <div className="account-grid">
          <form className="profile-card" onSubmit={saveProfile}>
            <div className="card-heading">
              <div><span className="eyebrow">ACCOUNT SETUP</span><h2>Your details</h2></div>
              <span className="role-chip">{role === 'merchant' ? 'Merchant' : 'User'}</span>
            </div>
            <div className="role-switch">
              <button type="button" className={role === 'user' ? 'selected' : ''} onClick={() => setRole('user')}>Regular user</button>
              <button type="button" className={role === 'merchant' ? 'selected' : ''} onClick={() => setRole('merchant')}>Merchant</button>
            </div>
            <label className="field-label">Full name<input required autoComplete="name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Ahmed Ali" /></label>
            <label className="field-label">Email address<input required type="email" autoComplete="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} placeholder="you@example.com" /></label>
            <label className="field-label">Phone number<input required type="tel" autoComplete="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="01xxxxxxxxx" /></label>
            {role === 'user' ? (
            <>
              <label className="field-label">Main interest<select required value={draft.goal} onChange={(event) => setDraft({ ...draft, goal: event.target.value })}><option value="">Choose your interest</option><option value="Fitness">Fitness and strength</option><option value="Weight loss">Weight loss and activity</option><option value="Style">Style and fashion</option></select></label>
              <label className="field-label">Budget<select value={draft.budget} onChange={(event) => setDraft({ ...draft, budget: event.target.value })}><option value="Economy">Economy</option><option value="Standard">Standard</option><option value="Premium">Premium</option></select></label>
            </>
            ) : (
            <>
              <label className="field-label">Store name<input required autoComplete="organization" value={draft.storeName} onChange={(event) => setDraft({ ...draft, storeName: event.target.value })} placeholder="Your shop name" /></label>
              <label className="field-label">Business category<select required value={draft.storeCategory} onChange={(event) => setDraft({ ...draft, storeCategory: event.target.value })}><option value="">Choose a category</option><option value="Fashion">Fashion</option><option value="Sports">Sports and fitness</option><option value="Electronics">Electronics</option><option value="Food">Food and drink</option><option value="Services">Services</option></select></label>
              <label className="field-label">Store address<input required autoComplete="street-address" value={draft.storeAddress} onChange={(event) => setDraft({ ...draft, storeAddress: event.target.value })} placeholder="Street, area, and city" /></label>
            </>
            )}
            <button type="submit" className="primary-button">Save profile</button>
            {onLogout && <button type="button" className="secondary-button" onClick={onLogout}>Sign out</button>}
          </form>

          <aside className="recommendations">
            <p className="recommendation-copy">We use your goals and budget to personalize suggestions.</p>
            <div className="dashboard-shortcuts">
              <button type="button" className="secondary-button" onClick={() => goPage('account-dashboard')}>Open user dashboard</button>
              {['Seller', 'merchant'].includes(userRole) && <button type="button" className="secondary-button" onClick={() => goPage('seller-dashboard')}>Open seller dashboard</button>}
            </div>
            <h3>Recommended products</h3>
            <div className="mini-recommendations">
              {recommendedProducts.map((item) => (
                <article key={item.id}>
                  <img src={item.image} alt={item.title} />
                  <div><strong>{item.title}</strong><small>{item.store}</small><b>{item.price.toLocaleString('en-US')} EGP</b></div>
                </article>
              ))}
            </div>
            <h3>Suitable gyms</h3>
            <div className="gym-recommendations">
              {recommendedGyms.map((gym) => (
                <article key={gym.id}><span>{gym.name}</span><small>{gym.type}</small></article>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function MerchantPage({ goHome, goPage, notice, setNotice, merchantProducts = [], sellerStores = [], onAddProduct, profile, csrfToken, userRole, theme, onToggleTheme }) {
  const [reels, setReels] = useState([])
  const [loadingReels, setLoadingReels] = useState(true)
  const [reelLoadError, setReelLoadError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [product, setProduct] = useState(defaultProducts[0]?.title || '')
  const [videoFile, setVideoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [savingReel, setSavingReel] = useState(false)
  const [newProductName, setNewProductName] = useState('')
  const [newProductCategory, setNewProductCategory] = useState('Fashion')
  const [newProductPrice, setNewProductPrice] = useState('')
  const [newProductStock, setNewProductStock] = useState('1')
  const [newProductImage, setNewProductImage] = useState('')
  const [savingProduct, setSavingProduct] = useState(false)

  const approvedStore = sellerStores.find((store) => store.status === 'approved')
  const storeName = approvedStore?.name || profile.storeName || 'Your store'
  const merchantName = profile.name || storeName
  const productOptions = [...new Set([...defaultProducts, ...merchantProducts].map((item) => item.title))]

  useEffect(() => {
    let active = true
    fetch('/api/reels')
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load reels')
        return response.json()
      })
      .then((items) => { if (active) setReels(items) })
      .catch(() => { if (active) setReelLoadError('Unable to load reels. Check that the server is running.') })
      .finally(() => { if (active) setLoadingReels(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!previewUrl.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const resetReelForm = () => {
    setEditingId(null)
    setTitle('')
    setCaption('')
    setProduct(defaultProducts[0]?.title || '')
    setVideoFile(null)
    setPreviewUrl('')
  }

  const chooseVideo = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('video/') || file.size > 50 * 1024 * 1024) {
      setNotice('Choose a video smaller than 50MB.')
      event.target.value = ''
      return
    }
    setVideoFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const editReel = (reel) => {
    setEditingId(reel.id)
    setTitle(reel.title)
    setCaption(reel.caption)
    setProduct(reel.product || defaultProducts[0]?.title || '')
    setVideoFile(null)
    setPreviewUrl(reel.mediaUrl)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveReel = async (event) => {
    event.preventDefault()
    if (!title.trim() || !caption.trim() || (!editingId && !videoFile)) {
      setNotice('Add a video, title, and description before publishing.')
      return
    }

    const formData = new FormData()
    formData.append('title', title.trim())
    formData.append('caption', caption.trim())
    formData.append('product', product)
    if (videoFile) formData.append('video', videoFile)

    setSavingReel(true)
    try {
      const response = await fetch(editingId ? `/api/reels/${editingId}` : '/api/reels', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'x-csrf-token': csrfToken },
        body: formData,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to save reel')
      setReels((items) => editingId ? items.map((item) => item.id === result.id ? result : item) : [result, ...items])
      resetReelForm()
      setNotice(editingId ? 'Reel updated.' : 'Reel published.')
    } catch (error) {
      setNotice(error.message || 'Unable to save reel.')
    } finally {
      setSavingReel(false)
    }
  }

  const deleteReel = async (reel) => {
    if (!window.confirm(`Delete “${reel.title}”?`)) return
    try {
      const response = await fetch(`/api/reels/${reel.id}`, { method: 'DELETE', headers: { 'x-csrf-token': csrfToken } })
      if (!response.ok) throw new Error('Unable to delete reel')
      setReels((items) => items.filter((item) => item.id !== reel.id))
      if (editingId === reel.id) resetReelForm()
      setNotice('Reel deleted.')
    } catch {
      setNotice('Unable to delete reel. Check that the server is running.')
    }
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    const price = Number(newProductPrice)
    const stock = Number(newProductStock)
    if (!approvedStore) {
      setNotice('An approved store is required before publishing products.')
      return
    }
    if (!newProductName.trim() || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
      setNotice('Enter a product name, a price above zero, and a valid stock quantity.')
      return
    }

    const nextProduct = {
      title: newProductName.trim(),
      storeId: approvedStore.id,
      store: storeName,
      merchant: merchantName,
      category: newProductCategory,
      price,
      stock,
      old: Math.round(price * 1.22),
      image: newProductImage || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=85',
      color: '#f0e5d7',
    }

    setSavingProduct(true)
    try {
      await onAddProduct(nextProduct)
      setNewProductName('')
      setNewProductCategory('Fashion')
      setNewProductPrice('')
      setNewProductStock('1')
      setNewProductImage('')
      setProduct(nextProduct.title)
      setNotice('Product added to the market')
    } catch (error) {
      setNotice(error.message)
    } finally {
      setSavingProduct(false)
    }
  }

  return (
    <main className="inner-page merchant-page" dir="rtl">
      <Header page="merchant" goHome={goHome} goPage={goPage} cartCount={0} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="merchant-top">
        <div>
          <span className="eyebrow">MERCHANT STUDIO / 01</span>
          <h1>Make every product<br /><em>worth a closer look.</em></h1>
          <p>Upload, edit, and publish short videos for your shop.</p>
          <button type="button" className="secondary-button merchant-dashboard-link" onClick={() => goPage('seller-dashboard')}>Open seller dashboard ↗</button>
        </div>
        <div className="merchant-profile">
          <div className="merchant-avatar">{storeName[0]}</div>
          <div><strong>{storeName}</strong><small>Merchant studio · {profile.storeAddress || 'Dairout'}</small></div>
          <span className="verified">✓</span>
        </div>
      </section>

      <section className="merchant-content">
        <div className="merchant-stats">
          <div><small>Published reels</small><strong>{reels.length}</strong></div>
          <div><small>Active products</small><strong>{merchantProducts.length + defaultProducts.length}</strong></div>
          <div><small>Total likes</small><strong>{reels.reduce((total, reel) => total + reel.likes, 0)}</strong></div>
          <div><small>Video limit</small><strong>50 <i>MB</i></strong></div>
        </div>

        <div className="merchant-layout">
          <form className="upload-card" onSubmit={saveReel}>
            <div className="card-heading">
              <div><span className="eyebrow">REEL EDITOR</span><h2>{editingId ? 'Edit reel' : 'Publish a reel'}</h2></div>
              <span className="draft-dot">{editingId ? 'Editing' : 'New video'}</span>
            </div>
            <label className="upload-drop">
              <input type="file" accept="video/*" onChange={chooseVideo} />
              <span className="upload-icon">＋</span>
              <strong>{videoFile ? videoFile.name : editingId ? 'Replace video (optional)' : 'Choose a video'}</strong>
              <small>MP4, MOV, or WebM · up to 50MB</small>
            </label>
            <div className="upload-preview">
              {previewUrl ? <video src={previewUrl} controls playsInline /> : <><span>Video preview</span><small>Your clip appears here before publishing</small></>}
            </div>
            <label className="field-label">Reel title<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your video a title" /></label>
            <label className="field-label">Description<textarea required value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Tell viewers what makes it worth watching" /></label>
            <label className="field-label">Link to a product<select value={product} onChange={(event) => setProduct(event.target.value)}>{productOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <div className="reel-form-actions">
              <button type="submit" className="primary-button" disabled={savingReel}>{savingReel ? 'Saving...' : editingId ? 'Save changes' : 'Publish video'}</button>
              {editingId && <button type="button" className="secondary-button" onClick={resetReelForm}>Cancel edit</button>}
            </div>
          </form>

          <aside className="merchant-reels">
            <div className="card-heading">
              <div><span className="eyebrow">YOUR LIBRARY</span><h2>Manage videos</h2></div>
              <span className="count-dot">{reels.length}</span>
            </div>
            {loadingReels && <p className="reels-empty">Loading videos...</p>}
            {reelLoadError && <p className="reels-empty">{reelLoadError}</p>}
            {!loadingReels && reels.length === 0 && <p className="reels-empty">No videos published yet. Upload your first reel.</p>}
            {reels.map((reel) => (
              <article key={reel.id} className="reel-item">
                <div className="reel-thumb"><video src={reel.mediaUrl} muted playsInline preload="metadata" /></div>
                <div className="reel-copy"><strong>{reel.title}</strong><small>{reel.product || 'No linked product'}</small><span>{reel.likes} likes</span></div>
                <div className="reel-manage-actions">
                  <button type="button" onClick={() => editReel(reel)} aria-label={`Edit ${reel.title}`} title="Edit reel">Edit</button>
                  <button type="button" onClick={() => deleteReel(reel)} aria-label={`Delete ${reel.title}`} title="Delete reel">Delete</button>
                </div>
              </article>
            ))}
          </aside>
        </div>

        <form className="merchant-product-upload" onSubmit={saveProduct}>
          <div className="card-heading">
            <div><span className="eyebrow">PRODUCT / NEW</span><h2>Add a new product</h2></div>
            <span className="draft-dot">Visible in market</span>
          </div>
          <label className="field-label">Product name<input required value={newProductName} onChange={(event) => setNewProductName(event.target.value)} placeholder="Example: Elegant cotton shirt" /></label>
          <label className="field-label">Category<select value={newProductCategory} onChange={(event) => setNewProductCategory(event.target.value)}><option value="Fashion">Fashion</option><option value="Sports">Sports</option><option value="Electronics">Electronics</option></select></label>
          <label className="field-label">Price<input required type="number" min="0.01" step="0.01" value={newProductPrice} onChange={(event) => setNewProductPrice(event.target.value)} placeholder="299" /></label>
          <label className="field-label">Stock quantity<input required type="number" min="0" step="1" value={newProductStock} onChange={(event) => setNewProductStock(event.target.value)} /></label>
          <label className="field-label">Product image URL<input value={newProductImage} onChange={(event) => setNewProductImage(event.target.value)} placeholder="https://..." /></label>
          {!approvedStore && <p role="status" className="form-error">Product publishing becomes available after your store is approved.</p>}
          <button type="submit" className="primary-button" disabled={savingProduct || !approvedStore}>{savingProduct ? 'Saving...' : 'Add to market'}</button>
        </form>
      </section>

      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function ReelsPage({ goHome, goPage, notice, setNotice, userRole, csrfToken, authenticated, theme, onToggleTheme }) {
  const [reels, setReels] = useState([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reelLoadError, setReelLoadError] = useState('')
  const [likeBusy, setLikeBusy] = useState(false)
  const [likedIds, setLikedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dairout-liked-reels') || '[]').map(String) } catch { return [] }
  })

  useEffect(() => {
    let active = true
    fetch('/api/reels')
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load reels')
        return response.json()
      })
      .then((items) => {
        if (!active) return
        setReels(items)
        const sharedId = new URLSearchParams(window.location.search).get('reel')
        const sharedIndex = items.findIndex((reel) => String(reel.id) === sharedId)
        if (sharedIndex >= 0) setIndex(sharedIndex)
      })
      .catch(() => { if (active) setReelLoadError('Unable to load reels. Check that the server is running.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const reel = reels[index]
  const liked = reel ? likedIds.includes(String(reel.id)) : false

  const toggleLike = async () => {
    if (!authenticated) {
      setNotice('Sign in to like a reel.')
      goPage('login')
      return
    }
    if (likeBusy) return
    const nextLiked = !liked
    setLikeBusy(true)
    try {
      const response = await fetch(`/api/reels/${reel.id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ liked: nextLiked }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to update like')
      const reelId = String(reel.id)
      setLikedIds((current) => {
        const next = nextLiked ? [...new Set([...current, reelId])] : current.filter((id) => id !== reelId)
        localStorage.setItem('dairout-liked-reels', JSON.stringify(next))
        return next
      })
      setReels((items) => items.map((item) => item.id === reel.id ? { ...item, likes: result.likes } : item))
    } catch (error) {
      setNotice(error.message || 'Unable to update like.')
    } finally {
      setLikeBusy(false)
    }
  }

  const shareReel = async () => {
    const url = new URL(window.location.href)
    url.searchParams.set('page', 'reels')
    url.searchParams.set('reel', reel.id)
    try {
      if (navigator.share) {
        await navigator.share({ title: reel.title, text: reel.caption, url: url.toString() })
      } else {
        await navigator.clipboard.writeText(url.toString())
        setNotice('Reel link copied.')
      }
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('Unable to share this reel.')
    }
  }

  const moveReel = (step) => setIndex((current) => (current + step + reels.length) % reels.length)

  return (
    <main className="inner-page reels-page" dir="rtl">
      <Header page="reels" goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="reels-heading">
        <div><span className="eyebrow">DAIROUT / SHORT VIDEOS</span><h1>Reels <em>from local shops.</em></h1></div>
        <span>{reels.length} videos</span>
      </section>
      {loading ? <div className="reels-empty-state">Loading videos...</div> : reelLoadError ? (
        <div className="reels-empty-state"><strong>Videos unavailable</strong><p>{reelLoadError}</p></div>
      ) : !reel ? (
        <div className="reels-empty-state">
          <strong>No reels yet</strong>
          <p>Videos from local sellers will appear here.</p>
          {userRole === 'merchant' && <button type="button" onClick={() => goPage('merchant')}>Open seller studio</button>}
        </div>
      ) : (
        <section className="reels-viewer" aria-label="Reels viewer">
          <div className="reel-stage">
            <video key={reel.id} className="reel-player" src={reel.mediaUrl} controls autoPlay muted loop playsInline />
            <div className="reel-video-copy"><span>{reel.product || 'Local shop'}</span><h2>{reel.title}</h2><p>{reel.caption}</p></div>
          </div>
          <div className="reel-viewer-rail">
            <div className="reel-seller-mark">Q</div>
            <button type="button" className={'reel-action-button' + (liked ? ' is-liked' : '')} onClick={toggleLike} disabled={likeBusy} aria-label={liked ? 'Unlike reel' : 'Like reel'}><span>{liked ? '♥' : '♡'}</span><small>{reel.likes}</small></button>
            <button type="button" className="reel-action-button" onClick={shareReel} aria-label="Share reel"><span>↗</span><small>Share</small></button>
            <button type="button" className="reel-step-button" onClick={() => moveReel(-1)} aria-label="Previous reel" disabled={reels.length < 2}>↑</button>
            <button type="button" className="reel-step-button" onClick={() => moveReel(1)} aria-label="Next reel" disabled={reels.length < 2}>↓</button>
            <span className="reel-position">{index + 1} / {reels.length}</span>
          </div>
        </section>
      )}
      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function AuthPage({ mode = 'login', onAuthenticated, goHome, goPage, theme, onToggleTheme }) {
  const [isRegister, setIsRegister] = useState(mode === 'register')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(form) })
      const result = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: form.email, password: form.password }) })
      onAuthenticated(result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="inner-page account-page" dir="rtl">
      <Header page="account" goHome={goHome} goPage={goPage} cartCount={0} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="account-content">
        <form className="profile-card" onSubmit={submit} style={{ maxWidth: 520, margin: '40px auto' }}>
          <div className="card-heading"><div><span className="eyebrow">QUORB ACCOUNT</span><h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2></div></div>
          {error && <p role="alert" className="form-error">{error}</p>}
          {isRegister && <label className="field-label">Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoComplete="name" /></label>}
          <label className="field-label">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" /></label>
          {isRegister && <label className="field-label">Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} autoComplete="tel" /></label>}
          <label className="field-label">Password<input required minLength={8} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete={isRegister ? 'new-password' : 'current-password'} /></label>
          <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : (isRegister ? 'Create account' : 'Sign in')}</button>
          <button className="secondary-button" type="button" onClick={() => { setIsRegister(!isRegister); setError('') }}>{isRegister ? 'I already have an account' : 'Create a new account'}</button>
        </form>
      </section>
    </main>
  )
}

function AccessDenied({ message = 'Please sign in to continue.', onSignIn }) {
  return <section className="account-content"><div className="profile-card" style={{ maxWidth: 620, margin: '50px auto' }}><h2>Access restricted</h2><p>{message}</p><button className="primary-button" type="button" onClick={onSignIn}>Sign in</button></div></section>
}

function AddressMapPicker({ address, onChange }) {
  useMapEvents({ click: ({ latlng }) => onChange({ ...address, latitude: Number(latlng.lat.toFixed(6)), longitude: Number(latlng.lng.toFixed(6)) }) })
  return address.latitude != null && address.longitude != null ? <Marker position={[address.latitude, address.longitude]}><Popup>Selected delivery location</Popup></Marker> : null
}

function AdminDeliveryPanel({ storeApplications, applications, agents, tasks, earnings, onReviewStore, onReview, onAgentStatus, onCreateTask, onAssignTask, onSettleEarning }) {
  const [orderId, setOrderId] = useState('')
  const [agentByTask, setAgentByTask] = useState({})
  const [settlementReferences, setSettlementReferences] = useState({})
  return <div className="profile-card"><h2>Store applications</h2>{storeApplications.length === 0 ? <p>No store applications.</p> : storeApplications.map((item) => <div className="earn-row" key={item.id}><span><b>{item.name}</b><small>{item.email} · {item.category} · {item.status}</small></span>{item.status === 'pending' && <><button type="button" onClick={() => onReviewStore(item.id, 'approved')}>Approve</button><button type="button" onClick={() => onReviewStore(item.id, 'rejected')}>Reject</button></>}</div>)}<h2>Delivery administration</h2><div className="earn-row"><span><b>Applications</b><small>{applications.filter((item) => item.status === 'pending').length} pending applications</small></span>{applications.filter((item) => item.status === 'pending').map((item) => <span key={item.id}><small>{item.name} · {item.vehicle_type}</small><button type="button" onClick={() => onReview(item.id, 'approved')}>Approve</button><button type="button" onClick={() => onReview(item.id, 'rejected')}>Reject</button></span>)}</div><div className="earn-row"><span><b>Agents</b><small>{agents.length} approved agents</small></span>{agents.map((agent) => <span key={agent.id}><small>{agent.name} · {agent.status}</small><button type="button" onClick={() => onAgentStatus(agent.id, agent.status === 'available' ? 'offline' : 'available')}>{agent.status === 'available' ? 'Set offline' : 'Set available'}</button></span>)}</div><form className="earn-row" onSubmit={(event) => { event.preventDefault(); if (orderId) { onCreateTask(orderId); setOrderId('') } }}><label className="field-label">Ready order ID<input value={orderId} onChange={(event) => setOrderId(event.target.value)} inputMode="numeric" /></label><button type="submit">Create delivery task</button></form><div className="earn-row"><span><b>Tasks</b><small>{tasks.length} delivery tasks</small></span></div>{tasks.map((task) => <div className="earn-row" key={task.id}><span><b>Order {task.order_id} · {task.status}</b><small>{task.agent_name || 'Unassigned'}</small></span>{task.status === 'Assigned' && <><select aria-label={`Assign order ${task.order_id}`} value={agentByTask[task.id] || ''} onChange={(event) => setAgentByTask((items) => ({ ...items, [task.id]: event.target.value }))}><option value="">Select available agent</option>{agents.filter((agent) => agent.status !== 'offline').map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</select><button type="button" disabled={!agentByTask[task.id]} onClick={() => onAssignTask(task.id, agentByTask[task.id])}>Assign</button></>}</div>)}<h3>Delivery earnings</h3>{earnings.map((earning) => <div className="earn-row" key={earning.id}><span><b>{earning.agent_name} · {Number(earning.amount).toLocaleString()} EGP</b><small>{earning.status}</small></span>{earning.status !== 'settled' && <><input aria-label={`Settlement reference for earning ${earning.id}`} value={settlementReferences[earning.id] || ''} onChange={(event) => setSettlementReferences((items) => ({ ...items, [earning.id]: event.target.value }))} placeholder="Settlement reference" /><button type="button" disabled={!settlementReferences[earning.id]?.trim()} onClick={() => onSettleEarning(earning.id, settlementReferences[earning.id])}>Settle</button></>}</div>)}</div>
}

function CartPage({ cart, onUpdateQuantity, onRemove, onCheckout, onQuote, deliveryQuote, clearDeliveryQuote, onSignIn, user, goHome, goPage, userRole, theme, onToggleTheme }) {
  const [address, setAddress] = useState({ recipient_name: user?.name || '', phone: user?.phone || '', address_line: '', city: 'Dairout', latitude: null, longitude: null })
  const [error, setError] = useState('')
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [busyItems, setBusyItems] = useState([])
  const checkoutInProgress = useRef(false)
  const checkoutIdempotencyKey = useRef(globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`)
  const chooseAddress = (next) => { setAddress(next); clearDeliveryQuote() }
  const calculateQuote = async () => {
    setError('')
    setQuoteLoading(true)
    try { await onQuote(address) } catch (quoteError) { setError(quoteError.message) } finally { setQuoteLoading(false) }
  }
  const updateQuantity = async (item, quantity) => {
    if (busyItems.includes(item.id)) return
    setBusyItems((items) => [...items, item.id])
    try { await onUpdateQuantity(item.id, quantity) } catch (updateError) { setError(updateError.message) } finally { setBusyItems((items) => items.filter((id) => id !== item.id)) }
  }
  const removeItem = async (itemId) => {
    if (busyItems.includes(itemId)) return
    setBusyItems((items) => [...items, itemId])
    try { await onRemove(itemId) } catch (removeError) { setError(removeError.message) } finally { setBusyItems((items) => items.filter((id) => id !== itemId)) }
  }
  if (!user) return <><Header page="market" goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} /><AccessDenied onSignIn={onSignIn} /></>
  return (
    <main className="inner-page market-page" dir="rtl">
      <Header page="market" goHome={goHome} goPage={goPage} cartCount={cart.items.length} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <section className="content-wrap">
        <div className="section-intro"><div><span className="eyebrow">YOUR CART</span><h2>Review your order</h2></div></div>
        {error && <p role="alert" className="form-error">{error}</p>}
        {cart.items.length === 0 ? <div className="profile-card"><p>Your cart is empty.</p></div> : <>
          <div className="profile-card">
            {cart.items.map((item) => <div className="earn-row" key={item.id}>
              <span>{item.title} × {item.quantity}</span><b>{Number(item.lineTotal).toLocaleString()} EGP</b>
              <button type="button" onClick={() => updateQuantity(item, item.quantity - 1)} disabled={item.quantity <= 1 || busyItems.includes(item.id)}>−</button>
              <button type="button" onClick={() => updateQuantity(item, item.quantity + 1)} disabled={busyItems.includes(item.id) || item.quantity >= item.stock}>+</button>
              <button type="button" onClick={() => removeItem(item.id)} disabled={busyItems.includes(item.id)}>Remove</button>
            </div>)}
            <div className="earn-row"><strong>Subtotal</strong><strong>{Number(cart.subtotal).toLocaleString()} EGP</strong></div>
          </div>
          <form className="profile-card" onSubmit={async (event) => {
            event.preventDefault()
            if (checkoutInProgress.current) return
            checkoutInProgress.current = true
            setError('')
            setCheckoutLoading(true)
            try { await onCheckout(address, checkoutIdempotencyKey.current); checkoutIdempotencyKey.current = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}` } catch (checkoutError) { setError(checkoutError.message) } finally {
              checkoutInProgress.current = false
              setCheckoutLoading(false)
            }
          }}>
            <h3>Delivery address</h3>
            {['recipient_name', 'phone', 'address_line', 'city'].map((field) => <label className="field-label" key={field}>{field.replace('_', ' ')}<input required value={address[field]} onChange={(event) => chooseAddress({ ...address, [field]: event.target.value })} /></label>)}
            <div className="services-map-shell" style={{ minHeight: 300, margin: '16px 0' }}>
              <MapContainer center={[address.latitude ?? mapCenter[0], address.longitude ?? mapCenter[1]]} zoom={14} scrollWheelZoom style={{ minHeight: 300 }}>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <AddressMapPicker address={address} onChange={chooseAddress} />
              </MapContainer>
            </div>
            <p>{address.latitude != null && address.longitude != null ? `Selected coordinates: ${address.latitude}, ${address.longitude}` : 'Click the map to select the delivery location.'}</p>
            <button className="secondary-button" type="button" onClick={calculateQuote} disabled={quoteLoading || address.latitude == null || address.longitude == null}>{quoteLoading ? 'Calculating…' : 'Calculate delivery fee'}</button>
            {deliveryQuote && <div className="earn-row"><span>Delivery fee</span><b>{Number(deliveryQuote.deliveryFee).toLocaleString()} EGP</b><small>Total: {Number(deliveryQuote.total).toLocaleString()} EGP</small></div>}
            <button className="primary-button" type="submit" disabled={!deliveryQuote || checkoutLoading}>{checkoutLoading ? 'Placing order…' : 'Place cash-on-delivery order'}</button>
          </form>
        </>}
      </section>
    </main>
  )
}

function CustomerAccountExtras({ addresses, favorites, notifications, onSaveAddress, onDeleteAddress, onToggleFavorite, onMarkNotificationRead, onMarkAllNotificationsRead }) {
  const [address, setAddress] = useState({ recipient_name: '', phone: '', address_line: '', city: 'Dairout', label: 'Home', is_default: false, latitude: null, longitude: null })
  const [editingAddressId, setEditingAddressId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submitAddress = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSaveAddress(address, editingAddressId)
      setAddress({ recipient_name: '', phone: '', address_line: '', city: 'Dairout', label: 'Home', is_default: false, latitude: null, longitude: null })
      setEditingAddressId(null)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const editAddress = (item) => {
    setEditingAddressId(item.id)
    setAddress({
      recipient_name: item.recipient_name,
      phone: item.phone,
      address_line: item.address_line,
      city: item.city,
      label: item.label || 'Home',
      is_default: item.is_default === 1,
      latitude: item.latitude,
      longitude: item.longitude,
    })
  }

  const cancelAddressEdit = () => {
    setEditingAddressId(null)
    setAddress({ recipient_name: '', phone: '', address_line: '', city: 'Dairout', label: 'Home', is_default: false, latitude: null, longitude: null })
  }

  return (
    <>
      <div className="profile-card">
        <h2>Saved addresses</h2>
        {addresses.length === 0 ? <p>No saved addresses yet.</p> : addresses.map((item) => (
          <div className="earn-row" key={item.id}>
            <span><b>{item.label || 'Address'}</b>{item.is_default ? ' · Default' : ''}<small>{item.recipient_name} · {item.phone}<br />{item.address_line}, {item.city}{item.latitude != null ? ` · ${item.latitude}, ${item.longitude}` : ''}</small></span>
            <div className="dashboard-actions">
              <button type="button" onClick={() => editAddress(item)}>Edit</button>
              <button type="button" onClick={() => onDeleteAddress(item.id)}>Delete</button>
            </div>
          </div>
        ))}
        <form onSubmit={submitAddress}>
          {error && <p role="alert" className="form-error">{error}</p>}
          <label className="field-label">Label<input value={address.label} onChange={(event) => setAddress({ ...address, label: event.target.value })} /></label>
          <label className="field-label">Recipient<input required value={address.recipient_name} onChange={(event) => setAddress({ ...address, recipient_name: event.target.value })} /></label>
          <label className="field-label">Phone<input required value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} /></label>
          <label className="field-label">Address<input required value={address.address_line} onChange={(event) => setAddress({ ...address, address_line: event.target.value })} /></label>
          <label className="field-label">City<input required value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} /></label>
          <label className="field-label"><input type="checkbox" checked={address.is_default} onChange={(event) => setAddress({ ...address, is_default: event.target.checked })} /> Set as default</label>
          <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : editingAddressId ? 'Update address' : 'Save address'}</button>
          {editingAddressId && <button type="button" className="secondary-button" onClick={cancelAddressEdit}>Cancel edit</button>}
        </form>
      </div>
      <div className="profile-card">
        <h2>Favorites</h2>
        {favorites.length === 0 ? <p>No saved favorites yet.</p> : favorites.map((item) => (
          <div className="earn-row" key={item.id}><span>{item.title}<small>{item.store_name || item.store}</small></span><b>{item.price} EGP</b><button type="button" onClick={() => onToggleFavorite(item.id, false)}>Remove</button></div>
        ))}
      </div>
      <div className="profile-card">
        <div className="card-heading"><h2>Notifications</h2><button type="button" className="secondary-button" onClick={onMarkAllNotificationsRead}>Mark all read</button></div>
        {notifications.length === 0 ? <p>No notifications.</p> : notifications.map((item) => (
          <div className="earn-row" key={item.id}><span><b>{item.title}</b><small>{item.body}</small></span>{!item.read_at && <button type="button" onClick={() => onMarkNotificationRead(item.id)}>Mark read</button>}</div>
        ))}
      </div>
    </>
  )
}

function LegacyDataDashboardPage({ kind, user, orders, products, deliveryAdmin, onReviewDelivery, onAgentStatus, onCreateDeliveryTask, onOrderStatus, onCancelOrder, onDownloadInvoice, onSignIn, goHome, theme, onToggleTheme, addresses = [], favorites = [], notifications = [], onSaveAddress, onDeleteAddress, onToggleFavorite, onMarkNotificationRead, onMarkAllNotificationsRead }) {
  if (!user) return <><Header page={`${kind}-dashboard`} goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} /><AccessDenied onSignIn={onSignIn} /></>
  const allowed = kind === 'admin' ? ['Admin', 'Super Admin'].includes(user.role) : kind === 'seller' ? ['Seller', 'Admin', 'Super Admin'].includes(user.role) : true
  if (!allowed) return <><Header page={`${kind}-dashboard`} goHome={goHome} goPage={goPage} cartCount={0} userRole={user.role} theme={theme} onToggleTheme={onToggleTheme} /><AccessDenied message="Your account does not have permission to view this dashboard." onSignIn={onSignIn} /></>
  return <main className="inner-page account-page" dir="rtl"><Header page={`${kind}-dashboard`} goHome={goHome} goPage={() => {}} cartCount={0} setNotice={() => {}} userRole={user.role} theme={theme} onToggleTheme={onToggleTheme} /><section className="account-content"><div className="account-hero"><div><span className="eyebrow">{kind.toUpperCase()} DASHBOARD</span><h1>{user.name}<br /><em>Real account data.</em></h1></div></div><div className="merchant-stats"><div><small>Orders</small><strong>{orders.length}</strong></div><div><small>Products</small><strong>{products.length}</strong></div><div><small>Revenue</small><strong>{orders.reduce((sum, item) => sum + Number(item.total || 0), 0).toLocaleString()} EGP</strong></div></div><div className="profile-card"><h2>{kind === 'customer' ? 'My orders' : kind === 'seller' ? 'Store orders' : 'All orders'}</h2>{orders.length === 0 ? <p>No real orders have been recorded yet.</p> : orders.map((order) => <div className="earn-row" key={order.id}><span>{order.order_number} · {order.status}<small>{order.history?.map((entry) => `${entry.status} ${entry.created_at}`).join(' → ')}</small>{kind === 'customer' && order.delivery?.location && <><small>{order.delivery.location.isStale ? 'Last known courier location (not live)' : 'Courier location shared with permission'}</small><div className="services-map-shell" style={{ minHeight: 220, marginTop: 8 }}><MapContainer center={[order.delivery.location.latitude, order.delivery.location.longitude]} zoom={15} scrollWheelZoom={false} style={{ minHeight: 220 }}><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><Marker position={[order.delivery.location.latitude, order.delivery.location.longitude]}><Popup>{order.delivery.location.isStale ? 'Last known location' : 'Courier location'}</Popup></Marker></MapContainer></div></>}</span><b>{Number(order.total).toLocaleString()} EGP</b>{kind === 'customer' && <><button type="button" onClick={() => onDownloadInvoice(order.id)}>Invoice</button>{['Pending', 'Confirmed'].includes(order.status) && <button type="button" onClick={() => onCancelOrder(order.id)}>Cancel</button>}</>}{kind !== 'customer' && <select value={order.status} onChange={(event) => onOrderStatus(order.id, event.target.value)}><option value={order.status}>{order.status}</option><option>Confirmed</option><option>Processing</option><option>Ready</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>}</div>)  }</div>{kind === 'customer' && <CustomerAccountExtras addresses={addresses} favorites={favorites} notifications={notifications} onSaveAddress={onSaveAddress} onDeleteAddress={onDeleteAddress} onToggleFavorite={onToggleFavorite} onMarkNotificationRead={onMarkNotificationRead} onMarkAllNotificationsRead={onMarkAllNotificationsRead} />}{kind !== 'customer' && <div className="profile-card"><h2>Products from API</h2>{products.length === 0 ? <p>No products have been published.</p> : products.map((product) => <div className="earn-row" key={product.id}><span>{product.title}</span><b>{product.stock} in stock · {product.price} EGP</b></div>)}</div>}{kind === 'admin' && <AdminDeliveryPanel applications={deliveryAdmin.applications} agents={deliveryAdmin.agents} tasks={deliveryAdmin.tasks} earnings={deliveryAdmin.earnings} onReview={onReviewDelivery} onAgentStatus={onAgentStatus} onCreateTask={onCreateDeliveryTask} />}</section></main>
}

function DashboardUnavailable({ title }) {
  return <div className="dashboard-empty-card"><span className="eyebrow">NOT AVAILABLE</span><h3>{title}</h3><p>This section has no completed backend service yet. No demo or mock data is displayed.</p></div>
}

function SellerCatalogSection({ products, onUpdateProduct, onArchiveProduct }) {
  const [drafts, setDrafts] = useState({})
  const updateDraft = (product, field, value) => setDrafts((items) => ({ ...items, [product.id]: { ...items[product.id], [field]: value } }))
  const save = async (product) => {
    const draft = drafts[product.id] || {}
    await onUpdateProduct(product.id, {
      title: draft.title ?? product.title,
      category: draft.category ?? product.category,
      price: draft.price === undefined ? product.price : Number(draft.price),
      old: draft.old === undefined ? product.old : Number(draft.old),
      stock: draft.stock === undefined ? product.stock : Number(draft.stock),
    })
  }
  if (products.length === 0) return <div className="dashboard-empty-card"><h3>Products & services</h3><p>No products have been published by this account.</p></div>
  return <div className="dashboard-section-stack">{products.map((product) => {
    const draft = drafts[product.id] || {}
    return <article className="dashboard-record-card" key={product.id}>
      <div className="dashboard-record-main"><strong>{product.title}</strong><small>{product.store_name || product.store} · {product.category}</small></div>
      <div className="dashboard-catalog-fields">
        <label>Title<input value={draft.title ?? product.title} onChange={(event) => updateDraft(product, 'title', event.target.value)} /></label>
        <label>Price<input type="number" value={draft.price ?? product.price} onChange={(event) => updateDraft(product, 'price', event.target.value)} /></label>
        <label>Stock<input type="number" min="0" value={draft.stock ?? product.stock} onChange={(event) => updateDraft(product, 'stock', event.target.value)} /></label>
      </div>
      <div className="dashboard-actions"><button type="button" onClick={() => save(product)}>Save</button><button type="button" className="danger-button" onClick={() => onArchiveProduct(product.id)}>Archive</button></div>
    </article>
  })}</div>
}

function MerchantOrdersSection({ orders, onUpdateStatus, onCreateDeliveryTask, onDownloadInvoice }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [date, setDate] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const visible = orders.filter((order) => {
    const matchesQuery = !query.trim() || String(order.order_number).toLowerCase().includes(query.toLowerCase())
    const matchesStatus = status === 'All' || order.status === status
    const matchesDate = !date || String(order.created_at || '').startsWith(date)
    return matchesQuery && matchesStatus && matchesDate
  })
  const selected = visible.find((order) => order.id === selectedId) || visible[0]
  return <div className="dashboard-panel"><div className="dashboard-panel-heading"><h3>Merchant orders</h3></div><div className="dashboard-filter-grid"><label className="field-label">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Order number" /></label><label className="field-label">Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All</option>{['Pending','Confirmed','Preparing','Ready for Pickup','Out for Delivery','Delivered','Rejected','Cancelled'].map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></div>{visible.length === 0 ? <p className="dashboard-empty-text">No orders match these filters.</p> : <div className="dashboard-editorial-grid"><div className="dashboard-panel"><h3>Results</h3>{visible.map((order) => <button type="button" className="dashboard-record-card" key={order.id} onClick={() => setSelectedId(order.id)}><div><strong>{order.order_number}</strong><small>{order.status} · {order.created_at}</small></div><b>{Number(order.total).toLocaleString()} EGP</b></button>)}</div><div className="dashboard-panel">{selected ? <><h3>{selected.order_number}</h3><p>Status: {selected.status}</p><p>Payment: {selected.payment_method || 'Cash on delivery'}</p><p>Delivery fee: {Number(selected.delivery_fee || 0).toLocaleString()} EGP</p><p>Total: {Number(selected.total || 0).toLocaleString()} EGP</p><h4>Items</h4>{selected.items?.map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title_snapshot}</strong><small>Quantity: {item.quantity}</small></div><b>{Number(item.line_total).toLocaleString()} EGP</b></div>)}<div className="dashboard-actions">{selected.status === 'Pending' && <><button type="button" onClick={() => onUpdateStatus(selected.id, 'Confirmed')}>Accept</button><button type="button" className="danger-button" onClick={() => onUpdateStatus(selected.id, 'Rejected')}>Reject</button></>}{selected.status === 'Confirmed' && <button type="button" onClick={() => onUpdateStatus(selected.id, 'Preparing')}>Start preparation</button>}{selected.status === 'Preparing' && <button type="button" onClick={() => onUpdateStatus(selected.id, 'Ready for Pickup')}>Ready for pickup</button>}{selected.status === 'Ready for Pickup' && <button type="button" onClick={() => onCreateDeliveryTask(selected.id)}>Create delivery task</button>}<button type="button" onClick={() => onDownloadInvoice(selected.id)}>Print invoice</button></div></> : null}</div></div>}</div>
}

function AdminUsersSection({ users, onStatus, onRole }) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All')
  const visible = users.filter((user) => (!query.trim() || `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase())) && (role === 'All' || user.role === role))
  return <div className="dashboard-panel"><h3>User management</h3><div className="dashboard-filter-grid"><label className="field-label">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or email" /></label><label className="field-label">Role<select value={role} onChange={(event) => setRole(event.target.value)}><option>All</option>{['Customer','Seller','Delivery','Support','Admin','Super Admin'].map((item) => <option key={item}>{item}</option>)}</select></label></div>{visible.length === 0 ? <p className="dashboard-empty-text">No users match these filters.</p> : visible.map((user) => <div className="dashboard-record-card" key={user.id}><div><strong>{user.name}</strong><small>{user.email} · {user.phone || 'No phone'}</small></div><span>{user.status}</span><select aria-label={`Role for ${user.name}`} value={user.role} onChange={(event) => onRole(user.id, event.target.value)}>{['Customer','Seller','Delivery','Support','Admin','Super Admin'].map((item) => <option key={item}>{item}</option>)}</select><select aria-label={`Status for ${user.name}`} value={user.status} onChange={(event) => onStatus(user.id, event.target.value)}><option value="active">active</option><option value="disabled">disabled</option><option value="blocked">blocked</option></select></div>)}</div>
}

function DataDashboardPage({ kind, user, orders, products, deliveryAdmin, merchantStats = {}, adminUsers = [], reviewReports = [], adminStats = null, adminRewards = {}, rewardTiers = [], adminCategories = [], adminEvents = [], adminAudit = [], onUpdateStore, onAdminUserStatus, onAdminUserRole, onStoreStatus, onCreateCategory, onCreateTier, onEventStatus, onReviewDelivery, onReviewStore, onAgentStatus, onCreateDeliveryTask, onAssignDeliveryTask, onSettleDeliveryEarning, onOrderStatus, onCancelOrder, onDownloadInvoice, onSignIn, goHome, goPage, userRole, theme, onToggleTheme, addresses = [], favorites = [], notifications = [], sellerStores = [], onSaveAddress, onDeleteAddress, onToggleFavorite, onMarkNotificationRead, onMarkAllNotificationsRead, onUpdateProduct, onArchiveProduct, rewardData = {}, supportTickets = [], onRedeemCoupon, onCreateSupportTicket, onClaimSupportTicket, onSupportMessage, onSupportStatus, events = [], reviewList = [], notificationPreferences = null, walletData = { wallet: null, qcoin: null, transactions: [] }, onRegisterEvent, onSubmitReview, onReportReview, onUpdateNotificationPreferences, notice }) {
  const [activeSection, setActiveSection] = useState(kind === 'seller' ? 'dashboard' : 'overview')
  const [mobileMenu, setMobileMenu] = useState(false)
  if (!user) return <><Header page={`${kind}-dashboard`} goHome={goHome} goPage={goPage} cartCount={0} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} /><AccessDenied onSignIn={onSignIn} /></>
  const allowed = kind === 'admin' ? ['Admin', 'Super Admin'].includes(user.role) : kind === 'seller' ? ['Seller', 'Admin', 'Super Admin'].includes(user.role) : kind === 'support' ? user.role === 'Support' : true
  if (!allowed) return <><Header page={`${kind}-dashboard`} goHome={goHome} goPage={goPage} cartCount={0} userRole={user.role} theme={theme} onToggleTheme={onToggleTheme} /><AccessDenied message="Your account does not have permission to view this dashboard." onSignIn={onSignIn} /></>

  const customerNav = [
    ['Account', [['overview','Overview'],['profile','My Profile'],['activity','My Activity'],['wallet','Wallet & Coins']]],
    ['My City', [['saved','Saved'],['plans','My Plans'],['upcoming','Upcoming'],['events','Events']]],
    ['Engagement', [['rewards','Rewards'],['reviews','Reviews'],['offers','Offers']]],
    ['Settings', [['notifications','Notifications'],['preferences','Preferences'],['privacy','Privacy & Security']]],
    ['Support', [['help','Help & Support']]],
  ]
  const sellerNav = [
    ['Overview', [['dashboard','Dashboard Overview'],['orders','Orders'],['catalog','Products & Inventory'],['profile','Store Profile']]],
    ['Operations', [['notifications','Notifications'],['reviews','Reviews']]],
  ]
  const adminNav = [
    ['Administration', [['overview','Overview'],['orders','Orders'],['delivery','Delivery'],['customers','Users'],['stores','Stores'],['rewards','Rewards'],['support','Support'],['directory','Directory'],['events','Events'],['reviews','Reviews'],['audit','Audit Log']]],
  ]
  const supportNav = [['Support', [['inbox','Ticket inbox'],['notifications','Notifications']]]]
  const nav = kind === 'seller' ? sellerNav : kind === 'admin' ? adminNav : kind === 'support' ? supportNav : customerNav
  const labels = Object.fromEntries(nav.flatMap(([, items]) => items))
  const unread = notifications.filter((item) => !item.read_at).length
  const revenue = orders.reduce((sum, item) => sum + Number(item.total || 0), 0)
  const upcomingOrders = orders.filter((order) => ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Shipped'].includes(order.status))
  const pendingOrders = orders.filter((order) => ['Pending', 'Confirmed', 'Preparing'].includes(order.status))

  const selectSection = (section) => {
    setActiveSection(section)
    setMobileMenu(false)
  }

  const renderCustomerSection = () => {
    if (activeSection === 'overview') return <>
      <div className="dashboard-editorial-hero customer">
        <div><span className="eyebrow">YOUR ACCOUNT · DAIROUT</span><h2>Good to see you, <em>{user.name}</em>.</h2><p>Your orders, saved products, and account updates in one place.</p></div>
        <div className="dashboard-hero-orbit"><span>UNREAD</span><strong>{unread.toString().padStart(2, '0')}</strong><small>notifications</small></div>
      </div>
      <div className="dashboard-stat-grid">
        <button type="button" onClick={() => selectSection('activity')}><small>Orders</small><strong>{orders.length}</strong><span>View activity ↗</span></button>
        <button type="button" onClick={() => selectSection('saved')}><small>Saved</small><strong>{favorites.length}</strong><span>Open your list ↗</span></button>
        <button type="button" onClick={() => goPage('account')}><small>Addresses</small><strong>{addresses.length}</strong><span>Manage account ↗</span></button>
        <button type="button" onClick={() => selectSection('notifications')}><small>Notifications</small><strong>{unread}</strong><span>See updates ↗</span></button>
      </div>
      <div className="dashboard-section-heading"><div><span>01 / QUICK ACCESS</span><h3>Where would you like to go?</h3></div></div>
      <div className="dashboard-quick-actions">
        <button type="button" onClick={() => selectSection('activity')}><span>↗</span><strong>My activity</strong><small>Orders and updates</small></button>
        <button type="button" onClick={() => selectSection('saved')}><span>♡</span><strong>Saved items</strong><small>Your favorite products</small></button>
        <button type="button" onClick={() => goPage('market')}><span>▧</span><strong>Explore Market</strong><small>Browse local products</small></button>
        <button type="button" onClick={() => goPage('account')}><span>◉</span><strong>Profile settings</strong><small>Update your details</small></button>
      </div>
      <div className="dashboard-editorial-grid">
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>02 / YOUR ORDERS</span><h3>Coming up</h3></div><button type="button" onClick={() => selectSection('upcoming')}>View all ↗</button></div>
          {upcomingOrders.length === 0 ? <p className="dashboard-empty-text">No upcoming orders. Your new orders will appear here.</p> : upcomingOrders.slice(0, 4).map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.status}</small></div><b>{Number(order.total).toLocaleString()} EGP</b></div>)}
        </div>
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>03 / SAVED BY YOU</span><h3>Favorite products</h3></div><button type="button" onClick={() => selectSection('saved')}>Open saved ↗</button></div>
          {favorites.length === 0 ? <p className="dashboard-empty-text">Products you save from Market will appear here.</p> : favorites.slice(0, 4).map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title}</strong><small>{item.store_name || item.store}</small></div><b>{Number(item.price).toLocaleString()} EGP</b></div>)}
        </div>
      </div>
      <div className="dashboard-panel dashboard-notification-panel">
        <div className="dashboard-section-heading compact"><div><span>04 / ACCOUNT UPDATES</span><h3>Recent notifications</h3></div><button type="button" onClick={() => selectSection('notifications')}>View notifications ↗</button></div>
        {notifications.length === 0 ? <p className="dashboard-empty-text">No notifications yet.</p> : notifications.slice(0, 3).map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title}</strong><small>{item.body}</small></div>{!item.read_at && <span className="dashboard-unread">Unread</span>}</div>)}
      </div>
    </>
    if (activeSection === 'profile') return <div className="dashboard-panel"><h3>My Profile</h3><div className="dashboard-profile-summary"><div><small>Name</small><strong>{user.name}</strong></div><div><small>Email</small><strong>{user.email}</strong></div><div><small>Phone</small><strong>{addresses[0]?.phone || 'Not provided'}</strong></div></div><button type="button" className="dashboard-primary-button" onClick={() => goPage('account')}>Open profile setup</button></div>
    if (activeSection === 'wallet') return <div className="dashboard-panel"><h3>Quorb Wallet</h3><div className="dashboard-stat-grid"><div><small>Reward balance</small><strong>{walletData.wallet?.reward_balance ?? 0}</strong></div><div><small>Cash balance</small><strong>{walletData.wallet?.cash_balance ?? 0}</strong></div><div><small>Available Q Coins</small><strong>{walletData.qcoin?.available ?? 0}</strong></div></div><h3>Wallet transactions</h3>{walletData.transactions.length === 0 ? <p className="dashboard-empty-text">No wallet transactions yet.</p> : walletData.transactions.map((entry) => <div className="dashboard-record-card" key={entry.id}><div><strong>{entry.type}</strong><small>{entry.reference} · {entry.created_at}</small></div><b>{entry.amount > 0 ? '+' : ''}{entry.amount}</b></div>)}</div>
    if (activeSection === 'activity') return <div className="dashboard-panel"><h3>My Activity</h3>{orders.length === 0 ? <p className="dashboard-empty-text">No order activity has been recorded.</p> : orders.map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.history?.map((entry) => `${entry.status} · ${entry.created_at}`).join(' → ')}</small></div><b>{order.status}</b></div>)}</div>
    if (activeSection === 'saved') return <div className="dashboard-panel"><h3>Saved</h3>{favorites.length === 0 ? <p className="dashboard-empty-text">No saved favorites yet.</p> : favorites.map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title}</strong><small>{item.store_name || item.store}</small></div><b>{Number(item.price).toLocaleString()} EGP</b><button type="button" onClick={() => onToggleFavorite(item.id, false)}>Remove</button></div>)}</div>
    if (activeSection === 'upcoming') return <div className="dashboard-panel"><h3>Upcoming</h3>{orders.filter((order) => ['Pending','Confirmed','Preparing','Ready','Out for Delivery','Shipped'].includes(order.status)).length === 0 ? <p className="dashboard-empty-text">No upcoming orders.</p> : orders.filter((order) => ['Pending','Confirmed','Preparing','Ready','Out for Delivery','Shipped'].includes(order.status)).map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.status}</small></div>{order.delivery?.location && <small>Shared courier location available</small>}</div>)}</div>
    if (activeSection === 'notifications') return <div className="dashboard-panel"><div className="dashboard-panel-heading"><h3>Notifications</h3><button type="button" onClick={onMarkAllNotificationsRead}>Mark all read</button></div>{notifications.length === 0 ? <p className="dashboard-empty-text">No notifications.</p> : notifications.map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title}</strong><small>{item.body}</small></div>{!item.read_at ? <button type="button" onClick={() => onMarkNotificationRead(item.id)}>Mark read</button> : <span>Read</span>}</div>)}</div>
    if (activeSection === 'rewards') return <div className="dashboard-panel"><h3>Q Coin Rewards</h3><div className="dashboard-stat-grid"><div><small>Available</small><strong>{rewardData.qcoin?.available ?? 0}</strong></div><div><small>Earned</small><strong>{rewardData.qcoin?.earned ?? 0}</strong></div><div><small>Used</small><strong>{rewardData.qcoin?.used ?? 0}</strong></div></div><h3>How to earn</h3><p>Complete a purchase and receive delivery: {rewardData.rule?.qcoin_per_egp ? `${rewardData.rule.qcoin_per_egp} coins per EGP` : 'The active campaign determines your amount'}.</p><h3>Coin ledger</h3>{rewardData.ledger.length === 0 ? <p className="dashboard-empty-text">No coin transactions yet.</p> : rewardData.ledger.map((entry) => <div className="dashboard-record-card" key={entry.id}><div><strong>{entry.type}</strong><small>{entry.reference} · {entry.created_at}</small></div><b>{entry.amount > 0 ? '+' : ''}{entry.amount}</b></div>)}<h3>Coupon shop</h3>{rewardData.coupons.length === 0 ? <p className="dashboard-empty-text">No coupons are currently available.</p> : rewardData.coupons.map((coupon) => <div className="dashboard-record-card" key={coupon.id}><div><strong>{coupon.title}</strong><small>{coupon.code} · {coupon.coin_cost} Q Coins</small></div><button type="button" onClick={() => onRedeemCoupon(coupon.id)}>Redeem</button></div>)}<h3>My coupons</h3>{rewardData.redemptions.length === 0 ? <p className="dashboard-empty-text">No redeemed coupons yet.</p> : rewardData.redemptions.map((coupon) => <div className="dashboard-record-card" key={coupon.id}><div><strong>{coupon.title}</strong><small>{coupon.code} · Status: {coupon.status}</small></div><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(coupon.code); } catch {} }}>Copy code</button></div>)}</div>
    if (activeSection === 'help') return <div className="dashboard-panel"><h3>Help & Support</h3><form onSubmit={onCreateSupportTicket}><label className="field-label">Subject<input required name="subject" /></label><label className="field-label">Message<textarea required name="message" /></label><button type="submit" className="dashboard-primary-button">Open ticket</button></form><h3>My tickets</h3>{supportTickets.length === 0 ? <p className="dashboard-empty-text">No support tickets yet.</p> : supportTickets.map((ticket) => <div className="dashboard-record-card" key={ticket.id}><div><strong>{ticket.ticket_number || `Ticket ${ticket.id}`}</strong><small>{ticket.subject} · {ticket.status}</small></div></div>)}</div>
    if (activeSection === 'offers') return <div className="dashboard-panel"><h3>Available offers</h3>{rewardData.coupons.length === 0 ? <p className="dashboard-empty-text">No active offers right now.</p> : rewardData.coupons.map((coupon) => <div className="dashboard-record-card" key={coupon.id}><div><strong>{coupon.title}</strong><small>Minimum order: {coupon.minimum_order} EGP · Cost: {coupon.coin_cost} Q Coins</small></div></div>)}</div>
    if (activeSection === 'events') return <div className="dashboard-panel"><h3>Local events</h3>{events.length === 0 ? <p className="dashboard-empty-text">No published upcoming events.</p> : events.map((event) => <div className="dashboard-record-card" key={event.id}><div><strong>{event.title}</strong><small>{event.event_type} · {event.start_at} · {event.location}</small></div><button type="button" onClick={() => onRegisterEvent(event.id)}>Register</button></div>)}</div>
    if (activeSection === 'reviews') return <div className="dashboard-panel"><h3>Verified purchase reviews</h3><form onSubmit={onSubmitReview}><label className="field-label">Delivered order<select name="orderId" required><option value="">Select an order</option>{orders.filter((order) => order.status === 'Delivered').map((order) => <option key={order.id} value={order.id}>{order.order_number}</option>)}</select></label><label className="field-label">Rating<select name="rating" required><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Bad</option></select></label><label className="field-label">Comment<textarea name="comment" required /></label><label className="field-label">Image URL (optional)<input name="imageUrl" type="url" /></label><button type="submit" className="dashboard-primary-button">Submit review</button></form>{reviewList.length === 0 ? <p className="dashboard-empty-text">No visible reviews.</p> : reviewList.slice(0, 20).map((review) => <div className="dashboard-record-card" key={review.id}><div><strong>{review.user_name || 'Verified customer'} · ★ {review.rating}</strong><small>{review.comment}</small></div>{review.verifiedPurchase && <span>Verified purchase</span>}<button type="button" onClick={() => onReportReview(review.id)}>Report</button></div>)}</div>
    if (activeSection === 'preferences') return <div className="dashboard-panel"><h3>Notification preferences</h3>{notificationPreferences ? ['orders','rewards','directory','events','support'].map((key) => <label className="field-label" key={key}><input type="checkbox" checked={notificationPreferences[key] === 1} onChange={(event) => onUpdateNotificationPreferences(key, event.target.checked)} /> {key}</label>) : <p className="dashboard-empty-text">Preferences are loading or unavailable.</p>}</div>
    if (['plans','privacy'].includes(activeSection)) return <DashboardUnavailable title={labels[activeSection]} />
    return <div className="dashboard-panel"><h3>{labels[activeSection]}</h3>{orders.length === 0 ? <p className="dashboard-empty-text">No real orders have been recorded yet.</p> : orders.map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.history?.map((entry) => `${entry.status} · ${entry.created_at}`).join(' → ')}</small></div><b>{Number(order.total).toLocaleString()} EGP</b><button type="button" onClick={() => onDownloadInvoice(order.id)}>Invoice</button>{['Pending','Confirmed'].includes(order.status) && <button type="button" onClick={() => onCancelOrder(order.id)}>Cancel</button>}</div>)}</div>
  }

  const renderSellerSection = () => {
    if (activeSection === 'dashboard') return <>
      <div className="dashboard-editorial-hero seller">
        <div><span className="eyebrow">SELLER STUDIO · LIVE OVERVIEW</span><h2>{sellerStores[0]?.name || user.name}</h2><p>{sellerStores[0] ? `${sellerStores[0].category || 'Local business'} · ${sellerStores[0].address || 'Dairout'}` : 'Your real store and order information appears here.'}</p></div>
        <div className="dashboard-hero-orbit"><span>STORE</span><strong>{sellerStores[0]?.status ? sellerStores[0].status.slice(0, 2).toUpperCase() : '—'}</strong><small>{sellerStores[0]?.status || 'not connected'}</small></div>
      </div>
      <div className="dashboard-stat-grid">
        <button type="button" onClick={() => selectSection('orders')}><small>Total orders</small><strong>{merchantStats.totalOrders}</strong><span>Manage orders ↗</span></button>
        <button type="button" onClick={() => selectSection('catalog')}><small>Products</small><strong>{products.length}</strong><span>Open catalog ↗</span></button>
        <div><small>Delivered sales</small><strong>{Number(merchantStats.sales || 0).toLocaleString()} EGP</strong><span>Confirmed revenue</span></div>
        <button type="button" onClick={() => selectSection('reviews')}><small>Store rating</small><strong>{Number(merchantStats.averageRating || 0).toFixed(1)} ★</strong><span>{merchantStats.reviewCount || 0} verified reviews</span></button>
      </div>
      <div className="dashboard-stat-grid">
        <div><small>New orders</small><strong>{merchantStats.pending || 0}</strong><span>Awaiting confirmation</span></div>
        <div><small>Preparing</small><strong>{merchantStats.preparing || 0}</strong><span>Active fulfillment</span></div>
        <div><small>Completed</small><strong>{merchantStats.delivered || 0}</strong><span>Delivered orders</span></div>
        <div><small>Low stock</small><strong>{merchantStats.lowStock || 0}</strong><span>5 units or fewer</span></div>
      </div>
      <div className="dashboard-section-heading"><div><span>01 / BUSINESS TOOLS</span><h3>Keep your store moving.</h3></div></div>
      <div className="dashboard-quick-actions">
        <button type="button" onClick={() => selectSection('catalog')}><span>▧</span><strong>Manage products</strong><small>Edit live catalog</small></button>
        <button type="button" onClick={() => selectSection('orders')}><span>↗</span><strong>Review orders</strong><small>{pendingOrders.length} pending or active</small></button>
        <button type="button" onClick={() => goPage('merchant')}><span>▶</span><strong>Merchant Studio</strong><small>Products and Reels</small></button>
        <button type="button" onClick={() => selectSection('profile')}><span>◉</span><strong>Business profile</strong><small>Store details and status</small></button>
      </div>
      <div className="dashboard-editorial-grid seller">
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>02 / RECENT ACTIVITY</span><h3>Store orders</h3></div><button type="button" onClick={() => selectSection('orders')}>All orders ↗</button></div>
          {orders.length === 0 ? <p className="dashboard-empty-text">No real store orders have been recorded yet.</p> : orders.slice(0, 5).map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.status}</small></div><b>{Number(order.total).toLocaleString()} EGP</b><select aria-label={`Update status for ${order.order_number}`} value={order.status} onChange={(event) => onOrderStatus(order.id, event.target.value)}><option value={order.status}>{order.status}</option>{order.status === 'Pending' && <><option value="Confirmed">Confirmed</option><option value="Rejected">Rejected</option></>}{order.status === 'Confirmed' && <><option value="Preparing">Preparing</option><option value="Rejected">Rejected</option></>}{order.status === 'Preparing' && <option value="Ready for Pickup">Ready for Pickup</option>}</select>{order.status === 'Ready for Pickup' && <button type="button" onClick={() => onCreateDeliveryTask(order.id)}>Create delivery task</button>}</div>)}
        </div>
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>03 / INVENTORY</span><h3>Catalog snapshot</h3></div><button type="button" onClick={() => selectSection('catalog')}>Open catalog ↗</button></div>
          {products.length === 0 ? <p className="dashboard-empty-text">No published products are connected to this store.</p> : products.slice(0, 5).map((product) => <div className="dashboard-record-card" key={product.id}><div><strong>{product.title}</strong><small>{product.category} · Inventory: {product.stock ?? 'not reported'}</small></div><button type="button" onClick={() => selectSection('catalog')}>Review</button></div>)}
          {pendingOrders.length > 0 && <p className="dashboard-queue-note">{pendingOrders.length} order{pendingOrders.length === 1 ? '' : 's'} need{pendingOrders.length === 1 ? 's' : ''} a status review.</p>}
        </div>
      </div>
    </>
    if (activeSection === 'profile') return <div className="dashboard-panel"><h3>Business Profile</h3>{sellerStores.length === 0 ? <p className="dashboard-empty-text">No approved store is connected to this account.</p> : sellerStores.map((store) => <form key={store.id} onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); onUpdateStore(store.id, { name: form.get('name'), description: form.get('description'), address: form.get('address'), category: form.get('category'), phone: form.get('phone'), logo_image: form.get('logo'), cover_image: form.get('cover'), latitude: form.get('latitude'), longitude: form.get('longitude') }) }}><div className="dashboard-profile-summary"><div><small>Status</small><strong>{store.status}</strong></div></div><label className="field-label">Store name<input name="name" required defaultValue={store.name} /></label><label className="field-label">Description<textarea name="description" defaultValue={store.description || ''} /></label><label className="field-label">Address<input name="address" required defaultValue={store.address} /></label><label className="field-label">Category<input name="category" required defaultValue={store.category} /></label><label className="field-label">Phone<input name="phone" defaultValue={store.phone || ''} /></label><label className="field-label">Logo URL<input name="logo" type="url" defaultValue={store.logo_image || ''} /></label><label className="field-label">Cover URL<input name="cover" type="url" defaultValue={store.cover_image || ''} /></label><label className="field-label">Latitude<input name="latitude" type="number" step="0.000001" defaultValue={store.latitude ?? ''} /></label><label className="field-label">Longitude<input name="longitude" type="number" step="0.000001" defaultValue={store.longitude ?? ''} /></label><button type="submit" className="dashboard-primary-button">Save store profile</button></form>)}</div>
    if (activeSection === 'catalog') return <SellerCatalogSection products={products} onUpdateProduct={onUpdateProduct} onArchiveProduct={onArchiveProduct} />
    if (activeSection === 'reviews') return <div className="dashboard-panel"><h3>Store reviews</h3>{(merchantStats.recentReviews || []).length === 0 ? <p className="dashboard-empty-text">No reviews for this store yet.</p> : merchantStats.recentReviews.map((review) => <div className="dashboard-record-card" key={review.id}><div><strong>{review.user_name || 'Verified customer'} · ★ {review.rating}</strong><small>{review.comment}</small></div>{review.order_id && <span>Verified purchase</span>}</div>)}</div>
    if (activeSection === 'orders') return <MerchantOrdersSection orders={orders} onUpdateStatus={onOrderStatus} onCreateDeliveryTask={onCreateDeliveryTask} onDownloadInvoice={onDownloadInvoice} />
    if (activeSection === 'notifications') return <div className="dashboard-panel"><div className="dashboard-panel-heading"><h3>Notifications</h3><button type="button" onClick={onMarkAllNotificationsRead}>Mark all read</button></div>{notifications.length === 0 ? <p className="dashboard-empty-text">No notifications.</p> : notifications.map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.title}</strong><small>{item.body}</small></div>{!item.read_at ? <button type="button" onClick={() => onMarkNotificationRead(item.id)}>Mark read</button> : <span>Read</span>}</div>)}</div>
    return <DashboardUnavailable title={labels[activeSection]} />
  }

  const renderAdminSection = () => {
    if (activeSection === 'overview') return <>
      <div className="dashboard-editorial-hero admin">
        <div><span className="eyebrow">QUORB · CONTROL CENTER</span><h2>What needs your attention?</h2><p>Live order, store, and delivery operations from the current backend.</p></div>
        <div className="dashboard-hero-orbit"><span>ORDERS</span><strong>{orders.length.toString().padStart(2, '0')}</strong><small>in the system</small></div>
      </div>
      <div className="dashboard-stat-grid">
        <button type="button" onClick={() => selectSection('customers')}><small>Active customers</small><strong>{adminStats?.activeCustomers ?? 0}</strong><span>Customer accounts</span></button>
        <button type="button" onClick={() => selectSection('stores')}><small>Stores</small><strong>{adminStats?.stores ?? 0}</strong><span>Registered stores</span></button>
        <button type="button" onClick={() => selectSection('orders')}><small>Orders</small><strong>{adminStats?.totalOrders ?? 0}</strong><span>{adminStats?.cancelledOrders ?? 0} cancelled/rejected</span></button>
        <button type="button" onClick={() => selectSection('rewards')}><small>Delivered sales</small><strong>{Number(adminStats?.sales || 0).toLocaleString()} EGP</strong><span>Confirmed revenue</span></button>
      </div>
      <div className="dashboard-stat-grid">
        <div><small>Completed orders</small><strong>{adminStats?.deliveredOrders ?? 0}</strong><span>Delivered</span></div>
        <div><small>Open support</small><strong>{adminStats?.openTickets ?? 0}</strong><span>Support queue</span></div>
        <div><small>Q Coins earned</small><strong>{adminStats?.qcoinsEarned ?? 0}</strong><span>Reward accounting</span></div>
        <div><small>Coupons redeemed</small><strong>{adminStats?.couponsRedeemed ?? 0}</strong><span>Redemption count</span></div>
      </div>
      <div className="dashboard-section-heading"><div><span>01 / PLATFORM OPERATIONS</span><h3>Live queues</h3></div><button type="button" onClick={() => selectSection('delivery')}>Delivery administration ↗</button></div>
      <div className="dashboard-editorial-grid admin">
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>02 / STORE REVIEW</span><h3>Applications requiring review</h3></div></div>
          {deliveryAdmin.storeApplications.filter((item) => String(item.status).toLowerCase() === 'pending').length === 0 ? <p className="dashboard-empty-text">No pending store applications.</p> : deliveryAdmin.storeApplications.filter((item) => String(item.status).toLowerCase() === 'pending').slice(0, 5).map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.name}</strong><small>{item.category} · {item.address}</small></div><button type="button" onClick={() => selectSection('delivery')}>Review</button></div>)}
          {deliveryAdmin.applications.filter((item) => String(item.status).toLowerCase() === 'pending').length > 0 && <p className="dashboard-queue-note">{deliveryAdmin.applications.filter((item) => String(item.status).toLowerCase() === 'pending').length} delivery application(s) also await review.</p>}
        </div>
        <div className="dashboard-panel">
          <div className="dashboard-section-heading compact"><div><span>03 / RECENT ORDERS</span><h3>Order activity</h3></div><button type="button" onClick={() => selectSection('orders')}>All orders ↗</button></div>
          {orders.length === 0 ? <p className="dashboard-empty-text">No real orders have been recorded yet.</p> : orders.slice(0, 5).map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.status}</small></div><b>{Number(order.total).toLocaleString()} EGP</b></div>)}
        </div>
      </div>
    </>
    if (activeSection === 'customers') return <AdminUsersSection users={adminUsers} onStatus={onAdminUserStatus} onRole={onAdminUserRole} />
    if (activeSection === 'stores') return <div className="dashboard-panel"><h3>Store management</h3>{deliveryAdmin.storeApplications.length === 0 ? <p className="dashboard-empty-text">No store applications.</p> : deliveryAdmin.storeApplications.map((item) => <div className="dashboard-record-card" key={item.id}><div><strong>{item.name}</strong><small>{item.email} · {item.category} · {item.address}</small></div><span>{item.status}</span>{item.status === 'pending' && <><button type="button" onClick={() => onReviewStore(item.id, 'approved')}>Approve</button><button type="button" className="danger-button" onClick={() => { const reason = window.prompt('Reason for rejection:', '')?.trim(); if (reason) onReviewStore(item.id, 'rejected') }}>Reject</button></>}{item.store_id && <><button type="button" onClick={() => { const reason = window.prompt('Suspension reason:', '')?.trim(); if (reason) onStoreStatus(item.store_id, 'suspended', reason) }}>Suspend</button><button type="button" onClick={() => onStoreStatus(item.store_id, 'approved')}>Reactivate</button></>}</div>)}</div>
    if (activeSection === 'rewards') return <div className="dashboard-panel"><h3>Q Coin & Rewards</h3><div className="dashboard-stat-grid"><div><small>Earned balance</small><strong>{adminRewards.totals?.earned?.earned ?? 0}</strong></div><div><small>Available</small><strong>{adminRewards.totals?.earned?.available ?? 0}</strong></div><div><small>Used</small><strong>{adminRewards.totals?.earned?.used ?? 0}</strong></div><div><small>Coupon redemptions</small><strong>{adminRewards.totals?.redeemedCoupons?.count ?? 0}</strong></div></div><h3>Loyalty tiers</h3>{rewardTiers.map((tier) => <div className="dashboard-record-card" key={tier.id}><div><strong>{tier.name}</strong><small>Minimum spend: {tier.minimum_spend} EGP · Multiplier: {tier.reward_multiplier} · {tier.duration_days} days</small></div></div>)}<form onSubmit={onCreateTier}><label className="field-label">Tier name<input name="name" required /></label><label className="field-label">Minimum spend<input name="minimumSpend" type="number" min="0" step="0.01" required /></label><label className="field-label">Reward multiplier<input name="rewardMultiplier" type="number" min="0.01" step="0.01" defaultValue="1" required /></label><label className="field-label">Duration days<input name="durationDays" type="number" min="1" defaultValue="365" required /></label><label className="field-label">Benefits<input name="benefits" /></label><button type="submit" className="dashboard-primary-button">Create tier</button></form><h3>Coupons</h3>{(adminRewards.coupons || []).map((coupon) => <div className="dashboard-record-card" key={coupon.id}><div><strong>{coupon.code}</strong><small>{coupon.title} · {coupon.coin_cost} coins · {coupon.status}</small></div></div>)}</div>
    if (activeSection === 'directory') return <div className="dashboard-panel"><h3>Directory categories</h3>{adminCategories.map((category) => <div className="dashboard-record-card" key={category.id}><div><strong>{category.name}</strong><small>{category.slug} · {category.active ? 'Active' : 'Inactive'}</small></div></div>)}<form onSubmit={onCreateCategory}><label className="field-label">Category name<input name="name" required /></label><label className="field-label">Slug<input name="slug" required /></label><button type="submit" className="dashboard-primary-button">Create category</button></form></div>
    if (activeSection === 'events') return <div className="dashboard-panel"><h3>Events management</h3>{adminEvents.length === 0 ? <p className="dashboard-empty-text">No events recorded.</p> : adminEvents.map((event) => <div className="dashboard-record-card" key={event.id}><div><strong>{event.title}</strong><small>{event.start_at} · {event.registration_count} registrations · {event.status}</small></div><select value={event.status} onChange={(eventTarget) => onEventStatus(event.id, eventTarget.target.value)}><option>draft</option><option>published</option><option>cancelled</option><option>hidden</option></select></div>)}</div>
    if (activeSection === 'reviews') return <div className="dashboard-panel"><h3>Review reports</h3>{reviewReports.length === 0 ? <p className="dashboard-empty-text">No review reports.</p> : reviewReports.map((report) => <div className="dashboard-record-card" key={report.id}><div><strong>{report.reporter_name}</strong><small>{report.reason} · Rating: {report.rating} · {report.status}</small></div><b>{report.comment}</b></div>)}</div>
    if (activeSection === 'support') return <div className="dashboard-panel"><h3>Support queue</h3>{supportTickets.length === 0 ? <p className="dashboard-empty-text">No support tickets.</p> : supportTickets.map((ticket) => <div className="dashboard-record-card" key={ticket.id}><div><strong>{ticket.ticket_number || `Ticket ${ticket.id}`}</strong><small>{ticket.subject} · {ticket.status} · Priority: {ticket.priority || 'normal'}</small></div></div>)}</div>
    if (activeSection === 'audit') return <div className="dashboard-panel"><h3>Administrative audit log</h3>{adminAudit.length === 0 ? <p className="dashboard-empty-text">No audit entries.</p> : adminAudit.map((entry) => <div className="dashboard-record-card" key={entry.id}><div><strong>{entry.action}</strong><small>{entry.actor_name || 'System'} · {entry.entity_type}:{entry.entity_id} · {entry.created_at}</small></div></div>)}</div>
    if (activeSection === 'orders') return <div className="dashboard-panel"><h3>All orders</h3>{orders.length === 0 ? <p className="dashboard-empty-text">No real orders have been recorded yet.</p> : orders.map((order) => <div className="dashboard-record-card" key={order.id}><div><strong>{order.order_number}</strong><small>{order.status}</small></div><b>{Number(order.total).toLocaleString()} EGP</b><button type="button" onClick={() => onDownloadInvoice(order.id)}>Invoice</button></div>)}</div>
    if (activeSection === 'delivery') return <AdminDeliveryPanel storeApplications={deliveryAdmin.storeApplications} applications={deliveryAdmin.applications} agents={deliveryAdmin.agents} tasks={deliveryAdmin.tasks} earnings={deliveryAdmin.earnings} onReviewStore={onReviewStore} onReview={onReviewDelivery} onAgentStatus={onAgentStatus} onCreateTask={onCreateDeliveryTask} onAssignTask={onAssignDeliveryTask} onSettleEarning={onSettleDeliveryEarning} />
    return <DashboardUnavailable title={labels[activeSection]} />
  }

  return <main className={`dashboard-app dashboard-app-${kind}`} dir="rtl"><div className="dashboard-shell"><aside className={'dashboard-sidebar ' + (mobileMenu ? 'open' : '')}><button type="button" className="dashboard-mobile-close" onClick={() => setMobileMenu(false)}>×</button><button type="button" className="dashboard-brand" onClick={goHome}><span>Q</span><b>Quorb</b></button>{nav.map(([group, items]) => <div className="dashboard-nav-group" key={group}><small>{group}</small>{items.map(([section, label]) => <button type="button" className={activeSection === section ? 'active' : ''} key={section} onClick={() => selectSection(section)}><span>{section === 'notifications' ? '🔔' : section === 'orders' ? '🧾' : section === 'catalog' ? '📦' : section === 'profile' ? '🏬' : '•'}</span>{label}{section === 'notifications' && unread > 0 ? <b>{unread}</b> : null}</button>)}</div>)}</aside>{mobileMenu && <button type="button" className="dashboard-sidebar-scrim" onClick={() => setMobileMenu(false)} aria-label="Close navigation" />}<section className="dashboard-main"><header className="dashboard-topbar"><button type="button" className="dashboard-menu-button" onClick={() => setMobileMenu(true)}>☰</button><div><small>{kind === 'seller' ? 'SELLER DASHBOARD' : kind === 'admin' ? 'ADMIN DASHBOARD' : 'CUSTOMER DASHBOARD'}</small><strong>{user.name}</strong></div><button type="button" className="dashboard-theme-button" onClick={onToggleTheme} aria-label="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button></header><div className="dashboard-content">{kind === 'seller' ? renderSellerSection() : kind === 'admin' ? renderAdminSection() : renderCustomerSection()}</div>{notice && <div role="status" className="kinetic-toast">{notice}</div>}</section></div></main>
}

function SupportDashboardPage({ user, tickets, notifications, onClaimTicket, onReplyTicket, onStatusTicket, goHome, goPage, theme, onToggleTheme, notice }) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [reply, setReply] = useState('')
  const [internalNote, setInternalNote] = useState(false)
  const visibleTickets = tickets.filter((ticket) => !query.trim() || String(ticket.ticket_number || '').toLowerCase().includes(query.toLowerCase()) || String(ticket.subject || '').toLowerCase().includes(query.toLowerCase()))
  const selected = visibleTickets.find((ticket) => ticket.id === selectedId) || visibleTickets[0]
  const unread = notifications.filter((item) => !item.read_at).length
  const submitReply = async (event) => {
    event.preventDefault()
    if (!selected || !reply.trim()) return
    await onReplyTicket(selected.id, reply.trim(), internalNote)
    setReply('')
  }
  return <main className="dashboard-app dashboard-app-support" dir="rtl"><div className="dashboard-shell"><aside className="dashboard-sidebar"><button type="button" className="dashboard-brand" onClick={goHome}><span>Q</span><b>Quorb</b></button><div className="dashboard-nav-group"><small>SUPPORT</small><button type="button" className="active"><span>◫</span>Ticket inbox<b>{visibleTickets.length}</b></button><button type="button" onClick={() => goPage('account-dashboard')}><span>🔔</span>Notifications<b>{unread}</b></button></div></aside><section className="dashboard-main"><header className="dashboard-topbar"><div><small>SUPPORT DASHBOARD</small><strong>{user.name}</strong></div><button type="button" className="dashboard-theme-button" onClick={onToggleTheme}>{theme === 'dark' ? '☀️' : '🌙'}</button></header><div className="dashboard-content"><div className="dashboard-section-heading"><div><span>LIVE QUEUE</span><h3>Support tickets</h3></div></div><label className="field-label">Search by ticket number or subject<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="TKT-..." /></label><div className="dashboard-editorial-grid"><div className="dashboard-panel"><h3>Inbox</h3>{visibleTickets.length === 0 ? <p className="dashboard-empty-text">No tickets are available for this account.</p> : visibleTickets.map((ticket) => <button type="button" className="dashboard-record-card" key={ticket.id} onClick={() => setSelectedId(ticket.id)}><div><strong>{ticket.ticket_number || `Ticket ${ticket.id}`}</strong><small>{ticket.subject} · {ticket.status}</small></div><b>{ticket.priority || 'normal'}</b></button>)}</div><div className="dashboard-panel">{!selected ? <p className="dashboard-empty-text">Select a ticket to review it.</p> : <><h3>{selected.ticket_number || `Ticket ${selected.id}`}</h3><p>{selected.subject}</p><small>{selected.status}</small>{!selected.assigned_to && <button type="button" className="dashboard-primary-button" onClick={() => onClaimTicket(selected.id)}>Claim ticket</button>}{selected.assigned_to && <><label className="field-label">Status<select value={selected.status} onChange={(event) => onStatusTicket(selected.id, event.target.value)}><option>Open</option><option>In Progress</option><option>Waiting for Customer</option><option>Resolved</option><option>Closed</option></select></label><form onSubmit={submitReply}><label className="field-label">Reply<textarea required value={reply} onChange={(event) => setReply(event.target.value)} /></label><label className="field-label"><input type="checkbox" checked={internalNote} onChange={(event) => setInternalNote(event.target.checked)} /> Internal note</label><button type="submit" className="dashboard-primary-button">Send reply</button></form></>}</>}</div></div></div>{notice && <div role="status" className="kinetic-toast">{notice}</div>}</section></div></main>
}

function DeliveryDashboardPage({ user, tasks, earnings, locationSharing, onSharing, onAccept, onReject, onStatus, onLocation, goHome, goPage, theme, onToggleTheme, notice }) {
  const [proofNotes, setProofNotes] = useState({})
  const [actionPending, setActionPending] = useState(false)
  const actionPendingRef = useRef(false)
  const runTaskAction = async (action) => {
    if (actionPendingRef.current) return
    actionPendingRef.current = true
    setActionPending(true)
    try {
      await action()
    } finally {
      actionPendingRef.current = false
      setActionPending(false)
    }
  }
  if (!user) return <main className="inner-page account-page" dir="rtl"><section className="account-content"><h1>Sign in required</h1><p>Sign in to access delivery tasks.</p></section></main>
  return <main className="inner-page account-page" dir="rtl"><Header page="delivery-dashboard" goHome={goHome} goPage={goPage} cartCount={0} userRole={user.role} theme={theme} onToggleTheme={onToggleTheme} /><section className="account-content"><div className="account-hero"><div><span className="eyebrow">DELIVERY DASHBOARD</span><h1>{user.name}<br /><em>Assigned delivery work.</em></h1></div><button className="secondary-button" type="button" disabled={actionPending} onClick={() => runTaskAction(() => onSharing(!locationSharing))}>{locationSharing ? 'Disable location sharing' : 'Enable location sharing'}</button></div><div className="merchant-stats"><div><small>Completed earnings</small><strong>{earnings.filter((item) => item.status === 'accrued').reduce((sum, item) => sum + Number(item.amount), 0).toLocaleString()} EGP</strong></div><div><small>Settled</small><strong>{earnings.filter((item) => item.status === 'settled').reduce((sum, item) => sum + Number(item.amount), 0).toLocaleString()} EGP</strong></div></div><div className="profile-card"><h2>My delivery tasks</h2>{tasks.length === 0 ? <p>No delivery tasks are assigned to you.</p> : tasks.map((task) => <article className="earn-row" key={task.id}><span><b>{task.order_number}</b><small>{task.status} · {task.dropoff_address}</small>{task.current_lat !== null && <small>Last location: {task.current_lat}, {task.current_lng}</small>}</span><div className="dashboard-actions">{task.status === 'Assigned' && <><button type="button" disabled={actionPending} onClick={() => runTaskAction(() => onAccept(task.id))}>Accept</button><button type="button" disabled={actionPending} onClick={() => runTaskAction(() => onReject(task.id))}>Reject</button></>}{['Accepted', 'Picked Up'].includes(task.status) && <><button type="button" disabled={actionPending} onClick={() => runTaskAction(() => onStatus(task.id, task.status === 'Accepted' ? 'Picked Up' : 'Out for Delivery'))}>Next status</button><button type="button" onClick={() => onLocation(task.id)} disabled={!locationSharing || actionPending}>Update location</button></>}{task.status === 'Out for Delivery' && <><label className="delivery-proof-field">Delivery proof note<input value={proofNotes[task.id] || ''} onChange={(event) => setProofNotes((notes) => ({ ...notes, [task.id]: event.target.value }))} maxLength={500} required /></label><button type="button" disabled={actionPending || !proofNotes[task.id]?.trim()} onClick={() => runTaskAction(() => onStatus(task.id, 'Delivered', proofNotes[task.id].trim()))}>Mark delivered</button><button type="button" onClick={() => onLocation(task.id)} disabled={!locationSharing || actionPending}>Update location</button></>}{task.status === 'Delivered' && <small>Proof: {task.proof_note}</small>}</div></article>)}</div></section>{notice && <div role="status" className="kinetic-toast">{notice}</div>}</main>
}

function EmbeddedDashboardPage({ page, title, src, goHome, goPage, notice, setNotice, userRole, theme, onToggleTheme, onThemeChange }) {
  const frameRef = useRef(null)

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: 'quorb-theme', theme }, window.location.origin)
  }, [theme])

  useEffect(() => {
    const handleThemeChange = (event) => {
      if (
        event.origin === window.location.origin &&
        event.data?.type === 'quorb-theme-change' &&
        (event.data.theme === 'light' || event.data.theme === 'dark')
      ) {
        onThemeChange(event.data.theme)
      }
    }
    window.addEventListener('message', handleThemeChange)
    return () => window.removeEventListener('message', handleThemeChange)
  }, [onThemeChange])

  const syncTheme = (event) => {
    event.currentTarget.contentWindow?.postMessage({ type: 'quorb-theme', theme }, window.location.origin)
  }

  return (
    <main className="inner-page embedded-dashboard-page" dir="rtl">
      <Header page={page} goHome={goHome} goPage={goPage} cartCount={0} setNotice={setNotice} userRole={userRole} theme={theme} onToggleTheme={onToggleTheme} />
      <iframe ref={frameRef} className="dashboard-embed" src={src} title={title} onLoad={syncTheme} />
      {notice && <div className="kinetic-toast">{notice} <b>✓</b></div>}
    </main>
  )
}

function App() {
  const [page, setPage] = useState(() => new URLSearchParams(window.location.search).get('page') || 'home')
  const [marketSearch, setMarketSearch] = useState(() => new URLSearchParams(window.location.search).get('search') || '')
  const [cart, setCart] = useState([])
  const [cartData, setCartData] = useState({ items: [], subtotal: 0 })
  const [deliveryQuote, setDeliveryQuote] = useState(null)
  const [authUser, setAuthUser] = useState(null)
  const [csrfToken, setCsrfToken] = useState('')
  const [authLoading, setAuthLoading] = useState(true)
  const [orders, setOrders] = useState([])
  const [deliveryTasks, setDeliveryTasks] = useState([])
  const [deliveryEarnings, setDeliveryEarnings] = useState([])
  const [locationSharing, setLocationSharing] = useState(false)
  const [deliveryAdmin, setDeliveryAdmin] = useState({ storeApplications: [], applications: [], agents: [], tasks: [], earnings: [] })
  const [notice, setNotice] = useState('')
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('quorb-theme') === 'dark' ? 'dark' : 'light'
    } catch (error) {
      console.error('Unable to read the saved theme.', error)
      return 'light'
    }
  })

  const [userRole, setUserRole] = useState(() => {
    // Roles come from the server session, never from localStorage.
    return 'user'
  })

  const [profile, setProfile] = useState(() => {
    return { ...emptyAccountProfile }
  })

  const [merchantProducts, setMerchantProducts] = useState([])
  const [chatParticipantId, setChatParticipantId] = useState(null)
  const [pendingCartAdds, setPendingCartAdds] = useState([])
  const pendingCartAddIds = useRef(new Set())
  const [accountAddresses, setAccountAddresses] = useState([])
  const [accountFavorites, setAccountFavorites] = useState([])
  const [accountNotifications, setAccountNotifications] = useState([])
  const [rewardData, setRewardData] = useState({ qcoin: null, ledger: [], coupons: [], redemptions: [], rule: null, tiers: [] })
  const [supportTickets, setSupportTickets] = useState([])
  const [events, setEvents] = useState([])
  const [reviewList, setReviewList] = useState([])
  const [notificationPreferences, setNotificationPreferences] = useState(null)
  const [walletData, setWalletData] = useState({ wallet: null, qcoin: null, transactions: [] })
  const [sellerStores, setSellerStores] = useState([])
  const [merchantStats, setMerchantStats] = useState({ totalOrders: 0, sales: 0, pending: 0, preparing: 0, delivered: 0, lowStock: 0, averageRating: 0, reviewCount: 0, recentOrders: [], recentReviews: [] })
  const [adminUsers, setAdminUsers] = useState([])
  const [adminStats, setAdminStats] = useState(null)
  const [adminRewards, setAdminRewards] = useState({ rule: null, totals: null, coupons: [] })
  const [rewardTiers, setRewardTiers] = useState([])
  const [adminCategories, setAdminCategories] = useState([])
  const [adminEvents, setAdminEvents] = useState([])
  const [adminAudit, setAdminAudit] = useState([])
  const [reviewReports, setReviewReports] = useState([])

  useEffect(() => {
    apiFetch('/api/auth/me').then((result) => {
      setAuthUser(result.user)
      setCsrfToken(result.csrfToken)
      setUserRole(result.user.role)
      setProfile(profileForUser(result.user))
      loadAccountProfile(result.user, setProfile, setNotice)
    }).catch((error) => {
      if (error.message !== 'Authentication required.') setNotice(error.message)
    }).finally(() => setAuthLoading(false))
  }, [])

  useEffect(() => {
    if (!authUser) return
    apiFetch('/api/cart').then((result) => { setCartData(result); setCart(result.items) }).catch((error) => setNotice(error.message))
    apiFetch('/api/orders').then(setOrders).catch((error) => { setOrders([]); setNotice(error.message) })
    apiFetch('/api/account/addresses').then(setAccountAddresses).catch((error) => { setAccountAddresses([]); setNotice(error.message) })
    apiFetch('/api/account/favorites').then(setAccountFavorites).catch((error) => { setAccountFavorites([]); setNotice(error.message) })
    apiFetch('/api/notifications').then(setAccountNotifications).catch((error) => { setAccountNotifications([]); setNotice(error.message) })
    apiFetch('/api/rewards').then(setRewardData).catch((error) => { setRewardData({ qcoin: null, ledger: [], coupons: [], redemptions: [], rule: null, tiers: [] }); setNotice(error.message) })
    apiFetch('/api/support/tickets').then(setSupportTickets).catch((error) => { setSupportTickets([]); setNotice(error.message) })
    fetch('/api/events').then((response) => response.ok ? response.json() : []).then(setEvents).catch(() => setEvents([]))
    fetch('/api/reviews').then((response) => response.ok ? response.json() : []).then(setReviewList).catch(() => setReviewList([]))
    apiFetch('/api/notification-preferences').then(setNotificationPreferences).catch(() => setNotificationPreferences(null))
    apiFetch('/api/wallet').then(setWalletData).catch(() => setWalletData({ wallet: null, qcoin: null, transactions: [] }))
    if (['Seller', 'Admin', 'Super Admin'].includes(authUser.role)) apiFetch('/api/stores/mine').then(setSellerStores).catch((error) => { setSellerStores([]); setNotice(error.message) })
    if (authUser.role === 'Seller') apiFetch('/api/merchant/stats').then(setMerchantStats).catch((error) => { setMerchantStats({ totalOrders: 0, sales: 0, pending: 0, preparing: 0, delivered: 0, lowStock: 0, averageRating: 0, reviewCount: 0, recentOrders: [], recentReviews: [] }); setNotice(error.message) })
    if (authUser.role === 'Delivery') {
      apiFetch('/api/delivery/tasks').then(setDeliveryTasks).catch((error) => { setDeliveryTasks([]); setNotice(error.message) })
      apiFetch('/api/delivery/earnings').then(setDeliveryEarnings).catch((error) => { setDeliveryEarnings([]); setNotice(error.message) })
      apiFetch('/api/delivery/mine').then((result) => setLocationSharing(result.agent?.location_sharing === 1)).catch((error) => { setLocationSharing(false); setNotice(error.message) })
    }
    if (['Admin', 'Super Admin'].includes(authUser.role)) Promise.all(['/api/admin/store-applications', '/api/admin/delivery-applications', '/api/admin/delivery/agents', '/api/admin/delivery/tasks', '/api/admin/delivery/earnings', '/api/admin/users', '/api/admin/stats', '/api/admin/rewards/report', '/api/admin/reward-tiers', '/api/admin/directory/categories', '/api/admin/events', '/api/admin/audit', '/api/admin/review-reports'].map((path) => apiFetch(path))).then(([storeApplications, applications, agents, tasks, earnings, users, stats, rewards, tiers, categories, events, audit, reports]) => { setDeliveryAdmin({ storeApplications, applications, agents, tasks, earnings }); setAdminUsers(users); setAdminStats(stats); setAdminRewards(rewards); setRewardTiers(tiers); setAdminCategories(categories); setAdminEvents(events); setAdminAudit(audit); setReviewReports(reports) }).catch((error) => { setDeliveryAdmin((data) => ({ ...data, storeApplications: [], applications: [], agents: [], tasks: [], earnings: [] })); setNotice(error.message) })
  }, [authUser])

  useEffect(() => {
    let active = true

    const loadProducts = async () => {
      let lastError
      for (let attempt = 0; attempt < 10 && active; attempt += 1) {
        try {
          const response = await fetch('/api/products')
          if (!response.ok) throw new Error('Product request failed')
          const products = await response.json()
          if (active) setMerchantProducts(Array.isArray(products) ? products : products.items || [])
          return
        } catch (error) {
          lastError = error
          if (attempt < 9) await new Promise((resolve) => setTimeout(resolve, 300))
        }
      }
      if (active) setNotice(lastError?.message || 'Unable to load products from the API.')
    }

    loadProducts()
    return () => { active = false }
  }, [])

  const addMerchantProduct = async (product) => {
    const savedProduct = await apiFetch('/api/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }, csrfToken)
    setMerchantProducts((items) => [savedProduct, ...items])
    return savedProduct
  }

  const authenticate = (result) => {
    setAuthUser(result.user)
    setCsrfToken(result.csrfToken)
    setUserRole(result.user.role)
    setProfile(profileForUser(result.user))
    loadAccountProfile(result.user, setProfile, setNotice)
    setPage('home')
    setNotice('Signed in successfully')
  }

  const signOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' }, csrfToken)
    } catch (error) {
      setNotice(error.message)
      return
    }
    setAuthUser(null)
    setCsrfToken('')
    setCart([])
    setCartData({ items: [], subtotal: 0 })
    setDeliveryQuote(null)
    setOrders([])
    setDeliveryTasks([])
    setDeliveryEarnings([])
    setLocationSharing(false)
    setDeliveryAdmin({ storeApplications: [], applications: [], agents: [], tasks: [], earnings: [] })
    setAccountAddresses([])
    setAccountFavorites([])
    setAccountNotifications([])
    setSellerStores([])
    setProfile({ ...emptyAccountProfile })
    setUserRole('user')
    setPage('home')
  }

  const addToCart = async (product) => {
    if (!authUser) { setPage('login'); return }
    if (pendingCartAddIds.current.has(product.id)) return
    pendingCartAddIds.current.add(product.id)
    setPendingCartAdds((items) => [...items, product.id])
    try {
      const currentQuantity = cartData.items.find((item) => item.id === product.id)?.quantity || 0
      const quantity = currentQuantity + 1
      if (quantity > product.stock) throw new Error('There is not enough stock to add another item.')
      const result = await apiFetch('/api/cart/items', { method: 'POST', body: JSON.stringify({ productId: product.id, quantity }) }, csrfToken)
      setCartData(result); setCart(result.items); setNotice(`Added ${product.title} to cart`)
    } catch (error) { setNotice(error.message) } finally {
      pendingCartAddIds.current.delete(product.id)
      setPendingCartAdds((items) => items.filter((id) => id !== product.id))
    }
  }

  const updateCartQuantity = async (productId, quantity) => {
    if (quantity < 1) return removeFromCart(productId)
    const result = await apiFetch(`/api/cart/items/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }, csrfToken)
    setCartData(result); setCart(result.items)
  }

  const removeFromCart = async (productId) => {
    const result = await apiFetch(`/api/cart/items/${productId}`, { method: 'DELETE' }, csrfToken)
    setCartData(result); setCart(result.items)
  }

  const checkout = async (address, idempotencyKey) => {
    const result = await apiFetch('/api/orders', { method: 'POST', headers: { 'x-idempotency-key': idempotencyKey }, body: JSON.stringify({ address, paymentMethod: 'cash_on_delivery' }) }, csrfToken)
    setCartData({ items: [], subtotal: 0 }); setCart([]); setDeliveryQuote(null); setOrders((items) => [result, ...items]); setNotice(`Order ${result.order_number} created`); setPage('account-dashboard')
  }

  const quoteDelivery = async (address) => { const result = await apiFetch('/api/delivery/fee-quote', { method: 'POST', body: JSON.stringify({ address }) }, csrfToken); setDeliveryQuote(result); return result }

  const applyStore = async (store) => {
    if (!authUser) { setPage('login'); throw new Error('Please sign in before applying for a store.') }
    await apiFetch('/api/stores/apply', { method: 'POST', body: JSON.stringify(store) }, csrfToken)
  }

  const saveAccountProfile = async (profileChanges) => apiFetch('/api/account/profile', {
    method: 'PATCH',
    body: JSON.stringify(profileChanges),
  }, csrfToken)

  const saveAddress = async (address, addressId = null) => {
    const result = await apiFetch(addressId ? `/api/account/addresses/${addressId}` : '/api/account/addresses', {
      method: addressId ? 'PUT' : 'POST',
      body: JSON.stringify(address),
    }, csrfToken)
    setAccountAddresses((items) => addressId
      ? items.map((item) => item.id === addressId ? result : item)
      : [result, ...items])
    return result
  }

  const deleteAddress = async (addressId) => {
    await apiFetch(`/api/account/addresses/${addressId}`, { method: 'DELETE' }, csrfToken)
    setAccountAddresses((items) => items.filter((item) => item.id !== addressId))
  }

  const toggleFavorite = async (productId, favorite) => {
    await apiFetch(`/api/account/favorites/${productId}`, { method: favorite ? 'PUT' : 'DELETE' }, csrfToken)
    if (favorite) {
      const product = merchantProducts.find((item) => item.id === productId)
      if (product) setAccountFavorites((items) => [product, ...items.filter((item) => item.id !== productId)])
    } else {
      setAccountFavorites((items) => items.filter((item) => item.id !== productId))
    }
  }

  const markNotificationRead = async (notificationId) => {
    await apiFetch(`/api/notifications/${notificationId}/read`, { method: 'PATCH' }, csrfToken)
    setAccountNotifications((items) => items.map((item) => item.id === notificationId ? { ...item, read_at: new Date().toISOString() } : item))
  }

  const redeemCoupon = async (couponId) => { if (!window.confirm('هل تريد تأكيد استبدال هذه العملات بالكوبون؟')) return; try { await apiFetch(`/api/rewards/coupons/${couponId}/redeem`, { method: 'POST', body: '{}' }, csrfToken); apiFetch('/api/rewards').then(setRewardData).catch((error) => setNotice(error.message)); setNotice('Coupon redeemed successfully.') } catch (error) { setNotice(error.message) } }
  const registerEvent = async (eventId) => { try { await apiFetch(`/api/events/${eventId}/register`, { method: 'POST', body: '{}' }, csrfToken); setNotice('تم تأكيد التسجيل في الفعالية.') } catch (error) { setNotice(error.message) } }
  const submitReview = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const orderId = Number(form.get('orderId')); const rating = Number(form.get('rating')); const comment = String(form.get('comment') || '').trim(); const imageUrl = String(form.get('imageUrl') || '').trim(); try { await apiFetch('/api/reviews', { method: 'POST', body: JSON.stringify({ orderId, rating, comment, images: imageUrl ? [imageUrl] : [] }) }, csrfToken); event.currentTarget.reset(); fetch('/api/reviews').then((response) => response.ok ? response.json() : []).then(setReviewList); setNotice('تم نشر تقييم المشتريات المؤكد.') } catch (error) { setNotice(error.message) } }
  const reportReview = async (reviewId) => { const reason = window.prompt('سبب الإبلاغ عن هذا التقييم:', '')?.trim(); if (!reason) return; try { await apiFetch(`/api/reviews/${reviewId}/report`, { method: 'POST', body: JSON.stringify({ reason }) }, csrfToken); setNotice('تم إرسال البلاغ للمراجعة.') } catch (error) { setNotice(error.message) } }
  const updateNotificationPreferences = async (key, enabled) => { try { const result = await apiFetch('/api/notification-preferences', { method: 'PATCH', body: JSON.stringify({ [key]: enabled }) }, csrfToken); setNotificationPreferences(result); setNotice('تم تحديث تفضيلات الإشعارات.') } catch (error) { setNotice(error.message) } }
  const createSupportTicket = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { await apiFetch('/api/support/tickets', { method: 'POST', body: JSON.stringify({ subject: form.get('subject'), message: form.get('message'), type: 'complaint' }) }, csrfToken); event.currentTarget.reset(); apiFetch('/api/support/tickets').then(setSupportTickets).catch(() => {}); setNotice('Support ticket created.') } catch (error) { setNotice(error.message) } }
  const markAllNotificationsRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' }, csrfToken)
    setAccountNotifications((items) => items.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })))
  }

  const updateMerchantProduct = async (productId, changes) => {
    const result = await apiFetch(`/api/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(changes),
    }, csrfToken)
    setMerchantProducts((items) => items.map((item) => item.id === productId ? result : item))
  }

  const archiveMerchantProduct = async (productId) => {
    await apiFetch(`/api/products/${productId}`, { method: 'DELETE' }, csrfToken)
    setMerchantProducts((items) => items.filter((item) => item.id !== productId))
  }

  const updateOrderStatus = async (orderId, status) => {
    let note = ''
    if (['Rejected', 'Cancelled'].includes(status)) {
      note = window.prompt(`Reason for marking this order ${status}:`, '') || ''
      if (!note.trim()) { setNotice(`A reason is required to mark the order ${status}.`); return }
    }
    try { const result = await apiFetch(`/api/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }, csrfToken); setOrders((items) => items.map((item) => item.id === orderId ? result : item)) } catch (error) { setNotice(error.message) }
  }

  const cancelOrder = async (orderId) => {
    const reason = window.prompt('Reason for cancelling this order:', '') || ''
    if (!reason.trim()) { setNotice('A cancellation reason is required.'); return }
    try { const result = await apiFetch(`/api/orders/${orderId}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }, csrfToken); setOrders((items) => items.map((item) => item.id === orderId ? result : item)) } catch (error) { setNotice(error.message) }
  }

  const downloadInvoice = async (orderId) => {
    window.open(`/api/orders/${orderId}/invoice/print`, '_blank', 'noopener,noreferrer')
  }

  const deliveryAction = async (path, options = {}) => {
    try { const result = await apiFetch(path, options, csrfToken); setDeliveryTasks((items) => items.map((item) => item.id === result.id ? result : item)); setNotice('Delivery task updated'); return result } catch (error) { setNotice(error.message); return null }
  }
  const acceptDeliveryTask = (taskId) => deliveryAction(`/api/delivery/tasks/${taskId}/accept`, { method: 'POST', body: JSON.stringify({}) })
  const rejectDeliveryTask = (taskId) => deliveryAction(`/api/delivery/tasks/${taskId}/reject`, { method: 'POST', body: JSON.stringify({}) })
  const updateDeliveryStatus = (taskId, status, proofNote) => deliveryAction(`/api/delivery/tasks/${taskId}/status`, { method: 'PATCH', body: JSON.stringify({ status, proofNote }) })
  const updateDeliveryLocation = (taskId) => { if (!navigator.geolocation) { setNotice('Location is not available on this device'); return } navigator.geolocation.getCurrentPosition(({ coords }) => deliveryAction(`/api/delivery/tasks/${taskId}/location`, { method: 'POST', body: JSON.stringify({ latitude: coords.latitude, longitude: coords.longitude, note: 'Updated from delivery dashboard' }) }), () => setNotice('Location permission was not granted')) }
  const setDeliverySharing = async (enabled) => { try { const result = await apiFetch('/api/delivery/location-sharing', { method: 'PATCH', body: JSON.stringify({ enabled }) }, csrfToken); setLocationSharing(result.location_sharing === 1); setNotice(enabled ? 'Location sharing enabled' : 'Location sharing disabled') } catch (error) { setNotice(error.message) } }
  const updateStore = async (storeId, changes) => { try { const result = await apiFetch(`/api/stores/${storeId}`, { method: 'PATCH', body: JSON.stringify(changes) }, csrfToken); setSellerStores((items) => items.map((item) => item.id === storeId ? result : item)); setNotice('Store details updated.') } catch (error) { setNotice(error.message) } }
  const adminUserStatus = async (id, status) => { try { const result = await apiFetch(`/api/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, csrfToken); setAdminUsers((items) => items.map((item) => item.id === id ? result : item)); setNotice('Account status updated.') } catch (error) { setNotice(error.message) } }
  const adminUserRole = async (id, role) => { try { const result = await apiFetch(`/api/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }, csrfToken); setAdminUsers((items) => items.map((item) => item.id === id ? result : item)); setNotice('User role updated.') } catch (error) { setNotice(error.message) } }
  const updateStoreStatus = async (id, status, reason = '') => { try { const result = await apiFetch(`/api/admin/stores/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, storeApplications: data.storeApplications.map((item) => item.store_id === id ? { ...item, status } : item) })); setNotice('Store status updated.') } catch (error) { setNotice(error.message) } }
  const createDirectoryCategory = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { const result = await apiFetch('/api/admin/directory/categories', { method: 'POST', body: JSON.stringify({ name: form.get('name'), slug: form.get('slug') }) }, csrfToken); setAdminCategories((items) => [result, ...items]); event.currentTarget.reset(); setNotice('Category created.') } catch (error) { setNotice(error.message) } }
  const createRewardTier = async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { const result = await apiFetch('/api/admin/reward-tiers', { method: 'POST', body: JSON.stringify({ name: form.get('name'), minimumSpend: Number(form.get('minimumSpend')), rewardMultiplier: Number(form.get('rewardMultiplier')), durationDays: Number(form.get('durationDays')), benefits: { description: form.get('benefits') } }) }, csrfToken); setRewardTiers((items) => [...items, result].sort((a, b) => a.minimum_spend - b.minimum_spend)); event.currentTarget.reset(); setNotice('Reward tier created.') } catch (error) { setNotice(error.message) } }
  const updateEventStatus = async (id, status) => { try { const result = await apiFetch(`/api/admin/events/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, csrfToken); setAdminEvents((items) => items.map((item) => item.id === id ? result : item)); setNotice('Event status updated.') } catch (error) { setNotice(error.message) } }
  const reviewDeliveryApplication = async (id, decision) => { try { await apiFetch(`/api/admin/delivery-applications/${id}/review`, { method: 'POST', body: JSON.stringify({ decision }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, applications: data.applications.map((item) => item.id === id ? { ...item, status: decision } : item) })) } catch (error) { setNotice(error.message) } }
  const reviewStoreApplication = async (id, decision) => { const note = decision === 'rejected' ? window.prompt('Reason for rejection:', '')?.trim() : ''; if (decision === 'rejected' && !note) { setNotice('A rejection reason is required.'); return } try { await apiFetch(`/api/admin/store-applications/${id}/review`, { method: 'POST', body: JSON.stringify({ decision, note }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, storeApplications: data.storeApplications.map((item) => item.id === id ? { ...item, status: decision } : item) })); setNotice(`Store application ${decision}.`) } catch (error) { setNotice(error.message) } }
  const updateDeliveryAgentStatus = async (id, status) => { try { const result = await apiFetch(`/api/admin/delivery/agents/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, agents: data.agents.map((item) => item.id === id ? result : item) })) } catch (error) { setNotice(error.message) } }
  const createDeliveryTask = async (orderId) => {
    const path = ['Seller'].includes(authUser?.role) ? `/api/orders/${orderId}/delivery-task` : '/api/admin/delivery/tasks'
    const body = ['Seller'].includes(authUser?.role) ? {} : { orderId: Number(orderId) }
    try { const result = await apiFetch(path, { method: 'POST', body: JSON.stringify(body) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, tasks: [result, ...data.tasks] })); setOrders((items) => items.map((item) => item.id === orderId ? { ...item, delivery: result } : item)); setNotice('Delivery task created') } catch (error) { setNotice(error.message) }
  }
  const assignDeliveryTask = async (taskId, agentId) => { try { const result = await apiFetch(`/api/admin/delivery/tasks/${taskId}/assign`, { method: 'PATCH', body: JSON.stringify({ agentId: Number(agentId) }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, tasks: data.tasks.map((item) => item.id === taskId ? result : item) })); setNotice('Delivery task assigned') } catch (error) { setNotice(error.message) } }
  const settleDeliveryEarning = async (earningId, settlementReference) => { try { const result = await apiFetch(`/api/admin/delivery/earnings/${earningId}/settle`, { method: 'POST', body: JSON.stringify({ settlementReference }) }, csrfToken); setDeliveryAdmin((data) => ({ ...data, earnings: data.earnings.map((item) => item.id === earningId ? result : item) })); setNotice('Delivery earning settled') } catch (error) { setNotice(error.message) } }

  const go = (next) => {
    const target = next === 'store' ? 'market' : next
    setPage(target)
    if (target !== 'market') setMarketSearch('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleTheme = () => setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('quorb-theme', theme)
    } catch (error) {
      console.error('Unable to save the selected theme.', error)
    }
  }, [theme])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 2400)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const searchMarket = (query) => {
    setMarketSearch(query.trim())
    go('market')
  }

  const showNotice = setNotice

  const sharedPageProps = { userRole, theme, onToggleTheme: toggleTheme }

  if (authLoading) return <main className="inner-page account-page" dir="rtl"><section className="account-content"><p>Loading your Quorb session…</p></section></main>

  if (page === 'login' || page === 'register') return <AuthPage mode={page} onAuthenticated={authenticate} goHome={() => go('home')} goPage={go} {...sharedPageProps} />

  if (page === 'chat') return <ChatPage goHome={() => go('home')} goPage={go} authenticated={Boolean(authUser)} csrfToken={csrfToken} notice={notice} setNotice={showNotice} initialParticipantId={chatParticipantId} {...sharedPageProps} />

  if (page === 'cart') return <CartPage cart={cartData} user={authUser} onUpdateQuantity={updateCartQuantity} onRemove={removeFromCart} onCheckout={checkout} onQuote={quoteDelivery} deliveryQuote={deliveryQuote} clearDeliveryQuote={() => setDeliveryQuote(null)} onSignIn={() => go('login')} goHome={() => go('home')} goPage={go} {...sharedPageProps} />

  if (page === 'market' || page === 'store') {
    return <MarketPage goHome={() => go('home')} goPage={go} cart={cart} setCart={setCart} onAddToCart={addToCart} pendingCartAdds={pendingCartAdds} notice={notice} setNotice={showNotice} merchantProducts={merchantProducts} initialSearch={marketSearch} favoriteIds={accountFavorites.map((item) => item.id)} onToggleFavorite={toggleFavorite} onStartChat={(participantId) => { if (!authUser) { go('login'); return } setChatParticipantId(participantId); go('chat') }} {...sharedPageProps} />
  }

  if (page === 'gym') {
    return <GymPage goHome={() => go('home')} goPage={go} notice={notice} setNotice={showNotice} {...sharedPageProps} />
  }

  if (page === 'services') {
    return <ServicesPage goHome={() => go('home')} goPage={go} notice={notice} setNotice={showNotice} {...sharedPageProps} />
  }

  if (page === 'reels') {
    return <ReelsPage goHome={() => go('home')} goPage={go} notice={notice} setNotice={showNotice} userRole={userRole} authenticated={Boolean(authUser)} csrfToken={csrfToken} {...sharedPageProps} />
  }

  if (page === 'account') {
    return <AccountPage goHome={() => go('home')} goPage={go} profile={profile} setProfile={setProfile} userRole={userRole} notice={notice} setNotice={showNotice} onLogout={signOut} onApplyStore={applyStore} onSaveProfile={saveAccountProfile} {...sharedPageProps} />
  }

  if (page === 'merchant' && authUser && ['Seller', 'Admin', 'Super Admin'].includes(authUser.role)) {
    const ownedProducts = productsForStores(merchantProducts, sellerStores)
    return <MerchantPage goHome={() => go('home')} goPage={go} notice={notice} setNotice={showNotice} merchantProducts={ownedProducts} sellerStores={sellerStores} onAddProduct={addMerchantProduct} profile={profile} csrfToken={csrfToken} {...sharedPageProps} />
  }

  if (page === 'account-dashboard') {
    return <DataDashboardPage kind="customer" user={authUser} orders={orders} products={merchantProducts} onOrderStatus={updateOrderStatus} onCancelOrder={cancelOrder} onDownloadInvoice={downloadInvoice} onSignIn={() => go('login')} goHome={() => go('home')} goPage={go} addresses={accountAddresses} favorites={accountFavorites} notifications={accountNotifications} rewardData={rewardData} supportTickets={supportTickets} walletData={walletData} events={events} reviewList={reviewList} notificationPreferences={notificationPreferences} onRedeemCoupon={redeemCoupon} onCreateSupportTicket={createSupportTicket} onRegisterEvent={registerEvent} onSubmitReview={submitReview} onReportReview={reportReview} onUpdateNotificationPreferences={updateNotificationPreferences} onSaveAddress={saveAddress} onDeleteAddress={deleteAddress} onToggleFavorite={toggleFavorite} onMarkNotificationRead={markNotificationRead} onMarkAllNotificationsRead={markAllNotificationsRead} notice={notice} {...sharedPageProps} />
  }

  if (page === 'seller-dashboard') {
    const ownedProducts = productsForStores(merchantProducts, sellerStores)
    return <DataDashboardPage kind="seller" user={authUser} orders={orders} products={ownedProducts} sellerStores={sellerStores} merchantStats={merchantStats} onUpdateStore={updateStore} notifications={accountNotifications} onUpdateProduct={updateMerchantProduct} onArchiveProduct={archiveMerchantProduct} onMarkNotificationRead={markNotificationRead} onMarkAllNotificationsRead={markAllNotificationsRead} onOrderStatus={updateOrderStatus} onCancelOrder={cancelOrder} onDownloadInvoice={downloadInvoice} onCreateDeliveryTask={createDeliveryTask} onSignIn={() => go('login')} goHome={() => go('home')} goPage={go} notice={notice} {...sharedPageProps} />
  }

  if (page === 'support-dashboard' && authUser?.role === 'Support') {
    return <SupportDashboardPage user={authUser} tickets={supportTickets} notifications={accountNotifications} csrfToken={csrfToken} onClaimTicket={async (id) => { try { const result = await apiFetch(`/api/support/tickets/${id}/claim`, { method: 'POST', body: '{}' }, csrfToken); setSupportTickets((items) => items.map((item) => item.id === id ? result : item)); setNotice('Ticket claimed') } catch (error) { setNotice(error.message) } }} onReplyTicket={async (id, message, internalNote) => { try { await apiFetch(`/api/support/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ message, internalNote }) }, csrfToken); apiFetch('/api/support/tickets').then(setSupportTickets); setNotice('Reply sent') } catch (error) { setNotice(error.message) } }} onStatusTicket={async (id, status) => { try { const result = await apiFetch(`/api/support/tickets/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, csrfToken); setSupportTickets((items) => items.map((item) => item.id === id ? result : item)); setNotice('Ticket status updated') } catch (error) { setNotice(error.message) } }} goHome={() => go('home')} goPage={go} {...sharedPageProps} />
  }

  if (page === 'delivery-dashboard') {
    return <DeliveryDashboardPage user={authUser} tasks={deliveryTasks} earnings={deliveryEarnings} locationSharing={locationSharing} onSharing={setDeliverySharing} onAccept={acceptDeliveryTask} onReject={rejectDeliveryTask} onStatus={updateDeliveryStatus} onLocation={updateDeliveryLocation} goHome={() => go('home')} goPage={go} notice={notice} {...sharedPageProps} />
  }

  if (page === 'admin') {
    return <DataDashboardPage kind="admin" user={authUser} orders={orders} products={merchantProducts} deliveryAdmin={deliveryAdmin} supportTickets={supportTickets} reviewReports={reviewReports} adminUsers={adminUsers} adminStats={adminStats} adminRewards={adminRewards} rewardTiers={rewardTiers} adminCategories={adminCategories} adminEvents={adminEvents} adminAudit={adminAudit} onAdminUserStatus={adminUserStatus} onAdminUserRole={adminUserRole} onStoreStatus={updateStoreStatus} onCreateCategory={createDirectoryCategory} onCreateTier={createRewardTier} onEventStatus={updateEventStatus} onReviewStore={reviewStoreApplication} onReviewDelivery={reviewDeliveryApplication} onAgentStatus={updateDeliveryAgentStatus} onCreateDeliveryTask={createDeliveryTask} onAssignDeliveryTask={assignDeliveryTask} onSettleDeliveryEarning={settleDeliveryEarning} onOrderStatus={updateOrderStatus} onCancelOrder={cancelOrder} onDownloadInvoice={downloadInvoice} onSignIn={() => go('login')} goHome={() => go('home')} goPage={go} notice={notice} {...sharedPageProps} />
  }

  return <HomePage openPage={go} notice={notice} setNotice={showNotice} onSearch={searchMarket} featuredProducts={[...merchantProducts, ...defaultProducts]} cartCount={cart.length} setCart={setCart} onAddToCart={addToCart} pendingCartAdds={pendingCartAdds} {...sharedPageProps} />
}

export default App
