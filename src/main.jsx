import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ShoppingCart, Search, Heart, User, Menu, Camera, Plus, Minus,
  Trash2, ArrowRight, Truck, ShieldCheck, Package,
  LayoutDashboard, LogOut, CheckCircle2, Phone, Sparkles, X, Filter,
  Wallet, Tag, Eye, EyeOff, AlertCircle, Printer, Layers, Award,
  Bell, MessageCircle, Instagram, Edit3, Ruler, PlayCircle,
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Star,
  FileText, RotateCcw, ThumbsUp, ThumbsDown
} from 'lucide-react';
import './style.css';
import { PhotoCustomizer, SavedPhotos } from './PhotoCustomizer.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import BrandLogo from './BrandLogo.jsx';
import AiAssistantWidget from './AiAssistantWidget.jsx';
import {
  getProducts, getOrders, createOrder, authenticate, createAccount,
  reviseOrderSample, getNotificationsForCustomer, markNotificationRead,
  markAllNotificationsRead, CATEGORIES, getSettings, formatDimensionsDisplay,
  calculateOrderPricing, validateCoupon, respondToDesignProof,
  getQuotations, createQuotationRequest, respondToQuotation
} from './db.js';

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

function LazyPromoVideo({ src, poster, title, badge, subtitle, onAction, actionLabel }) {
  const containerRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '150px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <article className="video-showcase-card" ref={containerRef}>
      <div className="video-player-wrap">
        {shouldLoad ? (
          <video
            src={src}
            poster={poster}
            controls
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={title}
          />
        ) : (
          <img
            src={poster}
            alt={title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
      </div>
      <div className="video-card-body">
        <div>
          <span className="section-tag" style={{ marginBottom: '4px' }}>{badge}</span>
          <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>{title}</h3>
          <p style={{ fontSize: '14px', color: '#475569', marginTop: '4px' }}>{subtitle}</p>
        </div>
        <button className="btn btn-sm btn-primary" onClick={onAction}>
          <PlayCircle size={16} /> {actionLabel}
        </button>
      </div>
    </article>
  );
}

/**
 * Horizontal scrollable product carousel shelf with left/right navigation arrows,
 * matching clean card styling (image, badge, title, "from ₹...", "Min.Qty : ...").
 */
function ProductCarouselShelf({
  eyebrow,
  title,
  subtitle,
  items,
  wishlist,
  onToggleWishlist,
  onSelectProduct,
  onSeeAll
}) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const syncScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);
    return () => window.removeEventListener('resize', syncScrollState);
  }, [items.length]);

  const scrollShelf = direction => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (!items || items.length === 0) return null;

  return (
    <section className="section shelf-section">
      <div className="shelf-header">
        <div>
          <span className="section-tag">{eyebrow}</span>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
        </div>
        <button className="shelf-see-all" onClick={onSeeAll}>
          See all <ArrowRight size={15} />
        </button>
      </div>

      <div className="carousel-outer">
        {canPrev && (
          <button
            type="button"
            className="carousel-arrow-btn prev"
            onClick={() => scrollShelf(-1)}
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft size={20} />
          </button>
        )}

        <div className="carousel-track" ref={trackRef} onScroll={syncScrollState}>
          {items.map(prod => {
            const isBestseller = String(prod.tag || '').toLowerCase() === 'bestseller';
            return (
              <article
                className="carousel-card"
                key={prod.id}
                onClick={() => onSelectProduct(prod)}
              >
                <div className="carousel-card-media">
                  <img src={prod.image} alt={prod.name} loading="lazy" />
                  {prod.tag && (
                    <span className={`carousel-tag-pill ${isBestseller ? 'bestseller' : ''}`}>
                      {prod.tag}
                    </span>
                  )}
                  <button
                    type="button"
                    className={`wishlist-btn ${wishlist.includes(prod.id) ? 'active' : ''}`}
                    style={{ width: '32px', height: '32px', top: '10px', right: '10px' }}
                    onClick={e => {
                      e.stopPropagation();
                      onToggleWishlist(prod.id);
                    }}
                    aria-label="Add to wishlist"
                  >
                    <Heart
                      size={14}
                      fill={wishlist.includes(prod.id) ? '#f43f5e' : 'none'}
                      color={wishlist.includes(prod.id) ? '#f43f5e' : 'currentColor'}
                    />
                  </button>
                </div>

                <div className="carousel-card-body">
                  <h3 className="carousel-card-title">{prod.name}</h3>
                  <div className="carousel-card-price">from {money(prod.price)}</div>
                  <div className="carousel-card-minqty">Min.Qty : {prod.minQty || 1}</div>
                </div>
              </article>
            );
          })}
        </div>

        {canNext && (
          <button
            type="button"
            className="carousel-arrow-btn next"
            onClick={() => scrollShelf(1)}
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </section>
  );
}

const COMPLEMENTARY_CATEGORIES = {
  'Wall Frames': ['Acrylic Frames', 'Table Frames', 'Photo Gifts', 'Clocks'],
  'Acrylic Frames': ['Wall Frames', 'Table Frames', 'Photo Gifts', 'Trophies'],
  'Table Frames': ['Wall Frames', 'Acrylic Frames', 'Mugs & Bottles', 'Photo Gifts'],
  'Clocks': ['Wall Frames', 'Table Frames', 'Photo Gifts', 'Acrylic Frames'],
  'Mugs & Bottles': ['Keychains', 'Photo Gifts', 'Table Frames', 'Acrylic Frames'],
  'Keychains': ['Mugs & Bottles', 'Photo Gifts', 'Table Frames'],
  'Trophies': ['Acrylic Frames', 'Corporate Stationery', 'Photo Gifts'],
  'Photo Gifts': ['Table Frames', 'Acrylic Frames', 'Mugs & Bottles', 'Wall Frames'],
  'Sunboard Cutouts': ['Flex & Banners', 'Posters & Large Format', 'Business Cards'],
  'Business Cards': ['Corporate Stationery', 'Brochures & Flyers', 'Sunboard Cutouts', 'Packaging & Labels'],
  'Brochures & Flyers': ['Business Cards', 'Corporate Stationery', 'Posters & Large Format'],
  'Flex & Banners': ['Sunboard Cutouts', 'Posters & Large Format', 'Brochures & Flyers'],
  'Posters & Large Format': ['Wall Frames', 'Acrylic Frames', 'Sunboard Cutouts'],
  'Packaging & Labels': ['Business Cards', 'Corporate Stationery', 'Brochures & Flyers'],
  'Corporate Stationery': ['Business Cards', 'Brochures & Flyers', 'Trophies']
};

function getRelatedProducts(seedItems, allProducts, limit = 4) {
  const seeds = (Array.isArray(seedItems) ? seedItems : [seedItems]).filter(Boolean);
  const excludeIds = new Set(seeds.map(s => s.id));
  const seedCategories = new Set(seeds.map(s => s.cat));
  const preferredCrossCats = new Set(
    seeds.flatMap(s => COMPLEMENTARY_CATEGORIES[s.cat] || [])
  );

  const candidates = (allProducts || []).filter(
    p => p && p.active !== false && !excludeIds.has(p.id)
  );

  const scored = candidates.map(cand => {
    let score = 0;
    if (seedCategories.has(cand.cat)) score += 100;
    if (preferredCrossCats.has(cand.cat)) score += 55;
    if (cand.tag === 'Bestseller') score += 15;
    else if (cand.tag === 'Popular' || cand.tag === 'New') score += 10;
    if (cand.customizable) score += 5;
    return { cand, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(entry => entry.cand);
}

function getProductGalleryImages(product, allProducts) {
  if (!product) return [];
  const list = [{ src: product.image, label: `${product.name} — Front View` }];
  if (Array.isArray(product.gallery)) {
    product.gallery.forEach((src, i) => {
      if (src && !list.some(item => item.src === src)) {
        list.push({ src, label: `${product.name} — View ${i + 2}` });
      }
    });
  }
  const sameCatSamples = (allProducts || [])
    .filter(p => p.active !== false && p.id !== product.id && p.cat === product.cat && p.image)
    .slice(0, 3);
  sameCatSamples.forEach(p => {
    if (!list.some(item => item.src === p.image)) {
      list.push({ src: p.image, label: `${p.name} (${p.size})` });
    }
  });
  return list;
}

function ProductGalleryLightbox({ productName, images, activeIndex, onSelectIndex, onClose }) {
  const [zoom, setZoom] = useState(1);
  if (!images || images.length === 0) return null;
  const current = images[activeIndex] || images[0];

  return (
    <div className="modal-overlay" style={{ zIndex: 120 }} onClick={onClose}>
      <div className="lightbox-modal" onClick={e => e.stopPropagation()}>
        <div className="lightbox-topbar">
          <span className="lightbox-tab">IMAGES</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="action-icon-btn"
              style={{ width: '34px', height: '34px' }}
              onClick={() => setZoom(z => Math.min(2, Number((z + 0.35).toFixed(2))))}
              aria-label="Zoom in"
              title="Zoom In"
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="action-icon-btn"
              style={{ width: '34px', height: '34px' }}
              onClick={() => setZoom(z => Math.max(1, Number((z - 0.35).toFixed(2))))}
              aria-label="Zoom out"
              title="Zoom Out"
            >
              <ZoomOut size={16} />
            </button>
            <button
              type="button"
              className="action-icon-btn"
              style={{ width: '34px', height: '34px' }}
              onClick={onClose}
              aria-label="Close image viewer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="lightbox-body">
          <div className="lightbox-stage">
            <img
              src={current.src}
              alt={current.label || productName}
              style={{ transform: `scale(${zoom})` }}
            />
          </div>
          <aside className="lightbox-sidebar">
            <div>
              <b style={{ fontSize: '15px', color: '#0f172a', display: 'block' }}>{productName}</b>
              <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                Image {activeIndex + 1} of {images.length}
              </span>
            </div>
            <div className="lightbox-thumb-grid">
              {images.map((img, idx) => (
                <button
                  key={`${img.src}-${idx}`}
                  type="button"
                  className={`pdp-thumb-btn ${idx === activeIndex ? 'active' : ''}`}
                  style={{ width: '100%', height: '66px' }}
                  onClick={() => {
                    onSelectIndex(idx);
                    setZoom(1);
                  }}
                >
                  <img src={img.src} alt={img.label || `View ${idx + 1}`} />
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function RecommendedProductsSection({ title, subtitle, items, onSelectProduct }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="similar-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: 0 }}>{title}</h3>
          {subtitle && <p style={{ fontSize: '13.5px', color: '#475569', marginTop: '4px', marginBottom: 0 }}>{subtitle}</p>}
        </div>
      </div>
      <div className="similar-grid">
        {items.map(rec => (
          <article
            key={rec.id}
            className="similar-card"
            onClick={() => onSelectProduct(rec)}
          >
            <div className="similar-card-media">
              <img src={rec.image} alt={rec.name} loading="lazy" />
              <span className="similar-dispatch-pill">
                {rec.tag || '48h Dispatch'}
              </span>
            </div>
            <div className="similar-card-body">
              <b>{rec.name}</b>
              <span>{money(rec.price)} for {rec.minQty || 1} {rec.minQty > 1 ? 'units' : 'piece'}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ProductOrderModal({
  product,
  allProducts,
  onClose,
  onSelectProduct,
  onAdd,
  sharedPhoto,
  onSharedPhotoChange,
  ownerEmail,
  whatsappNumber
}) {
  const modalRef = useRef(null);
  const gallery = useMemo(() => getProductGalleryImages(product, allProducts), [product, allProducts]);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pincode, setPincode] = useState('');
  const similarItems = useMemo(() => getRelatedProducts([product], allProducts, 4), [product, allProducts]);

  useEffect(() => {
    setActiveImgIdx(0);
    setLightboxOpen(false);
    if (modalRef.current) modalRef.current.scrollTop = 0;
  }, [product.id]);

  const pinClean = pincode.replace(/\D/g, '').slice(0, 6);
  const pinStatus =
    pinClean.length === 6
      ? pinClean.startsWith('560')
        ? { ok: true, text: `PIN ${pinClean} (Bengaluru): Eligible for 24–48 hr Express Delivery & Workshop Pickup.` }
        : { ok: true, text: `PIN ${pinClean}: Tracked courier delivery across India in 3–5 business days.` }
      : pinClean.length > 0
      ? { ok: false, text: 'Enter a valid 6-digit PIN code to estimate delivery.' }
      : null;

  const bullets = [
    ...(Array.isArray(product.specifications) ? product.specifications : []),
    `Available Dimensions: ${formatDimensionsDisplay(product.size, product.sizeCm)}`,
    'Supports Portrait, Landscape & Square photo orientation',
    `Order from as low as ${product.minQty || 1} ${product.minQty > 1 ? 'units' : 'unit'}`
  ].slice(0, 5);

  const activePhoto = gallery[activeImgIdx] || gallery[0];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wide" ref={modalRef} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>

        {/* Top Product Showcase: Gallery + Highlights + Pincode Delivery Check */}
        <div className="pdp-overview-grid">
          <div>
            <div
              className="pdp-gallery-main"
              onClick={() => setLightboxOpen(true)}
              title="Click to inspect high-resolution product images"
            >
              <img src={activePhoto?.src || product.image} alt={product.name} />
              <span className="pdp-zoom-hint">
                <ZoomIn size={14} /> Click to Zoom
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="pdp-thumb-strip">
                {gallery.map((item, idx) => (
                  <button
                    key={`${item.src}-${idx}`}
                    type="button"
                    className={`pdp-thumb-btn ${idx === activeImgIdx ? 'active' : ''}`}
                    onClick={() => setActiveImgIdx(idx)}
                  >
                    <img src={item.src} alt={item.label} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span className="section-tag" style={{ margin: 0 }}>{product.cat} · {product.id}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                <Star size={14} fill="#f59e0b" color="#f59e0b" /> 4.8 (Verified Print Quality)
              </span>
            </div>

            <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: '4px 0 8px' }}>{product.name}</h2>
            <p style={{ fontSize: '14.5px', color: '#475569', margin: 0 }}>{product.desc}</p>

            <ul className="pdp-bullets">
              {bullets.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>

            <div className="pdp-dispatch-note">
              Orders placed before <b>4:30 PM</b> are prioritized for express dispatch from our Bengaluru studio (24–48 hrs turnaround, subject to artwork approval).
            </div>

            <div className="pdp-pincode-box">
              <label htmlFor="pdp-pincode-input" style={{ display: 'block', fontSize: '13.5px', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
                Estimate Delivery
              </label>
              <input
                id="pdp-pincode-input"
                className="form-control"
                placeholder="Enter 6-digit Pincode (e.g. 560100)"
                value={pincode}
                maxLength={6}
                onChange={e => setPincode(e.target.value)}
              />
              {pinStatus && (
                <small style={{ display: 'block', marginTop: '6px', fontSize: '12.5px', fontWeight: '600', color: pinStatus.ok ? '#15803d' : '#b45309' }}>
                  {pinStatus.text}
                </small>
              )}
            </div>
          </div>
        </div>

        {/* Live Frame Customizer, Size, Orientation, Upload & Add to Cart */}
        <PhotoCustomizer
          key={product.id}
          product={product}
          onAdd={onAdd}
          onDone={onClose}
          sharedPhoto={sharedPhoto}
          onSharedPhotoChange={onSharedPhotoChange}
          ownerEmail={ownerEmail}
          whatsappNumber={whatsappNumber}
        />

        {/* Similar Products Recommendations */}
        <RecommendedProductsSection
          title="Similar Products"
          subtitle="Customers ordering this product also paired it with:"
          items={similarItems}
          onSelectProduct={onSelectProduct}
        />

        {lightboxOpen && (
          <ProductGalleryLightbox
            productName={product.name}
            images={gallery}
            activeIndex={activeImgIdx}
            onSelectIndex={setActiveImgIdx}
            onClose={() => setLightboxOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

function App() {
  const [page, setPage] = useState('home');
  const [category, setCategory] = useState('All Products');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Featured');

  // Data State backed by persistent DB
  const [products, setProducts] = useState(getProducts);
  const [orders, setOrders] = useState(getOrders);
  const [settings, setSettings] = useState(getSettings);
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
  const [notifications, setNotifications] = useState([]);

  // UI State
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingCartItem, setEditingCartItem] = useState(null);
  const [editingOrderSample, setEditingOrderSample] = useState(null);
  const [sharedPhoto, setSharedPhoto] = useState(null);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quotations, setQuotations] = useState([]);
  const [proofModalOrder, setProofModalOrder] = useState(null);
  const [proofComment, setProofComment] = useState('');

  const pricingSummary = useMemo(
    () => calculateOrderPricing({ items: cart, couponCode: appliedCouponCode, applyDelivery: true }, products, settings),
    [cart, appliedCouponCode, products, settings]
  );

  const syncAllFromDB = () => {
    setProducts(getProducts());
    setOrders(getOrders());
    setSettings(getSettings());
    if (user?.email) {
      setNotifications(getNotificationsForCustomer(user.email));
      setQuotations(getQuotations(user));
    }
  };

  useEffect(() => {
    try { localStorage.setItem('om_cart', JSON.stringify(cart)); } catch (e) {}
  }, [cart]);
  useEffect(() => {
    try { localStorage.setItem('om_user', JSON.stringify(user)); } catch (e) {}
    if (user?.email && user.role !== 'admin') {
      setNotifications(getNotificationsForCustomer(user.email));
      setQuotations(getQuotations(user));
    } else {
      setNotifications([]);
      setQuotations([]);
    }
  }, [user]);
  useEffect(() => {
    try { localStorage.setItem('om_wishlist', JSON.stringify(wishlist)); } catch (e) {}
  }, [wishlist]);

  const notify = msg => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const navigate = p => {
    setSelectedProduct(null);
    setEditingCartItem(null);
    setEditingOrderSample(null);
    setNotifOpen(false);
    setPage(p);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cart operations
  const addToCart = (product, extra = {}) => {
    const qty = Math.max(1, Number(extra.qty) || 1);
    const item = {
      ...product,
      uid: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      qty,
      ...extra
    };
    setCart(prev => [...prev, item]);
    notify(`Added ${qty} × ${product.name} (${item.selectedSize || item.size}) to your cart`);
    return true;
  };

  const updateCartItem = (uid, updatedFields) => {
    setCart(prev => prev.map(item => (item.uid === uid ? { ...item, ...updatedFields } : item)));
    setEditingCartItem(null);
    notify('Updated item sample & size in your cart');
    return true;
  };

  const removeFromCart = uid => {
    setCart(c => c.filter(item => item.uid !== uid));
    notify('Item removed from your cart');
  };

  const updateCartQty = (uid, delta) => {
    setCart(c => c.map(item => {
      if (item.uid !== uid) return item;
      return { ...item, qty: Math.max(1, item.qty + delta) };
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
  const cartSubtotal = cart.reduce((sum, item) => sum + (Number(item.price) * (item.qty || 1)), 0);
  const unreadNotifCount = notifications.filter(n => !n.read).length;

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return products
      .filter(p => {
        if (p.active === false) return false;
        const matchCat = category === 'All Products' || p.cat === category;
        const q = query.toLowerCase().trim();
        const matchQuery =
          !q ||
          `${p.name} ${p.id} ${p.cat} ${p.desc || ''} ${p.specifications?.join(' ') || ''}`
            .toLowerCase()
            .includes(q);
        return matchCat && matchQuery;
      })
      .sort((a, b) => {
        if (filter === 'Price: Low to High') return a.price - b.price;
        if (filter === 'Price: High to Low') return b.price - a.price;
        if (filter === 'Name: A-Z') return a.name.localeCompare(b.name);
        return 0;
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

  // Place Order Handler (Prices validated authoritatively inside createOrder)
  const handlePlaceOrder = e => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return notify('Please sign in or register to place your order.');
    }
    if (cart.length === 0) return notify('Your cart is empty.');

    const fd = new FormData(e.currentTarget);
    const phone = fd.get('phone').trim();
    const pin = fd.get('pin').trim();
    const address = fd.get('address').trim();
    const city = fd.get('city').trim();
    const method = fd.get('method');

    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
      return notify('Please enter a valid 10-digit Indian mobile number.');
    }
    if (!/^\d{6}$/.test(pin)) {
      return notify('Please enter a valid 6-digit PIN code.');
    }
    if (!address || !city) {
      return notify('Please provide complete delivery address.');
    }

    try {
      const orderPayload = {
        customer: user.name,
        email: user.email,
        phone,
        address,
        city,
        pin,
        gstin: fd.get('gstin')?.trim() || '',
        method,
        items: cart,
        couponCode: appliedCouponCode,
        applyDelivery: true,
        shipping: pricingSummary.deliveryCharge,
        notes: fd.get('notes')?.trim() || ''
      };

      const newOrder = createOrder(orderPayload, user);
      setOrders(getOrders());
      setCart([]);
      setAppliedCouponCode('');
      setCouponInput('');
      setPlacedOrder(newOrder);
      navigate('success');
    } catch (err) {
      notify(err.message);
    }
  };

  const whatsappBaseUrl = `https://wa.me/${settings.whatsappNumber || '919686999333'}`;
  const whatsappGeneralHref = `${whatsappBaseUrl}?text=${encodeURIComponent('Hello OM PRINTS! I would like to inquire about custom photo frames & printing services.')}`;

  return (
    <>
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
            <a href={whatsappGeneralHref} target="_blank" rel="noopener noreferrer" style={{ color: '#15803d' }}>
              <MessageCircle size={13} /> WhatsApp
            </a>
            <a href={settings.instagramUrl || 'https://www.instagram.com/omprints.in/'} target="_blank" rel="noopener noreferrer" style={{ color: '#be185d' }}>
              <Instagram size={13} /> {settings.instagramHandle || '@omprints.in'}
            </a>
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

          <div className="nav-brand" onClick={() => navigate('home')} aria-label="OM PRINTS Home">
            <BrandLogo variant="full" className="brand-logo-svg" />
          </div>

          <nav className={`nav-links ${mobileMenu ? 'open' : ''}`}>
            <button className={`nav-link-btn ${page === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
              Home
            </button>
            <button className={`nav-link-btn ${page === 'shop' && category === 'All Products' ? 'active' : ''}`} onClick={() => { setCategory('All Products'); navigate('shop'); }}>
              All Products
            </button>
            <button className={`nav-link-btn ${category === 'Wall Frames' ? 'active' : ''}`} onClick={() => { setCategory('Wall Frames'); navigate('shop'); }}>
              MDF Frames
            </button>
            <button className={`nav-link-btn ${category === 'Acrylic Frames' ? 'active' : ''}`} onClick={() => { setCategory('Acrylic Frames'); navigate('shop'); }}>
              Acrylic Frames <span className="badge-tag badge-new">New</span>
            </button>
            <button className={`nav-link-btn ${category === 'Sunboard Cutouts' ? 'active' : ''}`} onClick={() => { setCategory('Sunboard Cutouts'); navigate('shop'); }}>
              Sunboard Cutout
            </button>
            <button className={`nav-link-btn ${category === 'Business Cards' ? 'active' : ''}`} onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>
              Business Cards
            </button>
            {user?.role === 'admin' && (
              <button className="nav-link-btn" onClick={() => navigate('admin')} style={{ color: '#ec4899', fontWeight: '800' }}>
                <LayoutDashboard size={15} /> Admin
              </button>
            )}
          </nav>

          <div className="nav-actions">
            <button className="action-icon-btn" onClick={() => navigate('shop')} aria-label="Search Catalog" title="Search">
              <Search size={18} />
            </button>

            {user && user.role !== 'admin' && (
              <div style={{ position: 'relative' }}>
                <button
                  className="action-icon-btn"
                  onClick={() => setNotifOpen(!notifOpen)}
                  aria-label="Notifications"
                  title="Order Notifications"
                >
                  <Bell size={18} />
                  {unreadNotifCount > 0 && (
                    <span className="badge-count" style={{ position: 'absolute', top: '-4px', right: '-4px', background: '#ef4444', color: '#ffffff', width: '20px', height: '20px', borderRadius: '50%', fontSize: '11px', fontWeight: '800', display: 'grid', placeItems: 'center' }}>
                      {unreadNotifCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div style={{ position: 'absolute', right: 0, top: '52px', width: 'min(360px, 90vw)', background: '#ffffff', border: '1.5px solid #cbd5e1', borderRadius: '16px', boxShadow: '0 20px 35px rgba(15, 23, 42, 0.16)', zIndex: 80, padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <b style={{ fontSize: '15px', color: '#0f172a' }}>Notifications ({unreadNotifCount} unread)</b>
                      {unreadNotifCount > 0 && (
                        <button
                          style={{ fontSize: '12px', fontWeight: '700', color: '#4f46e5' }}
                          onClick={() => setNotifications(markAllNotificationsRead(user.email))}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p style={{ fontSize: '13.5px', color: '#64748b', textAlign: 'center', padding: '18px 8px' }}>
                        No notifications yet. You will be alerted when OM Prints approves your orders.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                        {notifications.map(n => (
                          <div
                            key={n.id}
                            onClick={() => {
                              setNotifications(markNotificationRead(n.id, user.email));
                              setNotifOpen(false);
                              navigate('account');
                            }}
                            style={{
                              padding: '12px',
                              borderRadius: '10px',
                              cursor: 'pointer',
                              background: n.read ? '#f8fafc' : '#ecfdf5',
                              border: n.read ? '1px solid #e2e8f0' : '1.5px solid #6ee7b7'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                              <b style={{ fontSize: '13px', color: n.read ? '#0f172a' : '#047857' }}>{n.title}</b>
                              {!n.read && <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />}
                            </div>
                            <p style={{ fontSize: '13px', color: '#334155', margin: 0 }}>{n.message}</p>
                            <small style={{ fontSize: '11px', color: '#64748b' }}>{new Date(n.createdAt).toLocaleString('en-IN')}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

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
              <ShoppingCart size={18} />
              <span>Cart</span>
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
          {/* Cinematic Animated Hero Section */}
          <section className="hero-wrapper">
            <video
              className="hero-video-bg"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/videos/acrylic-frames-poster.webp"
              aria-hidden="true"
            >
              <source src="/videos/acrylic-frames.mp4" type="video/mp4" />
            </video>
            <div className="hero-glass-overlay" aria-hidden="true" />

            <div className="hero-inner">
              <div className="hero-content">
                <div className="hero-tag hero-anim-1">
                  <Sparkles size={14} /> LUXURY PRINTING &amp; BESPOKE BRANDING STUDIO
                </div>
                <h1 className="hero-title hero-anim-2">
                  Bring Your Ideas to Life with{' '}
                  <em>Premium Printing.</em>
                </h1>
                <p className="hero-description hero-anim-3">
                  From business cards and brochures to luxury packaging and customised branding, experience professional printing with exceptional quality and creativity.
                </p>
                <div className="hero-actions hero-anim-4">
                  <button className="btn btn-lg btn-primary" onClick={() => { setCategory('All Products'); navigate('shop'); }}>
                    Explore Our Products <ArrowRight size={18} />
                  </button>
                  <button className="btn btn-lg btn-outline" onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>
                    <Camera size={18} /> Start Your Order
                  </button>
                </div>
                <div className="hero-stats-row hero-anim-4">
                  <div className="hero-stat-item">
                    <b>24–48 Hours</b>
                    <span>Express Dispatch</span>
                  </div>
                  <div className="hero-stat-item">
                    <b>12+ Standard Sizes</b>
                    <span>4×6 in to 20×30 in &amp; A3/A4</span>
                  </div>
                  <div className="hero-stat-item">
                    <b>Live Previews</b>
                    <span>Digital Proofs &amp; Quality Checks</span>
                  </div>
                </div>
              </div>

              <div className="hero-reel-stage hero-anim-3">
                <div className="hero-reel-video-box">
                  <video
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster="/videos/mdf-frames-poster.webp"
                    aria-label="OM PRINTS Premium Printing & Framing Craftsmanship Reel"
                  >
                    <source src="/videos/acrylic-frames.mp4" type="video/mp4" />
                    <source src="/videos/mdf-frames.mp4" type="video/mp4" />
                  </video>
                  <div style={{ position: 'absolute', bottom: '12px', left: '12px', background: 'rgba(15, 23, 42, 0.78)', color: '#ffffff', padding: '6px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(8px)' }}>
                    <ShieldCheck size={14} color="#22d3ee" /> HD UV &amp; Archival Press
                  </div>
                </div>

                <div className="hero-reel-pills">
                  <button type="button" className="hero-reel-chip" onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>
                    <img src="/products/biz-card.svg" alt="Business Cards" />
                    <div>
                      <b>Business Cards</b>
                      <span>450 GSM Velvet &amp; Foil</span>
                    </div>
                  </button>
                  <button type="button" className="hero-reel-chip" onClick={() => { setCategory('Packaging & Labels'); navigate('shop'); }}>
                    <img src="/products/packaging-box.svg" alt="Luxury Packaging" />
                    <div>
                      <b>Luxury Packaging</b>
                      <span>Custom Die-Cut Boxes</span>
                    </div>
                  </button>
                  <button type="button" className="hero-reel-chip" onClick={() => { setCategory('Acrylic Frames'); navigate('shop'); }}>
                    <img src="/products/acrylic-frame.svg" alt="Crystal Acrylic Frames" />
                    <div>
                      <b>Acrylic Frames</b>
                      <span>8mm Cast Crystal Print</span>
                    </div>
                  </button>
                  <button type="button" className="hero-reel-chip" onClick={() => { setCategory('Brochures & Flyers'); navigate('shop'); }}>
                    <img src="/products/brochure-tri.svg" alt="Brochures and Flyers" />
                    <div>
                      <b>Brochures &amp; Flyers</b>
                      <span>CMYK Gloss &amp; Matte</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Trust Strip */}
          <div className="trust-strip">
            <div className="trust-strip-inner">
              <div className="trust-item">
                <div className="trust-icon-box"><Printer size={22} /></div>
                <div className="trust-text">
                  <b>High-Precision Printing</b>
                  <p>Roland &amp; Canon archival pigment press</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Layers size={22} /></div>
                <div className="trust-text">
                  <b>MDF, Acrylic &amp; Sunboard</b>
                  <p>Multiple sizes from 4×6 in to 20×30 in</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Truck size={22} /></div>
                <div className="trust-text">
                  <b>Doorstep Dispatch</b>
                  <p>Safely packed &amp; tracked across India</p>
                </div>
              </div>
              <div className="trust-item">
                <div className="trust-icon-box"><Award size={22} /></div>
                <div className="trust-text">
                  <b>High-Res Originals Saved</b>
                  <p>Fast previews without losing print DPI</p>
                </div>
              </div>
            </div>
          </div>

          {/* Luxury 8-Category Printing & Branding Showcase */}
          <section className="section">
            <div className="section-header">
              <div>
                <span className="section-tag">SIGNATURE SERVICES</span>
                <h2 className="section-title">Printing Categories Showcase</h2>
                <p className="section-subtitle">Crafted commercial print, luxury packaging, wedding invites, stationery, and bespoke custom framing.</p>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => { setCategory('All Products'); navigate('shop'); }}>
                Browse Full Catalogue <ArrowRight size={14} />
              </button>
            </div>
            <div className="luxury-cat-grid">
              {[
                { title: 'Business Cards', badge: '450 GSM Velvet', img: '/products/biz-card.svg', desc: 'Velvet touch cardstock with raised metallic foil & custom corner options.', action: () => { setCategory('Business Cards'); navigate('shop'); } },
                { title: 'Brochures & Flyers', badge: 'CMYK Tri-Fold', img: '/products/brochure-tri.svg', desc: 'Crisp machine-creased brochures on 170–300 GSM gloss or silk matte paper.', action: () => { setCategory('Brochures & Flyers'); navigate('shop'); } },
                { title: 'Banners & Flex', badge: 'Large Format', img: '/products/flex-banner.svg', desc: 'Weatherproof 340 GSM star flex & backlit vinyl with reinforced eyelets.', action: () => { setCategory('Flex & Banners'); navigate('shop'); } },
                { title: 'Packaging & Labels', badge: 'Custom Die-Cut', img: '/products/packaging-box.svg', desc: 'Rigid presentation cartons, spot UV sleeves & waterproof vinyl labels.', action: () => { setCategory('Packaging & Labels'); navigate('shop'); } },
                { title: 'Posters & Marketing Materials', badge: 'Archival Pigment', img: '/products/poster-large.svg', desc: '12-color satin photo posters & exhibition displays with zero color bleed.', action: () => { setCategory('Posters & Large Format'); navigate('shop'); } },
                { title: 'Wedding & Invitation Cards', badge: 'Bespoke Quote', img: '/products/invitation-card.svg', desc: 'Custom luxury wedding suites & gold-foil invites tailored via quote request.', action: () => { if (!user) { openAuthModal('login'); notify('Sign in to request a custom invitation quote.'); } else { setQuoteModalOpen(true); } } },
                { title: 'Corporate Stationery', badge: '100 GSM Bond', img: '/products/stationery-kit.svg', desc: 'Branded letterheads, peel-and-seal envelopes & executive memo pads.', action: () => { setCategory('Corporate Stationery'); navigate('shop'); } },
                { title: 'Custom Printing Solutions', badge: 'MDF & Acrylic', img: '/products/sunboard-cutout.svg', desc: '8mm crystal acrylic prints, MDF collages & precision contour sunboard cutouts.', action: () => { setCategory('Acrylic Frames'); navigate('shop'); } }
              ].map(item => (
                <button key={item.title} type="button" className="luxury-cat-card" onClick={item.action}>
                  <div className="luxury-cat-media">
                    <span className="luxury-cat-badge">{item.badge}</span>
                    <img src={item.img} alt={item.title} loading="lazy" />
                  </div>
                  <div className="luxury-cat-body">
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                    <span className="luxury-cat-link">Explore <ArrowRight size={14} /></span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Promotional Product Videos Section (Acrylic Photo Frames & MDF Frames) */}
          <section className="section" style={{ paddingBottom: '28px' }}>
            <div className="section-header">
              <div>
                <span className="section-tag">FEATURED PRODUCT SHOWCASE</span>
                <h2 className="section-title">Acrylic &amp; MDF Photo Frames in Motion</h2>
                <p className="section-subtitle">Explore our signature crystal-clear acrylic prints and handcrafted MDF collage frames.</p>
              </div>
            </div>
            <div className="video-showcase-grid">
              <LazyPromoVideo
                src="/videos/acrylic-frames.mp4"
                poster="/videos/acrylic-frames-poster.webp"
                badge="CRYSTAL CLARITY"
                title="Acrylic Photo Frames"
                subtitle="8mm diamond-polished cast acrylic with vibrant HD UV printing and chrome standoff hardware."
                actionLabel="Shop Acrylic Frames"
                onAction={() => { setCategory('Acrylic Frames'); navigate('shop'); }}
              />
              <LazyPromoVideo
                src="/videos/mdf-frames.mp4"
                poster="/videos/mdf-frames-poster.webp"
                badge="HANDCRAFTED COLLAGES"
                title="MDF Photo Frames"
                subtitle="Custom wall and tabletop MDF frames in 12+ standard dimensions or your own custom size."
                actionLabel="Shop MDF Frames"
                onAction={() => { setCategory('Wall Frames'); navigate('shop'); }}
              />
            </div>
          </section>

          {/* Shop by Category Section */}
          <section className="section">
            <div className="section-header">
              <div>
                <span className="section-tag">COMPLETE CATALOGUE</span>
                <h2 className="section-title">Explore Printing Categories</h2>
                <p className="section-subtitle">MDF wall frames, crystal acrylic frames, sunboard cutouts, business cards &amp; keepsakes.</p>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => { setCategory('All Products'); navigate('shop'); }}>
                View All Categories <ArrowRight size={14} />
              </button>
            </div>
            <div className="categories-grid">
              {[
                { name: 'Wall Frames', icon: '🖼️', desc: 'MDF collages & custom sizes' },
                { name: 'Acrylic Frames', icon: '💎', desc: '8mm glass & desk blocks' },
                { name: 'Table Frames', icon: '📸', desc: 'Desk & shelf MDF frames' },
                { name: 'Sunboard Cutouts', icon: '🪧', desc: '5mm rigid die-cut standees' },
                { name: 'Business Cards', icon: '📇', desc: '450 GSM velvet & foil (BIZ-01)' },
                { name: 'Clocks', icon: '🕰️', desc: 'Custom photo timepieces' },
                { name: 'Mugs & Bottles', icon: '☕', desc: 'Ceramic, magic, sippers' },
                { name: 'Keychains', icon: '🔑', desc: 'MDF & engraved metal' },
                { name: 'Trophies', icon: '🏆', desc: 'Acrylic & gold awards' },
                { name: 'Photo Gifts', icon: '🎁', desc: 'LED frames & keepsakes' },
                { name: 'Brochures & Flyers', icon: '📄', desc: 'Gloss & matte tri-folds' },
                { name: 'Flex & Banners', icon: '🎪', desc: 'Weatherproof star flex' }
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

          {/* Horizontal Scrollable Product Carousel Shelves */}
          <ProductCarouselShelf
            eyebrow="MEMORIES MADE"
            title="Personalised Photo Gifts"
            subtitle="Turn memories into gifts they'll keep."
            items={products.filter(p =>
              p.active !== false &&
              ['Acrylic Frames', 'Mugs & Bottles', 'Table Frames', 'Clocks', 'Photo Gifts', 'Keychains', 'Trophies'].includes(p.cat)
            )}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            onSelectProduct={setSelectedProduct}
            onSeeAll={() => { setCategory('All Products'); navigate('shop'); }}
          />

          <ProductCarouselShelf
            eyebrow="HANDCRAFTED COLLAGES"
            title="MDF Wall & Collage Frames"
            subtitle="Custom wall frames in 12+ standard dimensions or your own custom size."
            items={products.filter(p => p.active !== false && p.cat === 'Wall Frames')}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            onSelectProduct={setSelectedProduct}
            onSeeAll={() => { setCategory('Wall Frames'); navigate('shop'); }}
          />

          <ProductCarouselShelf
            eyebrow="COMMERCIAL & SIGNAGE"
            title="Commercial Print & Signage"
            subtitle="Sunboard cutouts, business cards, brochures, flex banners & packaging."
            items={products.filter(p =>
              p.active !== false &&
              ['Sunboard Cutouts', 'Business Cards', 'Brochures & Flyers', 'Flex & Banners', 'Posters & Large Format', 'Packaging & Labels', 'Corporate Stationery'].includes(p.cat)
            )}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            onSelectProduct={setSelectedProduct}
            onSeeAll={() => { setCategory('Business Cards'); navigate('shop'); }}
          />

          {/* Direct Social & WhatsApp Contact Banner */}
          <div className="custom-cta-banner">
            <div className="cta-text-block">
              <span className="badge-tag badge-new" style={{ marginBottom: '14px', display: 'inline-block' }}>
                DIRECT STORE SUPPORT
              </span>
              <h2>Need a custom frame size or bulk quote?<br /><em>Connect with OM PRINTS directly.</em></h2>
              <p>Message our Bangalore workshop on WhatsApp for custom MDF dimensions, or follow our Instagram for finished customer frame showcases.</p>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                <a href={whatsappGeneralHref} target="_blank" rel="noopener noreferrer" className="btn btn-lg" style={{ background: '#16a34a', color: '#ffffff', textDecoration: 'none' }}>
                  <MessageCircle size={19} /> Chat on WhatsApp
                </a>
                <a href={settings.instagramUrl || 'https://www.instagram.com/omprints.in/'} target="_blank" rel="noopener noreferrer" className="btn btn-lg" style={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: '#ffffff', textDecoration: 'none' }}>
                  <Instagram size={19} /> Follow on Instagram
                </a>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: SHOP ================= */}
      {page === 'shop' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span className="section-tag">CATALOGUE &amp; PRINTING SERVICES</span>
            <h1 className="section-title">Premium Print Solutions</h1>
            <p className="section-subtitle">Select any product to choose sizes, upload photos, and preview your frame sample before ordering.</p>
          </div>

          <div className="shop-layout">
            <aside className="shop-sidebar">
              <div className="sidebar-title">
                <span>Categories</span>
                <Filter size={16} />
              </div>
              <div className="category-filter-list">
                {CATEGORIES.map(c => {
                  const activeList = products.filter(p => p.active !== false);
                  const count = c === 'All Products' ? activeList.length : activeList.filter(p => p.cat === c).length;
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

            <div>
              <div className="shop-toolbar">
                <div className="search-input-wrap">
                  <Search size={16} />
                  <input
                    placeholder="Search by product name, ID, dimensions, specs..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '15px', color: '#475569', fontWeight: '600' }}>Showing <b>{filteredProducts.length}</b> items</span>
                  <select className="sort-select" style={{ width: 'auto', minWidth: '190px' }} value={filter} onChange={e => setFilter(e.target.value)}>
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
                        <Tag size={13} /> {formatDimensionsDisplay(prod.size, prod.sizeCm)}
                      </div>
                      <div className="product-footer">
                        <div className="product-price-block">
                          <b>{money(prod.price)}</b>
                          <small>{prod.sizeOptions ? `${prod.sizeOptions.filter(s => s.enabled !== false).length} sizes` : 'Base Price'}</small>
                        </div>
                        <button className="btn-card-add" onClick={() => setSelectedProduct(prod)}>
                          <Plus size={15} /> Customize
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: '16px', border: '1.5px dashed #cbd5e1' }}>
                  <Package size={48} color="#94a3b8" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>No products match your search</h3>
                  <p style={{ fontSize: '14.5px', color: '#64748b', marginBottom: '20px' }}>Try resetting your search query or selecting "All Products".</p>
                  <button className="btn btn-outline" onClick={() => { setCategory('All Products'); setQuery(''); }}>
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: CART ================= */}
      {page === 'cart' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">YOUR SELECTION</span>
            <h1 className="section-title">Shopping Cart</h1>
            <p className="section-subtitle">Review your selected dimensions, uploaded frame samples, and quantities before checkout.</p>
          </div>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 20px', background: '#ffffff', borderRadius: '16px', border: '1.5px dashed #cbd5e1', maxWidth: '600px', margin: '0 auto' }}>
              <ShoppingCart size={52} color="#94a3b8" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>Your cart is currently empty</h3>
              <p style={{ fontSize: '15px', color: '#64748b', marginBottom: '24px' }}>Explore our MDF frames, acrylic photo frames, sunboard cutouts, and commercial prints.</p>
              <button className="btn btn-primary" onClick={() => navigate('shop')}>
                Explore Products <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items-container">
                {cart.map(item => (
                  <div className="cart-item-row" key={item.uid}>
                    <img
                      className="cart-item-thumb"
                      src={item.photos?.[0]?.thumbData || item.photos?.[0]?.previewData || item.image}
                      alt={item.name}
                    />
                    <div className="cart-item-info">
                      <b>{item.name}</b>
                      <span style={{ color: '#3730a3', fontWeight: '700' }}>
                        Code: {item.id} · Dimensions: {formatDimensionsDisplay(item.selectedSize || item.size, item.selectedSizeCm || item.sizeCm)}
                      </span>
                      {item.isCustomSizeRequest && (
                        <span style={{ color: '#b45309', fontWeight: '700' }}>
                          Custom Size Request: {item.customDimensions} (Owner will confirm final quote)
                        </span>
                      )}
                      {item.personalName && <span>Inscription: <b>"{item.personalName}"</b></span>}
                      {item.photos?.length > 0 && (
                        <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '700', marginTop: '4px' }}>
                          <CheckCircle2 size={14} /> {item.photos.length} high-res photo(s) attached
                        </span>
                      )}
                      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '10px' }}>
                        <button
                          onClick={() => setEditingCartItem(item)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#4f46e5', fontSize: '13.5px', fontWeight: '700' }}
                        >
                          <Edit3 size={14} /> Edit Sample / Size
                        </button>
                        <button
                          onClick={() => removeFromCart(item.uid)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#ef4444', fontSize: '13.5px', fontWeight: '700' }}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>
                    <div className="cart-qty-ctrl">
                      <button onClick={() => updateCartQty(item.uid, -1)} aria-label="Decrease quantity"><Minus size={14} /></button>
                      <b>{item.qty}</b>
                      <button onClick={() => updateCartQty(item.uid, 1)} aria-label="Increase quantity"><Plus size={14} /></button>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <b style={{ fontSize: '18px' }}>{money(item.price * item.qty)}</b>
                    </div>
                  </div>
                ))}
              </div>

              <aside className="order-summary-card">
                <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '18px' }}>Order Summary</h3>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
                  <input
                    className="form-control"
                    placeholder="Coupon (e.g. OM10)"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                    style={{ fontSize: '13px', padding: '8px 10px' }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => {
                      const check = validateCoupon(couponInput, pricingSummary.rawSubtotal - pricingSummary.bulkDiscount);
                      if (check.valid) {
                        setAppliedCouponCode(check.coupon.code);
                        notify(check.reason);
                      } else {
                        setAppliedCouponCode('');
                        notify(check.reason);
                      }
                    }}
                  >
                    Apply
                  </button>
                </div>

                <div className="summary-row">
                  <span>Subtotal ({totalCartCount} items)</span>
                  <b>{money(pricingSummary.rawSubtotal)}</b>
                </div>
                {pricingSummary.bulkDiscount > 0 && (
                  <div className="summary-row" style={{ color: '#15803d' }}>
                    <span>Bulk Qty Discount</span>
                    <b>-{money(pricingSummary.bulkDiscount)}</b>
                  </div>
                )}
                {pricingSummary.couponDiscount > 0 && (
                  <div className="summary-row" style={{ color: '#15803d' }}>
                    <span>Coupon ({pricingSummary.appliedCoupon?.code})</span>
                    <b>-{money(pricingSummary.couponDiscount)}</b>
                  </div>
                )}
                <div className="summary-row">
                  <span>Delivery</span>
                  <b style={{ color: pricingSummary.deliveryCharge === 0 ? '#10b981' : '#0f172a' }}>
                    {pricingSummary.deliveryCharge === 0 ? 'FREE' : money(pricingSummary.deliveryCharge)}
                  </b>
                </div>
                <div className="summary-row">
                  <span>GST ({pricingSummary.gstRate}% {pricingSummary.taxableAmount ? `incl. ${money(pricingSummary.gstAmount)}` : ''})</span>
                  <span>Included</span>
                </div>
                <div className="summary-row total-row">
                  <span>Estimated Total</span>
                  <b>{money(pricingSummary.finalTotal)}</b>
                </div>

                <button className="btn btn-primary btn-full btn-lg" style={{ marginTop: '24px' }} onClick={() => navigate('checkout')}>
                  Proceed to Checkout <ArrowRight size={18} />
                </button>
                <small style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#64748b', fontSize: '13px', marginTop: '16px' }}>
                  <ShieldCheck size={16} color="#10b981" /> Trusted DB-Verified Pricing
                </small>
              </aside>
            </div>
          )}

          {cart.length > 0 && (
            <RecommendedProductsSection
              title="Recommended With Your Order"
              subtitle="Add complementary prints, frames, or gifts to your order before checkout."
              items={getRelatedProducts(cart, products, 4)}
              onSelectProduct={rec => setSelectedProduct(rec)}
            />
          )}
        </main>
      )}

      {/* ================= PAGE: CHECKOUT ================= */}
      {page === 'checkout' && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">FINAL STEP</span>
            <h1 className="section-title">Delivery &amp; Payment Details</h1>
            <p className="section-subtitle">Tell us where to send your order. Our team will verify your uploaded samples and confirm approval.</p>
          </div>

          <form onSubmit={handlePlaceOrder} className="checkout-grid">
            <div style={{ background: '#ffffff', padding: '28px', borderRadius: '16px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Customer GSTIN (optional, for B2B Tax Invoice)</label>
                    <input className="form-control" name="gstin" placeholder="e.g. 29ABCDE1234F1Z5" maxLength="15" />
                  </div>
                  <div className="form-group">
                    <label>Special Instructions / Landmark (optional)</label>
                    <input className="form-control" name="notes" placeholder="e.g. Near sunshine school, call before delivery" />
                  </div>
                </div>

                <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '22px 0 14px', color: '#0f172a' }}>Payment Preference</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', border: '2px solid #cbd5e1', borderRadius: '12px', cursor: 'pointer' }}>
                  <input type="radio" name="method" value="UPI / Online payment" defaultChecked style={{ accentColor: '#4f46e5', width: '18px', height: '18px' }} />
                  <div style={{ flex: 1 }}>
                    <b style={{ fontSize: '15.5px', display: 'block' }}>UPI / Online Payment (Google Pay / PhonePe / QR)</b>
                    <small style={{ color: '#64748b', fontSize: '13.5px' }}>Confirm payment details with OM Prints upon order approval.</small>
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
                  Confirm &amp; Place Order ({money(pricingSummary.finalTotal)}) <ArrowRight size={18} />
                </button>
              </div>
            </div>

            <aside className="order-summary-card">
              <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '18px' }}>Items in Order ({totalCartCount})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '22px' }}>
                {cart.map(item => (
                  <div key={item.uid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14.5px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px', gap: '10px' }}>
                    <div>
                      <b>{item.name}</b>
                      <small style={{ display: 'block', color: '#3730a3', fontSize: '12.5px', fontWeight: '600' }}>
                        {formatDimensionsDisplay(item.selectedSize || item.size, item.selectedSizeCm || item.sizeCm)}
                      </small>
                      <small style={{ display: 'block', color: '#64748b', fontSize: '13px' }}>Qty: {item.qty} × {money(item.price)}</small>
                    </div>
                    <b>{money(item.price * item.qty)}</b>
                  </div>
                ))}
              </div>
              {pricingSummary.bulkDiscount > 0 && (
                <div className="summary-row" style={{ color: '#15803d' }}>
                  <span>Bulk Discount</span><b>-{money(pricingSummary.bulkDiscount)}</b>
                </div>
              )}
              {pricingSummary.couponDiscount > 0 && (
                <div className="summary-row" style={{ color: '#15803d' }}>
                  <span>Coupon ({pricingSummary.appliedCoupon?.code})</span><b>-{money(pricingSummary.couponDiscount)}</b>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery</span>
                <b>{pricingSummary.deliveryCharge === 0 ? 'FREE' : money(pricingSummary.deliveryCharge)}</b>
              </div>
              <div className="summary-row">
                <span>Taxable Value / GST ({pricingSummary.gstRate}%)</span>
                <span>{money(pricingSummary.taxableAmount)} + {money(pricingSummary.gstAmount)}</span>
              </div>
              <div className="summary-row total-row">
                <span>Total Due</span>
                <b>{money(pricingSummary.finalTotal)}</b>
              </div>
            </aside>
          </form>

          {cart.length > 0 && (
            <RecommendedProductsSection
              title="You May Also Need"
              subtitle="Popular add-ons matching the items in your order — click any item to customize and include."
              items={getRelatedProducts(cart, products, 4)}
              onSelectProduct={rec => setSelectedProduct(rec)}
            />
          )}
        </main>
      )}

      {/* ================= PAGE: SUCCESS & TRACKING ================= */}
      {page === 'success' && placedOrder && (
        <main className="section">
          <div className="order-success-hero">
            <div className="success-badge-icon">
              <CheckCircle2 size={40} />
            </div>
            <span className="section-tag" style={{ color: '#10b981' }}>ORDER RECEIVED</span>
            <h1 className="section-title">Thank you, {user?.name?.split(' ')[0]}!</h1>
            <p className="section-subtitle">
              Your order has been placed under Reference ID: <b>{placedOrder.id}</b>. You will receive an <b>ORDER CONFIRMED!</b> notification as soon as OM Prints approves it.
            </p>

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
                <span style={{ fontSize: '14.5px', color: '#64748b' }}>Validated Total:</span>
                <b style={{ fontSize: '16px' }}>{money(placedOrder.total)}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '14.5px', color: '#64748b' }}>Delivery To:</span>
                <span style={{ fontSize: '14.5px', fontWeight: '500' }}>{placedOrder.address}, {placedOrder.city}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('account')}>
                View Orders &amp; Notifications <ArrowRight size={16} />
              </button>
              <a
                href={`${whatsappBaseUrl}?text=${encodeURIComponent(`Hello OM PRINTS! I just placed order ${placedOrder.id} for ${money(placedOrder.total)}. Please confirm my samples.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{ background: '#16a34a', color: '#ffffff', textDecoration: 'none' }}
              >
                <MessageCircle size={16} /> Share Order on WhatsApp
              </a>
              <button className="btn btn-outline" onClick={() => navigate('shop')}>
                Continue Shopping
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ================= PAGE: CUSTOMER ACCOUNT & NOTIFICATIONS ================= */}
      {page === 'account' && user && (
        <main className="section">
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span className="section-tag">CUSTOMER PORTAL</span>
            <h1 className="section-title">Hello, {user.name}</h1>
            <p className="section-subtitle">Manage your notifications, revise pending samples, and track printing orders.</p>
          </div>

          <div className="account-grid">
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

            {/* Right Column: Notifications + Orders History */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* In-App Notifications Inbox */}
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1.5px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Bell size={18} color="#4f46e5" /> Order Notifications ({unreadNotifCount} unread)
                  </h3>
                  {unreadNotifCount > 0 && (
                    <button className="btn btn-sm btn-outline" onClick={() => setNotifications(markAllNotificationsRead(user.email))}>
                      Mark All as Read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#64748b' }}>
                    No notifications yet. Approval alerts appear here when OM Prints confirms your orders.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {notifications.map(n => (
                      <div
                        key={n.id}
                        style={{
                          padding: '14px',
                          borderRadius: '12px',
                          background: n.read ? '#f8fafc' : '#ecfdf5',
                          border: n.read ? '1px solid #e2e8f0' : '1.5px solid #10b981',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div>
                          <b style={{ fontSize: '14.5px', color: n.read ? '#0f172a' : '#047857', display: 'block' }}>{n.title}</b>
                          <p style={{ fontSize: '14px', color: '#334155', margin: '2px 0' }}>{n.message}</p>
                          <small style={{ fontSize: '12px', color: '#64748b' }}>{new Date(n.createdAt).toLocaleString('en-IN')}</small>
                        </div>
                        {!n.read && (
                          <button className="btn btn-sm btn-outline" onClick={() => setNotifications(markNotificationRead(n.id, user.email))}>
                            Mark Read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Orders History */}
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1.5px solid #e2e8f0' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '18px' }}>Your Printing Orders &amp; Samples</h3>

                <div className="table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Items, Dimensions &amp; Samples</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.filter(o => o.email?.toLowerCase() === user.email?.toLowerCase()).map(order => (
                        <tr key={order.id}>
                          <td>
                            <b style={{ color: '#4f46e5' }}>{order.id}</b>
                            <div style={{ marginTop: '6px' }}>
                              <a
                                href={`${whatsappBaseUrl}?text=${encodeURIComponent(`Hello OM PRINTS, regarding my order ${order.id} (Status: ${order.status})...`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#16a34a', fontWeight: '700', textDecoration: 'none' }}
                              >
                                <MessageCircle size={13} /> WhatsApp
                              </a>
                            </div>
                          </td>
                          <td>{new Date(order.date).toLocaleDateString('en-IN')}</td>
                          <td>
                            {order.items?.map((it, idx) => (
                              <div key={it.uid || idx} style={{ marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9' }}>
                                <b>{it.name} × {it.qty}</b>
                                <div style={{ fontSize: '12.5px', color: '#3730a3', fontWeight: '700' }}>
                                  <Ruler size={12} style={{ display: 'inline', marginRight: '4px' }} />
                                  {formatDimensionsDisplay(it.selectedSize || it.size, it.selectedSizeCm || it.sizeCm)}
                                </div>
                                {it.personalName && <div style={{ fontSize: '12.5px', color: '#475569' }}>Inscription: "{it.personalName}"</div>}
                                {it.photos?.length > 0 && <SavedPhotos item={it} requester={user} />}
                                {order.status === 'Pending' && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline"
                                    style={{ marginTop: '8px' }}
                                    onClick={() => setEditingOrderSample({ order, item: it })}
                                  >
                                    <Edit3 size={13} /> Revise Sample / Notes
                                  </button>
                                )}
                              </div>
                            ))}
                          </td>
                          <td>
                            <b>{money(order.total)}</b>
                            <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '4px' }}>
                              Stage: <b style={{ color: '#4f46e5' }}>{order.productionStage || order.status}</b>
                            </div>
                            {order.trackingNumber && (
                              <div style={{ fontSize: '11px', color: '#0369a1' }}>Track: {order.trackingNumber}</div>
                            )}
                          </td>
                          <td>
                            <span className={`status-pill status-${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                              {order.status}
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '8px' }}>
                              {order.designProofs?.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={() => { setProofModalOrder(order); setProofComment(''); }}
                                >
                                  <Eye size={12} /> Review Proof ({order.designApprovalStatus})
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={() => {
                                  const cloned = (order.items || []).map(it => ({
                                    ...it,
                                    uid: 're-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5)
                                  }));
                                  setCart(prev => [...prev, ...cloned]);
                                  navigate('cart');
                                  notify(`Added ${cloned.length} item(s) from #${order.id} to your cart`);
                                }}
                              >
                                <RotateCcw size={12} /> Reorder
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={() => window.print()}
                              >
                                <FileText size={12} /> GST Invoice
                              </button>
                            </div>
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

              {/* Customer Custom Quotations Section */}
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1.5px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>
                    <FileText size={18} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
                    Custom &amp; Bulk Quotations ({quotations.length})
                  </h3>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => setQuoteModalOpen(true)}>
                    <Plus size={14} /> Request Quotation
                  </button>
                </div>

                {quotations.length === 0 ? (
                  <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0 }}>
                    Need bulk pricing or custom dimensions? Submit a quotation request and Super Admin will send an official quote here.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {quotations.map(q => (
                      <div key={q.id} style={{ padding: '14px', border: '1.5px solid #e2e8f0', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                          <b>{q.id} — {q.productName} (Qty: {q.quantity})</b>
                          <div style={{ fontSize: '12.5px', color: '#475569' }}>{q.specifications}</div>
                          <div style={{ fontSize: '12.5px', marginTop: '4px' }}>
                            Status: <b style={{ color: '#4f46e5' }}>{q.status}</b>
                            {q.quotedTotal > 0 && ` · Quoted Total: ${money(q.quotedTotal)} (incl. ${q.gstRate}% GST)`}
                          </div>
                        </div>
                        {q.status === 'Quoted' && (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              style={{ background: '#16a34a' }}
                              onClick={() => {
                                respondToQuotation(q.id, 'Accepted', 'Accepted by customer', user);
                                setQuotations(getQuotations(user));
                                notify(`Accepted Quotation #${q.id}`);
                              }}
                            >
                              <ThumbsUp size={13} /> Accept Quote
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              style={{ color: '#dc2626' }}
                              onClick={() => {
                                respondToQuotation(q.id, 'Rejected', 'Declined by customer', user);
                                setQuotations(getQuotations(user));
                                notify(`Declined Quotation #${q.id}`);
                              }}
                            >
                              <ThumbsDown size={13} /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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
          onDataSync={syncAllFromDB}
        />
      )}

      {/* ================= FOOTER ================= */}
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div style={{ marginBottom: '12px' }}>
              <BrandLogo variant="full" height={40} />
            </div>
            <p>
              Personalised gifts, handcrafted MDF wall frames, crystal acrylic photo frames, sunboard cutouts, business cards, and commercial print solutions in Bangalore.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
              <a
                href={whatsappGeneralHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: '8px 14px', background: '#16a34a', color: '#ffffff', borderRadius: '20px', fontSize: '12.5px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <MessageCircle size={15} /> WhatsApp Us
              </a>
              <a
                href={settings.instagramUrl || 'https://www.instagram.com/omprints.in/'}
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: '8px 14px', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: '#ffffff', borderRadius: '20px', fontSize: '12.5px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Instagram size={15} /> {settings.instagramHandle || '@omprints.in'}
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Photo Frames &amp; Gifts</h4>
            <ul>
              <li><button onClick={() => { setCategory('Wall Frames'); navigate('shop'); }}>MDF Wall Frames</button></li>
              <li><button onClick={() => { setCategory('Acrylic Frames'); navigate('shop'); }}>Acrylic Photo Frames</button></li>
              <li><button onClick={() => { setCategory('Table Frames'); navigate('shop'); }}>Table Frames</button></li>
              <li><button onClick={() => { setCategory('Sunboard Cutouts'); navigate('shop'); }}>Sunboard Cutouts</button></li>
              <li><button onClick={() => { setCategory('Mugs & Bottles'); navigate('shop'); }}>Ceramic &amp; Magic Mugs</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Commercial Print</h4>
            <ul>
              <li><button onClick={() => { setCategory('Business Cards'); navigate('shop'); }}>Business Cards</button></li>
              <li><button onClick={() => { setCategory('Brochures & Flyers'); navigate('shop'); }}>Brochures &amp; Flyers</button></li>
              <li><button onClick={() => { setCategory('Flex & Banners'); navigate('shop'); }}>Outdoor Flex Banners</button></li>
              <li><button onClick={() => { setCategory('Posters & Large Format'); navigate('shop'); }}>Fine Art Posters</button></li>
              <li><button onClick={() => { setCategory('Packaging & Labels'); navigate('shop'); }}>Custom Packaging</button></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Visit Our Workshop</h4>
            <p style={{ fontSize: '13.5px', lineHeight: '1.7', color: '#475569', marginBottom: '12px' }}>
              {settings.address}
            </p>
            <p style={{ fontSize: '14.5px', color: '#0f172a', fontWeight: '700' }}>
              <Phone size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
              {settings.phone}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 OM PRINTS. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span style={{ cursor: 'pointer' }} onClick={() => notify('OM PRINTS preserves original high-res files for print accuracy.')}>Privacy &amp; Terms</span>
            <span style={{ cursor: 'pointer' }} onClick={() => openAuthModal('admin')}>Admin Portal</span>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Support & AI Print Assistant on Customer Pages */}
      {page !== 'admin' && (
        <>
          <a
            href={whatsappGeneralHref}
            target="_blank"
            rel="noopener noreferrer"
            className="whatsapp-fab"
            aria-label="Chat with OM PRINTS on WhatsApp"
          >
            <MessageCircle size={22} />
            <span>WhatsApp Order Help</span>
          </a>
          <AiAssistantWidget
            user={user}
            onOpenQuote={() => {
              if (!user) {
                openAuthModal('login');
                notify('Please sign in to request a custom quotation.');
              } else {
                setQuoteModalOpen(true);
              }
            }}
          />
        </>
      )}

      {/* ================= MODAL: CUSTOMER DIGITAL PROOF REVIEW ================= */}
      {proofModalOrder && (
        <div className="modal-overlay" onClick={() => setProofModalOrder(null)}>
          <div className="modal-content" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setProofModalOrder(null)} aria-label="Close"><X size={18} /></button>
            <span className="section-tag">DIGITAL PROOF &amp; APPROVAL</span>
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0 8px' }}>Order #{proofModalOrder.id}</h2>
            <div style={{ display: 'grid', gap: '12px', marginBottom: '14px' }}>
              {(proofModalOrder.designProofs || []).map(prf => (
                <div key={prf.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <b>Version #{prf.version}</b>
                    <span className="status-pill status-confirmed">{prf.status}</span>
                  </div>
                  {prf.proofDataUrl && (
                    <img src={prf.proofDataUrl} alt={`Proof v${prf.version}`} style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '8px', background: '#f8fafc', marginBottom: '8px' }} />
                  )}
                  <p style={{ fontSize: '13px', color: '#475569', margin: 0 }}>{prf.versionNote}</p>
                  {prf.status === 'Awaiting Customer Approval' && (
                    <div style={{ marginTop: '10px', display: 'grid', gap: '8px' }}>
                      <input
                        className="form-control"
                        placeholder="Add approval note or revision instructions..."
                        value={proofComment}
                        onChange={e => setProofComment(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          style={{ background: '#16a34a' }}
                          onClick={() => {
                            const updated = respondToDesignProof(proofModalOrder.id, prf.id, { decision: 'Approved', comment: proofComment }, user);
                            setOrders(updated);
                            setNotifications(getNotificationsForCustomer(user.email));
                            setProofModalOrder(null);
                            notify('Digital proof approved! Production can proceed.');
                          }}
                        >
                          <ThumbsUp size={14} /> Approve Design
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                          onClick={() => {
                            const updated = respondToDesignProof(proofModalOrder.id, prf.id, { decision: 'Revision Requested', comment: proofComment }, user);
                            setOrders(updated);
                            setNotifications(getNotificationsForCustomer(user.email));
                            setProofModalOrder(null);
                            notify('Revision request sent to OM PRINTS.');
                          }}
                        >
                          <ThumbsDown size={14} /> Request Revision
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: REQUEST CUSTOM QUOTATION ================= */}
      {quoteModalOpen && user && (
        <div className="modal-overlay" onClick={() => setQuoteModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setQuoteModalOpen(false)} aria-label="Close"><X size={18} /></button>
            <span className="section-tag">BULK &amp; CUSTOM QUOTATION</span>
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0 14px' }}>Request Custom Quote</h2>
            <form
              onSubmit={e => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                createQuotationRequest({
                  productName: fd.get('productName'),
                  quantity: Number(fd.get('quantity')),
                  specifications: fd.get('specifications')
                }, user);
                setQuotations(getQuotations(user));
                setQuoteModalOpen(false);
                notify('Quotation request submitted to Super Admin!');
              }}
              style={{ display: 'grid', gap: '12px' }}
            >
              <div className="form-group">
                <label>Product / Requirement</label>
                <input className="form-control" name="productName" placeholder="e.g. 500 Corporate Welcome Kits / Custom Acrylic" required />
              </div>
              <div className="form-group">
                <label>Quantity</label>
                <input className="form-control" name="quantity" type="number" min="1" defaultValue="100" required />
              </div>
              <div className="form-group">
                <label>Specifications (Dimensions, GSM, Material, Finishing)</label>
                <textarea className="form-control" name="specifications" rows="3" placeholder="Describe dimensions, paper/material GSM, lamination, delivery deadline..." required />
              </div>
              <button type="submit" className="btn btn-primary btn-full">Submit Quotation Request</button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: AUTHENTICATION ================= */}
      {authModal && (
        <div className="modal-overlay" onClick={() => setAuthModal(false)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setAuthModal(false)} aria-label="Close"><X size={18} /></button>

            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                <BrandLogo variant="mark" size={58} />
              </div>
              <span className="section-tag" style={{ letterSpacing: '2px' }}>
                {authMode === 'admin' ? 'ADMINISTRATOR PORTAL' : authMode === 'register' ? 'NEW CUSTOMER REGISTRATION' : 'OM PRINTS ACCOUNT'}
              </span>
              <h2 style={{ fontSize: '26px', fontWeight: '800', marginTop: '4px', color: '#0f172a' }}>
                {authMode === 'admin' ? 'Store Control Access' : authMode === 'register' ? 'Create Your Account' : 'Welcome Back'}
              </h2>
            </div>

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

      {/* ================= MODAL: PRODUCT DETAIL, GALLERY, LIGHTBOX, DYNAMIC SIZES & RECOMMENDATIONS ================= */}
      {selectedProduct && (
        <ProductOrderModal
          product={selectedProduct}
          allProducts={products}
          onClose={() => setSelectedProduct(null)}
          onSelectProduct={nextProd => setSelectedProduct(nextProd)}
          onAdd={addToCart}
          sharedPhoto={sharedPhoto}
          onSharedPhotoChange={setSharedPhoto}
          ownerEmail={user?.email || 'guest'}
          whatsappNumber={settings.whatsappNumber || '919686999333'}
        />
      )}

      {/* ================= MODAL: EDIT CART ITEM SAMPLE / SIZE ================= */}
      {editingCartItem && (
        <div className="modal-overlay" onClick={() => setEditingCartItem(null)}>
          <div className="modal-content wide" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEditingCartItem(null)} aria-label="Close"><X size={18} /></button>
            <span className="section-tag">EDIT CART SAMPLE &amp; SIZE</span>
            <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '12px' }}>{editingCartItem.name}</h2>

            <PhotoCustomizer
              key={editingCartItem.uid}
              product={products.find(p => p.id === editingCartItem.id) || editingCartItem}
              initialState={editingCartItem}
              submitLabel="Save Updated Sample & Size"
              onAdd={(_, updated) => updateCartItem(editingCartItem.uid, updated)}
              ownerEmail={user?.email || 'guest'}
              whatsappNumber={settings.whatsappNumber || '919686999333'}
            />
          </div>
        </div>
      )}

      {/* ================= MODAL: REVISE PENDING ORDER SAMPLE ================= */}
      {editingOrderSample && (
        <div className="modal-overlay" onClick={() => setEditingOrderSample(null)}>
          <div className="modal-content wide" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEditingOrderSample(null)} aria-label="Close"><X size={18} /></button>
            <span className="section-tag">REVISE ORDER SAMPLE ({editingOrderSample.order.id})</span>
            <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '6px' }}>{editingOrderSample.item.name}</h2>
            <p style={{ fontSize: '13.5px', color: '#475569', marginBottom: '12px' }}>
              You can update photos, inscription, and notes while your order is Pending.
            </p>

            <PhotoCustomizer
              key={editingOrderSample.item.uid}
              product={products.find(p => p.id === editingOrderSample.item.id) || editingOrderSample.item}
              initialState={editingOrderSample.item}
              readOnlySize
              submitLabel="Save Revised Sample"
              onAdd={(_, updated) => {
                try {
                  const nextOrders = reviseOrderSample(
                    editingOrderSample.order.id,
                    editingOrderSample.item.uid,
                    updated.photos,
                    updated.personalName,
                    updated.message,
                    user
                  );
                  setOrders(nextOrders);
                  setEditingOrderSample(null);
                  notify(`Sample updated for order ${editingOrderSample.order.id}`);
                  return true;
                } catch (err) {
                  notify(err.message);
                  return false;
                }
              }}
              ownerEmail={user?.email || 'guest'}
              whatsappNumber={settings.whatsappNumber || '919686999333'}
            />
          </div>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
