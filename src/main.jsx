import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ShoppingBag, Search, Heart, User, Menu, Camera, Upload, Plus, Minus,
  Trash2, ArrowRight, Star, Truck, ShieldCheck, Gift, Package,
  LayoutDashboard, ShoppingCart, Users, Boxes, BarChart3, Settings,
  LogOut, ChevronDown, CheckCircle2, Clock, MapPin, Phone, Mail,
  Sparkles, Image as ImageIcon, X, Download, Filter, Wallet,
  ClipboardList, Tag, Eye, EyeOff, RefreshCw, AlertCircle, ArrowUpRight,
  Printer, Layers, Award, FileText, Check
} from 'lucide-react';
import './style.css';
import { PhotoCustomizer, SavedPhotos } from './PhotoCustomizer.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import {
  getProducts, getOrders, createOrder, authenticate, createAccount,
  updateAccount, CATEGORIES, ORDER_STATUSES, getSettings
} from './db.js';

const LOGO = '/logo.png';
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

function App() {
  const [page, setPage] = useState('home');
  const [category, setCategory] = useState('All Products');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Featured');
  
  // Data State backed by DB
  const [products, setProducts] = useState(getProducts);
  const [orders, setOrders] = useState(getOrders);
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('om_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('om_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('om_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // App Settings
  const [settings] = useState(getSettings);

  // UI state
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customProduct, setCustomProduct] = useState(products[0]?.id || 'WL 01');
  const [sharedPhoto, setSharedPhoto] = useState(null);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'admin'
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  // Sync Cart, User, Wishlist to localStorage
  useEffect(() => {
    try { localStorage.setItem('om_cart', JSON.stringify(cart)); } catch (e) {}
  }, [cart]);
  useEffect(() => {
    try { localStorage.setItem('om_user', JSON.stringify(user)); } catch (e) {}
  }, [user]);
  useEffect(() => {
    try { localStorage.setItem('om_wishlist', JSON.stringify(wishlist)); } catch (e) {}
  }, [wishlist]);

  const notify = msg => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const navigate = p => {
    setSelectedProduct(null);
    setPage(p);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cart operations
  const addToCart = (product, extra = {}) => {
    const qty = extra.qty || 1;
    const item = {
      ...product,
      uid: 'item-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      qty,
      ...extra
    };
    const next = [...cart, item];
    setCart(next);
    notify(`Added ${qty} ${product.name} to your bag`);
    return true;
  };

  const removeFromCart = uid => {
    setCart(c => c.filter(item => item.uid !== uid));
    notify('Item removed from your bag');
  };

  const updateCartQty = (uid, delta) => {
    setCart(c => c.map(item => {
      if (item.uid !== uid) return item;
      const newQty = Math.max(1, item.qty + delta);
      return { ...item, qty: newQty };
    }));
  };

  const toggleWishlist = id => {
    setWishlist(w => {
      const exists = w.includes(id);
      const next = exists ? w.filter(x => x !== id) : [...w, id];
      notify(exists ? 'Removed from wishlist' : 'Saved to your wishlist');
      return next;
    });
  };

  const totalCartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return products
      .filter(p => {
        if (p.active === false) return false;
        const matchCat = category === 'All Products' || p.cat === category;
        const q = query.toLowerCase().trim();
        const matchQuery = !q || `${p.name} ${p.id} ${p.cat} ${p.desc || ''} ${p.specifications?.join(' ') || ''}`.toLowerCase().includes(q);
        return matchCat && matchQuery;
      })
      .sort((a, b) => {
        if (filter === 'Price: Low to High') return a.price - b.price;
        if (filter === 'Price: High to Low') return b.price - a.price;
        if (filter === 'Name: A-Z') return a.name.localeCompare(b.name);
        return 0; // Featured
      });
  }, [products, category, query, filter]);

  // Authentication Handlers
  const openAuthModal = (mode = 'login') => {
    setAuthMode(mode);
    setAuthError('');
    setShowPassword(false);
    setAuthModal(true);
  };

  const switchAuthMode = mode => {
    setAuthMode(mode);
    setAuthError('');
    setShowPassword(false);
  };

  const handleAuthSubmit = async e => {
    e.preventDefault();
    setAuthError('');
    const fd = new FormData(e.currentTarget);
    const email = fd.get('email').trim().toLowerCase();
    const password = fd.get('password');

    if (!email || !password) {
      setAuthError('Please enter both email address and password.');
      return;
    }

    if (authMode === 'admin') {
      try {
        const adminUser = await authenticate(email, password, 'admin');
        if (adminUser) {
          setUser(adminUser);
          setAuthModal(false);
          navigate('admin');
          notify('Welcome to OM PRINTS Admin Portal');
        } else {
          setAuthError('Invalid administrator email or password.');
          notify('Invalid administrator credentials');
        }
      } catch (err) {
        setAuthError(err.message);
        notify(err.message);
      }
    } else if (authMode === 'register') {
      const name = fd.get('name')?.trim();
      const phone = fd.get('phone')?.trim();
      if (!name) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (!/^[6-9]\d{9}$/.test((phone || '').replace(/\D/g, ''))) {
        setAuthError('Please enter a valid 10-digit Indian mobile number.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      try {
        const newAcc = await createAccount({ name, email, phone, password });
        setUser({ name: newAcc.name, email: newAcc.email, role: 'customer', phone: newAcc.phone });
        setAuthModal(false);
        notify(`Account created! Welcome, ${name.split(' ')[0]}`);
      } catch (err) {
        setAuthError(err.message);
        notify(err.message);
      }
    } else {
      // Unified Sign In (authenticates both Customer accounts and Admin accounts)
      try {
        const signedInUser = await authenticate(email, password);
        if (signedInUser) {
          setUser(signedInUser);
          setAuthModal(false);
          if (signedInUser.role === 'admin') {
            navigate('admin');
            notify('Welcome to OM PRINTS Admin Portal');
          } else {
            notify(`Welcome back, ${signedInUser.name.split(' ')[0]}!`);
          }
        } else {
          setAuthError('Invalid email or password. New customer? Switch to "Register" tab above.');
          notify('Invalid email or password');
        }
      } catch (err) {
        setAuthError(err.message);
        notify(err.message);
      }
    }
  };

  // Place Order Handler
  const handlePlaceOrder = e => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return notify('Please sign in or register to place your order.');
    }
    if (cart.length === 0) return notify('Your bag is empty.');

    const fd = new FormData(e.currentTarget);
    const phone = fd.get('phone').trim();
    const pin = fd.get('pin').trim();
    const address = fd.get('address').trim();
    const city = fd.get('city').trim();
    const method = fd.get('method');

    // Validation
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
      return notify('Please enter a valid 10-digit Indian mobile number.');
    }
    if (!/^\d{6}$/.test(pin)) {
      return notify('Please enter a valid 6-digit PIN code.');
    }
    if (!address || !city) {
      return notify('Please provide complete delivery address.');
    }

    const orderPayload = {
      customer: user.name,
      email: user.email,
      phone,
      address,
      city,
      pin,
      method,
      items: cart,
      total: cartSubtotal,
      shipping: 0,
      notes: fd.get('notes')?.trim() || ''
    };

    const newOrder = createOrder(orderPayload, user);
    setOrders(getOrders());
    setCart([]);
    setPlacedOrder(newOrder);
    navigate('success');
  };

  return (
    <>
      {/* Toast Notification */}
      {toast && (
        <div className="toast-notice">
          <CheckCircle2 size={18} color="#22d3ee" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Announcement Bar */}
      <div className="top-bar">
        <div className="top-bar-inner">
          <div className="announcement-text">
            <span className="pulse-badge" />
            <span>{settings.announcement}</span>
          </div>
          <div className="top-bar-contact">
            <a href={`tel:${settings.phone}`}>
              <Phone size={13} /> {settings.phone}
            </a>
            <span>•</span>
            <span>Electronic City, Bangalore</span>
          </div>
        </div>
      </div>

      {/* Header & Sticky Navigation */}
      <header className="navbar">
        <div className="navbar-inner">
          <button
            className="hamburger-btn"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="nav-brand" onClick={() => navigate('home')}>
            <div className="brand-logo-wrap">
              <img src={LOGO} alt="OM PRINTS Logo" />
            </div>
            <div className="brand-text-block">
              <span className="brand-name">OM <b>PRINTS</b></span>
              <span className="brand-tagline">PREMIUM PRINT STUDIO</span>
            </div>
          </div>

          <nav className={`nav-links ${mobileMenu ? 'open' : ''}`}>
            <button className={`nav-link-btn ${page === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
              Home
            </button>
            <button className={`nav-link-btn ${page === 'shop' && category === 'All Products' ? 'active' : ''}`} onClick={() => { setCategory('All Products'); navigate('shop'); }}>
              All Products
            </button>
            <button className={`nav-link-btn ${category === 'Business Cards' ? 'active' : ''}`} onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>
              Business Cards
            </button>
            <button className={`nav-link-btn ${category === 'Flex & Banners' ? 'active' : ''}`} onClick={() => { setCategory('Flex & Banners'); navigate('shop'); }}>
              Banners
            </button>
            <button className={`nav-link-btn ${category === 'Wall Frames' ? 'active' : ''}`} onClick={() => { setCategory('Wall Frames'); navigate('shop'); }}>
              MDF Frames
            </button>
            <button className={`nav-link-btn ${page === 'custom' ? 'active' : ''}`} onClick={() => navigate('custom')}>
              Custom Gifts <span className="badge-tag badge-new">New</span>
            </button>
            {user?.role === 'admin' && (
              <button className="nav-link-btn" onClick={() => navigate('admin')} style={{ color: '#ec4899', fontWeight: '800' }}>
                <LayoutDashboard size={14} /> Admin
              </button>
            )}
          </nav>

          <div className="nav-actions">
            <button className="action-icon-btn" onClick={() => navigate('shop')} aria-label="Search Catalog" title="Search">
              <Search size={18} />
            </button>
            <button
              className="action-icon-btn"
              onClick={() => {
                if (user) navigate(user.role === 'admin' ? 'admin' : 'account');
                else openAuthModal('login');
              }}
              aria-label="User Account"
              title={user ? user.name : 'Sign In'}
            >
              <User size={18} />
            </button>
            <button className="cart-pill-btn" onClick={() => navigate('cart')} aria-label="View Shopping Cart">
              <ShoppingBag size={18} />
              <span>Bag</span>
              <span className="badge-count" style={{ background: '#ffffff', color: '#1e1b85', minWidth: '22px', height: '22px', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: '13px', fontWeight: '800' }}>
                {totalCartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= PAGE: HOMEPAGE ================= */}
      {page === 'home' && (
        <main>
          {/* Hero Section */}
          <section className="hero-wrapper">
            <div className="hero-inner">
              <div className="hero-content">
                <div className="hero-tag">
                  <Sparkles size={14} /> PREMIUM COMMERCIAL &amp; GIFT PRINTING
                </div>
                <h1 className="hero-title">
                  Exceptional prints.<br />
                  <em>Crafted to impress.</em><br />
                  Delivered on time.
                </h1>
                <p className="hero-description">
                  Bangalore's trusted studio for precision business cards, architectural posters, heavy-duty outdoor flex banners, luxury packaging, and personalized MDF photo keepsakes.
                </p>
                <div className="hero-actions">
                  <button className="btn btn-lg btn-primary" onClick={() => navigate('shop')}>
                    Explore Print Services <ArrowRight size={18} />
                  </button>
                  <button className="btn btn-lg btn-outline" style={{ background: 'rgba(255,255,255,0.08)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }} onClick={() => navigate('custom')}>
                    <Camera size={18} /> Customize Gift Proof
                  </button>
                </div>
                <div className="hero-stats-row">
                  <div className="hero-stat-item">
                    <b>24-48 Hours</b>
                    <span>Express Dispatch</span>
                  </div>
                  <div className="hero-stat-item">
                    <b>50,000+</b>
                    <span>Prints Completed</span>
                  </div>
                  <div className="hero-stat-item">
                    <b>4.9 / 5.0 ★</b>
                    <span>Verified Customer Rating</span>
                  </div>
                </div>
              </div>

              {/* Hero Art Visual */}
              <div className="hero-visual-card">
                <div className="hero-art-backdrop" />
                <div className="hero-badge-floating">
                  <ShieldCheck size={16} color="#10b981" /> 100% Quality Guaranteed
                </div>
                <div className="hero-floating-card hfc-main">
                  <img src="/products/wl-01.webp" alt="MDF Wall Frame" />
                  <div className="hfc-title">Family Tree Memories Frame</div>
                  <div className="hfc-sub">Catalogue Ref: WL 01 · 17 × 20 in</div>
                </div>
                <div className="hero-floating-card hfc-secondary">
                  <img src="/products/biz-card.svg" alt="Velvet Business Cards" />
                  <div className="hfc-title">Velvet Metallic Foil Cards</div>
                  <div className="hfc-sub">450 GSM Luxury Stock</div>
                </div>
              </div>
            </div>
          </section>

          {/* Trust Strip */}
          <div className="trust-strip">
            <div className="trust-strip-inner">
              <div className="trust-item">
                <div className="trust-icon-box"><Printer size={20} /></div>
                <div className="trust-text">
                  <b>High-Precision Printing</b>
                  <p>State-of-the-art Roland &amp; Canon press</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Layers size={20} /></div>
                <div className="trust-text">
                  <b>Premium Substrates</b>
                  <p>Up to 450 GSM cards &amp; heavy star flex</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Truck size={20} /></div>
                <div className="trust-text">
                  <b>Doorstep Dispatch</b>
                  <p>Safely packed &amp; tracked across India</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Award size={20} /></div>
                <div className="trust-text">
                  <b>Prepress Proofing</b>
                  <p>Free artwork verification before printing</p>
                </div>
              </div>
            </div>
          </div>

          {/* Shop by Category Section */}
          <section className="section">
            <div className="section-header">
              <div>
                <span className="section-tag">COMPREHENSIVE CATALOGUE</span>
                <h2 className="section-title">Explore Printing Categories</h2>
                <p className="section-subtitle">Commercial collateral, corporate stationery, and custom handcrafted keepsakes.</p>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => navigate('shop')}>
                View All Categories <ArrowRight size={14} />
              </button>
            </div>
            <div className="categories-grid">
              {[
                { name: 'Business Cards', icon: '📇', desc: 'Velvet, Matte, Foil' },
                { name: 'Brochures & Flyers', icon: '📄', desc: 'Gloss, Bi-fold, Tri-fold' },
                { name: 'Flex & Banners', icon: '🎪', desc: 'Star flex, Vinyl, Standees' },
                { name: 'Posters & Large Format', icon: '🎨', desc: 'Archival 300 GSM' },
                { name: 'Packaging & Labels', icon: '📦', desc: 'Die-cut boxes, Roll labels' },
                { name: 'Corporate Stationery', icon: '✉️', desc: 'Letterheads, Envelopes' },
                { name: 'Invitation Cards', icon: '💌', desc: 'Royal gold foil suites' },
                { name: 'Wall Frames', icon: '🖼️', desc: 'MDF collages & portraits' },
                { name: 'Clocks', icon: '🕰️', desc: 'Custom photo timepieces' },
                { name: 'Table Frames', icon: '📸', desc: 'Desk & shelf keepsakes' },
                { name: 'Mugs & Bottles', icon: '☕', desc: 'Ceramic, magic, sippers' },
                { name: 'Keychains', icon: '🔑', desc: 'MDF & engraved metal' }
              ].map(catItem => (
                <button
                  key={catItem.name}
                  className="category-card"
                  onClick={() => { setCategory(catItem.name); navigate('shop'); }}
                >
                  <div className="category-icon">{catItem.icon}</div>
                  <b>{catItem.name}</b>
                  <span>{catItem.desc}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Customer Favourites Product Grid */}
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="section-header">
              <div>
                <span className="section-tag">POPULAR SELECTIONS</span>
                <h2 className="section-title">Customer Favourites</h2>
                <p className="section-subtitle">Top-rated items loved by corporate clients and families.</p>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => navigate('shop')}>
                Browse All Products <ArrowRight size={14} />
              </button>
            </div>
            <div className="products-grid">
              {products.slice(0, 8).map(prod => (
                <article className="product-card" key={prod.id}>
                  <div className="product-media-container" onClick={() => setSelectedProduct(prod)}>
                    <img src={prod.image} alt={prod.name} loading="lazy" />
                    {prod.tag && <span className="product-tag-pill">{prod.tag}</span>}
                    <button
                      className={`wishlist-btn ${wishlist.includes(prod.id) ? 'active' : ''}`}
                      onClick={e => { e.stopPropagation(); toggleWishlist(prod.id); }}
                      aria-label="Add to wishlist"
                    >
                      <Heart size={16} fill={wishlist.includes(prod.id) ? '#f43f5e' : 'none'} color={wishlist.includes(prod.id) ? '#f43f5e' : 'currentColor'} />
                    </button>
                  </div>
                  <div className="product-body">
                    <span className="product-category-meta">{prod.cat} · {prod.id}</span>
                    <h3 className="product-name" onClick={() => setSelectedProduct(prod)}>{prod.name}</h3>
                    <div className="product-spec-chip">
                      <Tag size={12} /> {prod.size || 'Standard Size'}
                    </div>
                    <div className="product-footer">
                      <div className="product-price-block">
                        <b>{money(prod.price)}</b>
                        <small>Inclusive of taxes</small>
                      </div>
                      <button className="btn-card-add" onClick={() => setSelectedProduct(prod)}>
                        <Plus size={14} /> Customize
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive Custom Gift Banner */}
          <div className="custom-cta-banner">
            <div className="cta-text-block">
              <span className="badge-tag badge-new" style={{ marginBottom: '14px', display: 'inline-block' }}>
                ONLINE PROOFING STUDIO
              </span>
              <h2>Have a photo or artwork in mind?<br /><em>Let's craft something memorable.</em></h2>
              <p>Upload your pictures, preview them directly in our precision frame slots, customize text inscriptions, and receive real-time proofs.</p>
              <button className="btn btn-lg btn-glow-cyan" onClick={() => navigate('custom')}>
                Start Customizing Now <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: SHOP ================= */}
      {page === 'shop' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span className="section-tag">CATALOGUE &amp; COMMERCIAL SERVICES</span>
            <h1 className="section-title">Premium Print Solutions</h1>
            <p className="section-subtitle">Search by product name, code, material, or filter by category.</p>
          </div>

          <div className="shop-layout">
            {/* Sidebar Categories */}
            <aside className="shop-sidebar">
              <div className="sidebar-title">
                <span>Categories</span>
                <Filter size={16} />
              </div>
              <div className="category-filter-list">
                {CATEGORIES.map(c => {
                  const count = c === 'All Products' ? products.length : products.filter(p => p.cat === c).length;
                  return (
                    <button
                      key={c}
                      className={`cat-filter-btn ${category === c ? 'active' : ''}`}
                      onClick={() => setCategory(c)}
                    >
                      <span>{c}</span>
                      <span>{count}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Products Area */}
            <div>
              <div className="shop-toolbar">
                <div className="search-input-wrap">
                  <Search size={16} />
                  <input
                    placeholder="Search by product name, ID, specifications..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '15px', color: '#475569', fontWeight: '500' }}>Showing <b>{filteredProducts.length}</b> items</span>
                  <select className="sort-select" value={filter} onChange={e => setFilter(e.target.value)}>
                    <option>Featured</option>
                    <option>Price: Low to High</option>
                    <option>Price: High to Low</option>
                    <option>Name: A-Z</option>
                  </select>
                </div>
              </div>

              <div className="products-grid">
                {filteredProducts.map(prod => (
                  <article className="product-card" key={prod.id}>
                    <div className="product-media-container" onClick={() => setSelectedProduct(prod)}>
                      <img src={prod.image} alt={prod.name} loading="lazy" />
                      {prod.tag && <span className="product-tag-pill">{prod.tag}</span>}
                      <button
                        className={`wishlist-btn ${wishlist.includes(prod.id) ? 'active' : ''}`}
                        onClick={e => { e.stopPropagation(); toggleWishlist(prod.id); }}
                        aria-label="Add to wishlist"
                      >
                        <Heart size={16} fill={wishlist.includes(prod.id) ? '#f43f5e' : 'none'} color={wishlist.includes(prod.id) ? '#f43f5e' : 'currentColor'} />
                      </button>
                    </div>
                    <div className="product-body">
                      <span className="product-category-meta">{prod.cat} · {prod.id}</span>
                      <h3 className="product-name" onClick={() => setSelectedProduct(prod)}>{prod.name}</h3>
                      <div className="product-spec-chip">
                        <Tag size={12} /> {prod.size || 'Standard Size'}
                      </div>
                      <div className="product-footer">
                        <div className="product-price-block">
                          <b>{money(prod.price)}</b>
                          <small>Base Price</small>
                        </div>
                        <button className="btn-card-add" onClick={() => setSelectedProduct(prod)}>
                          <Plus size={14} /> Customize
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: '16px', border: '1.5px dashed #cbd5e1' }}>
                  <Package size={48} color="#94a3b8" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '8px' }}>No products match your search</h3>
                  <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>Try resetting your search query or selecting "All Products".</p>
                  <button className="btn btn-outline" onClick={() => { setCategory('All Products'); setQuery(''); }}>
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: CUSTOM GIFTS STUDIO ================= */}
      {page === 'custom' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">INTERACTIVE PROOF STUDIO</span>
            <h1 className="section-title">Design Your Custom Keepsake</h1>
            <p className="section-subtitle">Pick a product, upload personal photos, add inscriptions, and review proofs before ordering.</p>
          </div>

          <div style={{ maxWidth: '1000px', margin: '0 auto', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>Select Product to Customize</label>
              <select
                className="form-control"
                style={{ fontSize: '14px', fontWeight: '600' }}
                value={customProduct}
                onChange={e => setCustomProduct(e.target.value)}
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.id}) - {money(p.price)}</option>
                ))}
              </select>
            </div>

            <PhotoCustomizer
              key={customProduct}
              product={products.find(p => p.id === customProduct) || products[0]}
              onAdd={addToCart}
              onDone={() => navigate('cart')}
              sharedPhoto={sharedPhoto}
              onSharedPhotoChange={setSharedPhoto}
            />
          </div>
        </main>
      )}

      {/* ================= PAGE: CART ================= */}
      {page === 'cart' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">YOUR SELECTION</span>
            <h1 className="section-title">Shopping Bag</h1>
            <p className="section-subtitle">Review your customized prints and quantities before checkout.</p>
          </div>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 20px', background: '#ffffff', borderRadius: '16px', border: '1.5px dashed #cbd5e1', maxWidth: '600px', margin: '0 auto' }}>
              <ShoppingBag size={52} color="#94a3b8" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>Your bag is currently empty</h3>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>Explore our commercial collateral and customized frames to start crafting.</p>
              <button className="btn btn-primary" onClick={() => navigate('shop')}>
                Explore Products <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items-container">
                {cart.map(item => (
                  <div className="cart-item-row" key={item.uid}>
                    <img className="cart-item-thumb" src={item.image} alt={item.name} />
                    <div className="cart-item-info">
                      <b>{item.name}</b>
                      <span>Code: {item.id} · Size: {item.size}</span>
                      {item.personalName && <span>Customization: <b>"{item.personalName}"</b></span>}
                      {item.photos?.length > 0 && (
                        <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600', marginTop: '4px' }}>
                          <CheckCircle2 size={13} /> {item.photos.length} photo(s) attached
                        </span>
                      )}
                      <button
                        onClick={() => removeFromCart(item.uid)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#ef4444', fontSize: '13.5px', marginTop: '10px', fontWeight: '700' }}
                      >
                        <Trash2 size={15} /> Remove
                      </button>
                    </div>
                    <div className="cart-qty-ctrl">
                      <button onClick={() => updateCartQty(item.uid, -1)}><Minus size={14} /></button>
                      <b>{item.qty}</b>
                      <button onClick={() => updateCartQty(item.uid, 1)}><Plus size={14} /></button>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <b style={{ fontSize: '18px' }}>{money(item.price * item.qty)}</b>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <aside className="order-summary-card">
                <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '18px' }}>Order Summary</h3>
                <div className="summary-row">
                  <span>Subtotal ({totalCartCount} items)</span>
                  <b>{money(cartSubtotal)}</b>
                </div>
                <div className="summary-row">
                  <span>Standard Shipping</span>
                  <b style={{ color: '#10b981' }}>FREE</b>
                </div>
                <div className="summary-row">
                  <span>Taxes (GST)</span>
                  <span>Included</span>
                </div>
                <div className="summary-row total-row">
                  <span>Estimated Total</span>
                  <b>{money(cartSubtotal)}</b>
                </div>

                <button className="btn btn-primary btn-full btn-lg" style={{ marginTop: '24px' }} onClick={() => navigate('checkout')}>
                  Proceed to Checkout <ArrowRight size={18} />
                </button>
                <small style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#64748b', fontSize: '13px', marginTop: '16px' }}>
                  <ShieldCheck size={16} color="#10b981" /> 256-Bit SSL Encrypted Checkout
                </small>
              </aside>
            </div>
          )}
        </main>
      )}

      {/* ================= PAGE: CHECKOUT ================= */}
      {page === 'checkout' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">FINAL STEP</span>
            <h1 className="section-title">Delivery &amp; Payment Details</h1>
            <p className="section-subtitle">Tell us where to send your order. Our team will verify and dispatch promptly.</p>
          </div>

          <form onSubmit={handlePlaceOrder} style={{ maxWidth: '980px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>
            <div style={{ background: '#ffffff', padding: '28px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '18px', color: '#0f172a' }}>Delivery Address</h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label>Full Recipient Name</label>
                  <input className="form-control" name="name" defaultValue={user?.name || ''} required />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Mobile Number (10 Digits)</label>
                    <input className="form-control" name="phone" defaultValue={user?.phone || ''} placeholder="e.g. 9876543210" required />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input className="form-control" name="email" value={user?.email || ''} readOnly style={{ background: '#f8fafc' }} />
                  </div>
                </div>

                <div className="form-group">
                  <label>Full Delivery Address (Street / Flat / Colony)</label>
                  <textarea className="form-control" name="address" defaultValue={user?.address || ''} placeholder="House/Flat number, building name, street area..." required rows="2" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>City / Town</label>
                    <input className="form-control" name="city" defaultValue={user?.city || 'Bengaluru'} required />
                  </div>
                  <div className="form-group">
                    <label>6-Digit PIN Code</label>
                    <input className="form-control" name="pin" defaultValue={user?.pincode || '560100'} required maxLength="6" />
                  </div>
                </div>

                <div className="form-group">
                  <label>Special Instructions / Landmark (optional)</label>
                  <input className="form-control" name="notes" placeholder="e.g. Near sunshine school, call before delivery" />
                </div>

                <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '22px 0 14px', color: '#0f172a' }}>Payment Preference</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: '2px solid #cbd5e1', borderRadius: '12px', cursor: 'pointer' }}>
                  <input type="radio" name="method" value="UPI / Online payment" defaultChecked style={{ accentColor: '#4f46e5', width: '18px', height: '18px' }} />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: '15.5px', display: 'block' }}>UPI / Online Payment (Google Pay / PhonePe / QR)</b>
                    <small style={{ color: '#64748b', fontSize: '13.5px' }}>Fastest processing. Receive official invoice &amp; receipt instantly.</small>
                  </div>
                  <Wallet size={22} color="#4f46e5" />
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: '2px solid #cbd5e1', borderRadius: '12px', cursor: 'pointer', marginTop: '8px' }}>
                  <input type="radio" name="method" value="Cash on Delivery" style={{ accentColor: '#4f46e5', width: '18px', height: '18px' }} />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: '15.5px', display: 'block' }}>Cash on Delivery / Workshop Counter Pay</b>
                    <small style={{ color: '#64748b', fontSize: '13.5px' }}>Pay upon inspection at delivery or store pickup.</small>
                  </div>
                  <Package size={22} color="#06b6d4" />
                </label>

                <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: '24px' }}>
                  Confirm &amp; Place Order ({money(cartSubtotal)}) <ArrowRight size={18} />
                </button>
              </div>
            </div>

            {/* Sidebar Cart Brief */}
            <aside className="order-summary-card">
              <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '18px' }}>Items in Order ({totalCartCount})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '22px' }}>
                {cart.map(item => (
                  <div key={item.uid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                    <div>
                      <b>{item.name}</b>
                      <small style={{ display: 'block', color: '#64748b', fontSize: '13px' }}>Qty: {item.qty} × {money(item.price)}</small>
                    </div>
                    <b>{money(item.price * item.qty)}</b>
                  </div>
                ))}
              </div>
              <div className="summary-row total-row">
                <span>Total Due</span>
                <b>{money(cartSubtotal)}</b>
              </div>
            </aside>
          </form>
        </main>
      )}

      {/* ================= PAGE: SUCCESS & TRACKING ================= */}
      {page === 'success' && placedOrder && (
        <main className="section">
          <div className="order-success-hero">
            <div className="success-badge-icon">
              <CheckCircle2 size={40} />
            </div>
            <span className="section-tag" style={{ color: '#10b981' }}>ORDER CONFIRMED</span>
            <h1 className="section-title">Thank you, {user?.name?.split(' ')[0]}!</h1>
            <p className="section-subtitle">
              Your order has been recorded in our production system under Reference ID: <b>{placedOrder.id}</b>.
            </p>

            {/* Interactive Timeline */}
            <div className="tracking-timeline">
              {['Placed', 'Confirmed', 'In Production', 'Ready to Dispatch', 'Delivered'].map((step, idx) => (
                <div className="timeline-step" key={step}>
                  <div className={`step-circle ${idx === 0 ? 'active' : ''}`}>
                    {idx + 1}
                  </div>
                  <span className="step-label">{step}</span>
                </div>
              ))}
            </div>

            <div style={{ background: '#f8fafc', border: '2px dashed #cbd5e1', borderRadius: '14px', padding: '24px', textAlign: 'left', margin: '28px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                <span style={{ fontSize: '14.5px', color: '#64748b' }}>Order Reference:</span>
                <b style={{ color: '#4f46e5', fontSize: '16px' }}>{placedOrder.id}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                <span style={{ fontSize: '14.5px', color: '#64748b' }}>Amount Paid / Due:</span>
                <b style={{ fontSize: '16px' }}>{money(placedOrder.total)}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '14.5px', color: '#64748b' }}>Delivery To:</span>
                <span style={{ fontSize: '14.5px', fontWeight: '500' }}>{placedOrder.address}, {placedOrder.city}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => navigate('account')}>
                View in Account Orders <ArrowRight size={16} />
              </button>
              <button className="btn btn-outline" onClick={() => navigate('shop')}>
                Continue Shopping
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: CUSTOMER ACCOUNT ================= */}
      {page === 'account' && user && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">CUSTOMER PORTAL</span>
            <h1 className="section-title">Hello, {user.name}</h1>
            <p className="section-subtitle">Manage your contact profile and track current &amp; past printing orders.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
            {/* Profile Card */}
            <div style={{ background: '#ffffff', padding: '28px', borderRadius: '16px', border: '1.5px solid #e2e8f0', height: 'fit-content' }}>
              <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #4f46e5, #06b6d4)', display: 'grid', placeItems: 'center', color: '#ffffff', fontSize: '28px', fontWeight: '800', margin: '0 auto 16px' }}>
                {user.name[0]?.toUpperCase()}
              </div>
              <h3 style={{ textAlign: 'center', fontSize: '20px', fontWeight: '800' }}>{user.name}</h3>
              <p style={{ textAlign: 'center', fontSize: '14px', color: '#64748b', marginBottom: '22px' }}>{user.email}</p>

              <div style={{ borderTop: '1.5px solid #f1f5f9', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '14.5px' }}>
                  <span style={{ color: '#64748b' }}>Phone:</span> <b>{user.phone || 'Not provided'}</b>
                </div>
                <div style={{ fontSize: '14.5px' }}>
                  <span style={{ color: '#64748b' }}>Address:</span> <span>{user.address ? `${user.address}, ${user.city || ''}` : 'Not set'}</span>
                </div>
              </div>

              <button
                className="btn btn-outline btn-full"
                style={{ marginTop: '24px', color: '#ef4444' }}
                onClick={() => { setUser(null); navigate('home'); notify('Signed out successfully'); }}
              >
                <LogOut size={16} /> Sign Out
              </button>
            </div>

            {/* Orders History */}
            <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '18px' }}>Your Printing Orders</h3>

              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.filter(o => o.email?.toLowerCase() === user.email?.toLowerCase()).map(order => (
                      <tr key={order.id}>
                        <td><b style={{ color: '#4f46e5' }}>{order.id}</b></td>
                        <td>{new Date(order.date).toLocaleDateString('en-IN')}</td>
                        <td>
                          <b>{order.items?.length || 0} product(s)</b>
                          <details style={{ marginTop: '4px', cursor: 'pointer' }}>
                            <summary style={{ fontSize: '11px', color: '#6366f1' }}>View details</summary>
                            <div style={{ padding: '8px 0', fontSize: '12px' }}>
                              {order.items?.map((it, idx) => (
                                <div key={idx}>
                                  • {it.name} × {it.qty} {it.personalName ? `("${it.personalName}")` : ''}
                                </div>
                              ))}
                            </div>
                          </details>
                        </td>
                        <td><b>{money(order.total)}</b></td>
                        <td>
                          <span className={`status-pill status-${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {orders.filter(o => o.email?.toLowerCase() === user.email?.toLowerCase()).length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          You have not placed any orders yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: ADMIN DASHBOARD ================= */}
      {page === 'admin' && user?.role === 'admin' && (
        <AdminDashboard
          go={navigate}
          onSignOut={() => { setUser(null); navigate('home'); notify('Signed out from Admin Portal'); }}
          actor={user}
        />
      )}

      {/* ================= FOOTER ================= */}
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <b>OM PRINTS</b>
            <p>
              Premium printing studio offering precision commercial marketing materials, corporate stationery suites, large format flex and architectural signage, and custom handcrafted personalized photo gifts.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <span style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', borderRadius: '20px', fontSize: '11px' }}>ISO 9001 Compliant Quality</span>
              <span style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.08)', borderRadius: '20px', fontSize: '11px' }}>Eco-Solvent Inks</span>
            </div>
          </div>

          <div className="footer-col">
            <h4>Commercial Print</h4>
            <ul>
              <li><button onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>Business Cards</button></li>
              <li><button onClick={() => { setCategory('Brochures & Flyers'); navigate('shop'); }}>Brochures &amp; Flyers</button></li>
              <li><button onClick={() => { setCategory('Flex & Banners'); navigate('shop'); }}>Outdoor Flex Banners</button></li>
              <li><button onClick={() => { setCategory('Posters & Large Format'); navigate('shop'); }}>Fine Art Posters</button></li>
              <li><button onClick={() => { setCategory('Packaging & Labels'); navigate('shop'); }}>Custom Packaging Boxes</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Personalized Gifts</h4>
            <ul>
              <li><button onClick={() => { setCategory('Wall Frames'); navigate('shop'); }}>MDF Wall Frames</button></li>
              <li><button onClick={() => { setCategory('Clocks'); navigate('shop'); }}>Photo Wall Clocks</button></li>
              <li><button onClick={() => { setCategory('Mugs & Bottles'); navigate('shop'); }}>Ceramic &amp; Magic Mugs</button></li>
              <li><button onClick={() => { setCategory('Keychains'); navigate('shop'); }}>Custom Keychains</button></li>
              <li><button onClick={() => navigate('custom')}>Photo Proof Customizer</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Workshop &amp; Studio</h4>
            <p style={{ fontSize: '12px', lineHeight: '1.7', color: '#94a3b8', marginBottom: '12px' }}>
              Sy.No.119/3, Beside Sunshine Smart Kids School,<br />
              Doddathoguru, Electronic City Phase-1,<br />
              Bangalore – 560100, Karnataka, India
            </p>
            <p style={{ fontSize: '13px', color: '#ffffff', fontWeight: '700' }}>
              <Phone size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
              +91 96869 99333
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 OM PRINTS. All rights reserved. Crafted for excellence.</span>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span style={{ cursor: 'pointer' }} onClick={() => notify('OM PRINTS guarantees 100% satisfaction on print calibration.')}>Privacy &amp; Terms</span>
            <span style={{ cursor: 'pointer' }} onClick={() => notify('GST invoices generated automatically upon order fulfillment.')}>GST Policy</span>
            <span style={{ cursor: 'pointer' }} onClick={() => openAuthModal('admin')}>Admin Portal</span>
          </div>
        </div>
      </footer>

      {/* ================= MODAL: AUTHENTICATION (SIGN IN / REGISTER / ADMIN) ================= */}
      {authModal && (
        <div className="modal-overlay" onClick={() => setAuthModal(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setAuthModal(false)} aria-label="Close"><X size={18} /></button>

            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div className="brand-logo-wrap" style={{ margin: '0 auto 12px', width: '56px', height: '56px' }}>
                <img src={LOGO} alt="OM PRINTS" />
              </div>
              <span className="section-tag" style={{ letterSpacing: '2px' }}>
                {authMode === 'admin' ? 'ADMINISTRATOR PORTAL' : authMode === 'register' ? 'NEW CUSTOMER REGISTRATION' : 'OM PRINTS ACCOUNT'}
              </span>
              <h2 style={{ fontSize: '26px', fontWeight: '800', marginTop: '4px', color: '#0f172a' }}>
                {authMode === 'admin' ? 'Store Control Access' : authMode === 'register' ? 'Create Your Account' : 'Welcome Back'}
              </h2>
            </div>

            {/* Segmented Mode Tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', background: '#f1f5f9', padding: '5px', borderRadius: '12px', marginBottom: '20px' }}>
              {[
                ['login', 'Sign In'],
                ['register', 'Register'],
                ['admin', 'Admin Portal']
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchAuthMode(mode)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: '700',
                    background: authMode === mode ? '#ffffff' : 'transparent',
                    color: authMode === mode ? '#4f46e5' : '#475569',
                    boxShadow: authMode === mode ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none'
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {authError && (
              <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#fef2f2', border: '1.5px solid #fecaca', color: '#b91c1c', padding: '12px 14px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{authError}</span>
              </div>
            )}

            <form key={authMode} onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {authMode === 'register' && (
                <>
                  <div className="form-group">
                    <label>Full Name</label>
                    <input className="form-control" name="name" placeholder="e.g. Ramesh Kumar" required />
                  </div>
                  <div className="form-group">
                    <label>Mobile Number (10 Digits)</label>
                    <input className="form-control" name="phone" placeholder="e.g. 9686999333" required />
                  </div>
                </>
              )}

              <div className="form-group">
                <label>Email Address</label>
                <input
                  className="form-control"
                  type="email"
                  name="email"
                  placeholder={authMode === 'admin' ? 'admin@omprints.in' : 'you@example.com'}
                  defaultValue={authMode === 'admin' ? 'admin@omprints.in' : ''}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="form-control"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter password"
                    style={{ paddingRight: '46px' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', display: 'grid', placeItems: 'center', padding: '4px' }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" style={{ marginTop: '6px' }}>
                {authMode === 'register' ? 'Create Account' : authMode === 'admin' ? 'Authorize & Enter' : 'Sign In'}
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: PRODUCT DETAIL & QUICK CUSTOMIZE ================= */}
      {selectedProduct && (
        <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="modal-content wide" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSelectedProduct(null)}><X size={18} /></button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
              <div>
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  style={{ width: '100%', height: '360px', objectFit: 'contain', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px' }}
                />
                {selectedProduct.specifications && (
                  <div style={{ marginTop: '16px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '1.5px solid #e2e8f0' }}>
                    <b style={{ fontSize: '14px', display: 'block', marginBottom: '10px', color: '#0f172a' }}>Product Specifications:</b>
                    <ul style={{ paddingLeft: '18px', fontSize: '14px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {selectedProduct.specifications.map((spec, i) => (
                        <li key={i}>{spec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <span className="section-tag">{selectedProduct.cat} · Code: {selectedProduct.id}</span>
                <h2 style={{ fontSize: '28px', fontWeight: '800', margin: '8px 0 14px', color: '#0f172a' }}>{selectedProduct.name}</h2>
                <div style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', marginBottom: '16px' }}>
                  {money(selectedProduct.price)}
                </div>
                <p style={{ fontSize: '15px', lineHeight: '1.75', color: '#475569', marginBottom: '22px' }}>
                  {selectedProduct.desc}
                </p>

                <div style={{ padding: '18px', background: '#eef2ff', borderRadius: '12px', marginBottom: '22px' }}>
                  <b style={{ fontSize: '15px', color: '#4338ca', display: 'block', marginBottom: '6px' }}>
                    ✨ Personalization &amp; Custom Proofing Available
                  </b>
                  <p style={{ fontSize: '13.5px', color: '#4f46e5', margin: 0 }}>
                    Click below to open our interactive canvas proof tool, upload photos, and arrange placement.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button
                    className="btn btn-primary btn-full btn-lg"
                    onClick={() => {
                      setCustomProduct(selectedProduct.id);
                      setSelectedProduct(null);
                      navigate('custom');
                    }}
                  >
                    <Camera size={18} /> Open Photo Proof Customizer
                  </button>
                  <button
                    className="btn btn-outline btn-full"
                    onClick={() => {
                      addToCart(selectedProduct, { qty: 1 });
                      setSelectedProduct(null);
                    }}
                  >
                    <Plus size={16} /> Add to Bag Directly (Standard Print)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
