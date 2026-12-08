import React, { useEffect, useState } from 'react';
import {
  ArrowRight, ChevronLeft, ChevronRight, Sparkles, Star,
  Award, Layers, ShieldCheck, Truck, MessageCircle, Instagram, X, ZoomIn
} from 'lucide-react';

const HERO_SLIDES = [
  {
    id: 'slide-frames',
    image: '/luxury/hero-frames-living.webp',
    eyebrow: 'OM PRINTS ATELIER · BESPOKE FRAMING',
    headline: 'Timeless Custom Photo Frames for Every Wall.',
    description: 'Handcrafted solid MDF & walnut wall collages tailored across 12+ standard dimensions and custom sizes.',
    exploreCat: 'Wall Frames',
    createCat: 'Wall Frames'
  },
  {
    id: 'slide-acrylic',
    image: '/videos/acrylic-frames-poster.webp',
    eyebrow: '5 MM & 8 MM CAST ACRYLIC',
    headline: 'Crystal-Clear Luxury Acrylic Photo Frames.',
    description: 'Vibrant direct UV printing finished in Sparkle, Matte, or Glossy lamination with chrome standoff hardware.',
    exploreCat: 'Acrylic Frames',
    createCat: 'Acrylic Frames'
  },
  {
    id: 'slide-wedding',
    image: '/luxury/custom-creations.webp',
    eyebrow: 'WEDDING & COUPLE KEEPSAKES',
    headline: 'Personalised Couple & Wedding Prints.',
    description: 'Romantic portrait frames and anniversary keepsakes designed to preserve your milestone celebrations.',
    exploreCat: 'Table Frames',
    createCat: 'Wall Frames'
  },
  {
    id: 'slide-canvas',
    image: '/luxury/hero-canvas-art.webp',
    eyebrow: 'MUSEUM-GRADE ARCHIVAL INK',
    headline: 'Large-Format Canvas & Fine Art Prints.',
    description: '12-color archival pigment posters and statement wall art crafted with zero color bleed.',
    exploreCat: 'Posters & Large Format',
    createCat: 'Posters & Large Format'
  },
  {
    id: 'slide-business',
    image: '/luxury/business-branding.webp',
    eyebrow: '300 GSM & PREMIUM METALLIC FOIL',
    headline: 'Elevated Business Cards & Brand Printing.',
    description: 'Crisp 300 GSM business cards with Matte, Glossy, or Raised Metallic Foil and custom packaging suites.',
    exploreCat: 'Business Cards',
    createCat: 'Business Cards'
  }
];

const ANIMATED_CATEGORIES = [
  { label: 'Photo Frames', tag: '12+ Sizes', cat: 'Wall Frames', img: '/products/wl-01.webp' },
  { label: 'Acrylic Frames', tag: '5mm & 8mm', cat: 'Acrylic Frames', img: '/products/acrylic-frame.svg' },
  { label: 'Wooden Frames', tag: 'Desk & Wall', cat: 'Table Frames', img: '/products/tl-01.webp' },
  { label: 'Canvas Prints', tag: 'Archival', cat: 'Posters & Large Format', img: '/luxury/hero-canvas-art.webp' },
  { label: 'Wedding Frames', tag: 'Milestone', cat: 'Wall Frames', img: '/products/wl-06.webp' },
  { label: 'Couple Frames', tag: 'Romantic', cat: 'Wall Frames', img: '/products/wl-04.webp' },
  { label: 'Birthday Frames', tag: 'Celebration', cat: 'Wall Frames', img: '/luxury/gallery-birthday-anniversary.webp' },
  { label: 'Customized Gifts', tag: 'Mugs & More', cat: 'Mugs & Bottles', img: '/products/mug-magic.webp' },
  { label: 'Business Printing', tag: '300 GSM', cat: 'Business Cards', img: '/luxury/business-branding.webp' },
  { label: 'Photo Albums', tag: 'Collections', cat: 'Photo Gifts', img: '/products/led-01.webp' }
];

const GALLERY_SHOWCASE = [
  {
    title: 'Family Photo Frames in Living Rooms',
    subtitle: 'Curated walnut & MDF gallery walls',
    image: '/luxury/hero-frames-living.webp',
    cat: 'Wall Frames'
  },
  {
    title: 'Acrylic Frames on Office Desks',
    subtitle: '5 mm & 8 mm crystal UV clarity',
    image: '/videos/acrylic-frames-poster.webp',
    cat: 'Acrylic Frames'
  },
  {
    title: 'Couple Frames in Romantic Settings',
    subtitle: 'Heartfelt wedding & anniversary suites',
    image: '/luxury/custom-creations.webp',
    cat: 'Table Frames'
  },
  {
    title: 'Large Wall-Mounted Canvas Prints',
    subtitle: 'Exhibition-grade pigment printing',
    image: '/luxury/hero-canvas-art.webp',
    cat: 'Posters & Large Format'
  },
  {
    title: 'Birthday & Anniversary Collections',
    subtitle: 'Multi-photo collages & keepsake boxes',
    image: '/luxury/gallery-birthday-anniversary.webp',
    cat: 'Wall Frames'
  },
  {
    title: 'Luxury Packaging & Gift Suites',
    subtitle: 'Custom rigid cartons & die-cut labels',
    image: '/luxury/packaging-luxury.webp',
    cat: 'Packaging & Labels'
  }
];

function AnimatedCounter({ target, suffix = '' }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 900;
    const stepMs = 25;
    const steps = Math.max(1, Math.round(duration / stepMs));
    const inc = target / steps;
    const id = setInterval(() => {
      start += inc;
      if (start >= target) {
        setVal(target);
        clearInterval(id);
      } else {
        setVal(Math.round(start));
      }
    }, stepMs);
    return () => clearInterval(id);
  }, [target]);
  return <>{val.toLocaleString('en-IN')}{suffix}</>;
}

export default function LuxuryHomepage({
  products,
  wishlist,
  onToggleWishlist,
  onSelectProduct,
  onNavigateShop,
  onCreateDesign,
  settings,
  whatsappGeneralHref,
  ProductCarouselShelf
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [galleryPreview, setGalleryPreview] = useState(null);

  // Auto-advance 5-slide hero slider (respects reduced motion)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const timer = setInterval(() => {
      setSlideIdx(prev => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  // Scroll-triggered reveal animations via lightweight IntersectionObserver
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const els = document.querySelectorAll('.lx-scroll-reveal');
    const obs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <main className="lx2-page">
      {/* 1. CINEMATIC 5-SLIDE ROTATING HERO SLIDER */}
      <section className="lx2-hero" aria-label="Featured Collections Slider">
        {HERO_SLIDES.map((s, idx) => (
          <div
            key={s.id}
            className={`lx2-hero-slide ${idx === slideIdx ? 'active' : ''}`}
            aria-hidden={idx !== slideIdx}
          >
            <img
              src={s.image}
              alt={s.headline}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
            />
          </div>
        ))}
        <div className="lx2-hero-scrim" aria-hidden="true" />

        <div className="lx2-hero-inner" key={activeSlide.id}>
          <span className="lx2-eyebrow">
            <Sparkles size={13} /> {activeSlide.eyebrow}
          </span>
          <h1 className="lx2-hero-title">{activeSlide.headline}</h1>
          <p className="lx2-hero-desc">{activeSlide.description}</p>
          <div className="lx2-hero-actions">
            <button
              type="button"
              className="lx2-btn-primary"
              onClick={() => onNavigateShop(activeSlide.exploreCat)}
            >
              Explore Collection <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="lx2-btn-ivory"
              onClick={() => onCreateDesign(activeSlide.createCat)}
            >
              Create Your Design
            </button>
          </div>
        </div>

        {/* Slider Controls */}
        <button
          type="button"
          className="lx2-slider-arrow prev"
          onClick={() => setSlideIdx(i => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous hero slide"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="lx2-slider-arrow next"
          onClick={() => setSlideIdx(i => (i + 1) % HERO_SLIDES.length)}
          aria-label="Next hero slide"
        >
          <ChevronRight size={20} />
        </button>
        <div className="lx2-slider-dots" role="tablist" aria-label="Hero slides">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === slideIdx}
              aria-label={`Slide ${idx + 1}: ${s.headline}`}
              className={`lx2-dot ${idx === slideIdx ? 'active' : ''}`}
              onClick={() => setSlideIdx(idx)}
            />
          ))}
        </div>
      </section>

      {/* 2. ANIMATED COUNTERS & TRUST STRIP */}
      <section className="lx2-counters-band lx-scroll-reveal">
        <div className="lx2-counters-grid">
          <div className="lx2-counter-card">
            <Award size={22} color="#9a6e17" />
            <b><AnimatedCounter target={4800} suffix="+" /></b>
            <span>Custom Orders Delivered</span>
          </div>
          <div className="lx2-counter-card">
            <Layers size={22} color="#4f46e5" />
            <b><AnimatedCounter target={12} suffix="+ Sizes" /></b>
            <span>4×6 in to 20×30 in &amp; Custom</span>
          </div>
          <div className="lx2-counter-card">
            <Truck size={22} color="#06b6d4" />
            <b>24–48 hrs</b>
            <span>Express Bengaluru Dispatch</span>
          </div>
          <div className="lx2-counter-card">
            <ShieldCheck size={22} color="#16a34a" />
            <b><AnimatedCounter target={100} suffix="%" /></b>
            <span>Original Print-DPI Preserved</span>
          </div>
        </div>
      </section>

      {/* 3. ANIMATED 10-CATEGORY SHOWCASE */}
      <section className="section lx-scroll-reveal">
        <div className="section-header">
          <div>
            <span className="section-tag">CURATED CATEGORIES</span>
            <h2 className="section-title">Explore Printing &amp; Framing Collections</h2>
            <p className="section-subtitle">Select any category to customize dimensions, upload high-resolution photos, and preview live samples.</p>
          </div>
          <button className="btn btn-sm btn-outline" onClick={() => onNavigateShop('All Products')}>
            View All Products <ArrowRight size={14} />
          </button>
        </div>

        <div className="lx2-cat-grid">
          {ANIMATED_CATEGORIES.map(item => (
            <button
              key={item.label}
              type="button"
              className="lx2-cat-card"
              onClick={() => onNavigateShop(item.cat)}
            >
              <div className="lx2-cat-media">
                <span className="lx2-cat-pill">{item.tag}</span>
                <img src={item.img} alt={item.label} loading="lazy" />
              </div>
              <div className="lx2-cat-foot">
                <b>{item.label}</b>
                <ArrowRight size={15} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. CINEMATIC PHOTO FRAME GALLERY */}
      <section className="lx2-gallery-band lx-scroll-reveal">
        <div className="section" style={{ paddingTop: '56px', paddingBottom: '56px' }}>
          <div className="section-header">
            <div>
              <span className="section-tag">INTERIOR INSPIRATION</span>
              <h2 className="section-title">Cinematic Photo Frame Gallery</h2>
              <p className="section-subtitle">Realistic home, bedroom, wedding, and executive office showcases crafted by OM PRINTS.</p>
            </div>
          </div>

          <div className="lx2-gallery-grid">
            {GALLERY_SHOWCASE.map(g => (
              <article
                key={g.title}
                className="lx2-gallery-card"
                onClick={() => setGalleryPreview(g)}
              >
                <img src={g.image} alt={g.title} loading="lazy" />
                <div className="lx2-gallery-overlay">
                  <span className="lx2-gallery-zoom"><ZoomIn size={14} /> Preview</span>
                  <h3>{g.title}</h3>
                  <p>{g.subtitle}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LIVE INTERACTIVE PRODUCT SHOWCASE CAROUSELS (Connected to DB) */}
      <div className="lx-scroll-reveal">
        <ProductCarouselShelf
          eyebrow="HANDCRAFTED WALL & TABLE FRAMES"
          title="Custom MDF, Couple & Birthday Frames"
          subtitle="Click any frame to customize dimensions, zoom, rotate, and preview your family photographs."
          items={products.filter(p => p.active !== false && ['Wall Frames', 'Table Frames'].includes(p.cat))}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onSelectProduct={onSelectProduct}
          onSeeAll={() => onNavigateShop('Wall Frames')}
        />
      </div>

      <div className="lx-scroll-reveal">
        <ProductCarouselShelf
          eyebrow="ACRYLICS, GIFTS & MUGS"
          title="Luxury Acrylics, Clocks & Personalized Gifts"
          subtitle="5 mm & 8 mm acrylic wall frames, ceramic magic mugs, illuminated LED frames & trophies."
          items={products.filter(p =>
            p.active !== false &&
            ['Acrylic Frames', 'Mugs & Bottles', 'Clocks', 'Photo Gifts', 'Keychains', 'Trophies'].includes(p.cat)
          )}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onSelectProduct={onSelectProduct}
          onSeeAll={() => onNavigateShop('Acrylic Frames')}
        />
      </div>

      {/* 6. COMMERCIAL & CORPORATE PRINTING FEATURE BAND (Unique Visuals) */}
      <section className="section lx-scroll-reveal">
        <div className="lx2-biz-split">
          <div className="lx2-biz-media">
            <img src="/luxury/business-branding.webp" alt="300 GSM Business Cards and Gold Foil Branding" loading="lazy" />
          </div>
          <div className="lx2-biz-content">
            <span className="section-tag">PROFESSIONAL BUSINESS PRINTING</span>
            <h2 className="section-title">300 GSM Business Cards, Brochures &amp; Packaging</h2>
            <p className="section-subtitle" style={{ marginBottom: '20px' }}>
              Configure paper &amp; material (300 GSM, 130 GSM, 90 GSM, Art Paper, Silk), Matte or Glossy lamination, and Premium Raised Metallic Foil with instant pricing.
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => onNavigateShop('Business Cards')}>
                Order Business Cards <ArrowRight size={16} />
              </button>
              <button type="button" className="btn btn-outline" onClick={() => onNavigateShop('Brochures & Flyers')}>
                Brochures &amp; Stationery
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="lx-scroll-reveal">
        <ProductCarouselShelf
          eyebrow="COMMERCIAL PRINT STUDIO"
          title="Visiting Cards, Brochures, Packaging & Signage"
          subtitle="Engineered for vibrant CMYK accuracy, contour-cut sunboards, and custom cartons."
          items={products.filter(p =>
            p.active !== false &&
            ['Business Cards', 'Brochures & Flyers', 'Sunboard Cutouts', 'Flex & Banners', 'Posters & Large Format', 'Packaging & Labels', 'Corporate Stationery'].includes(p.cat)
          )}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onSelectProduct={onSelectProduct}
          onSeeAll={() => onNavigateShop('Business Cards')}
        />
      </div>

      {/* 7. FINALE BRAND CTA */}
      <section className="lx2-finale lx-scroll-reveal">
        <div style={{ maxWidth: '780px', margin: '0 auto', textAlign: 'center' }}>
          <span className="section-tag">OM PRINTS · BENGALURU &amp; PAN-INDIA</span>
          <h2 className="lx2-finale-title">Crafted to Frame Every Memory &amp; Elevate Every Brand.</h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', marginTop: '24px' }}>
            <button type="button" className="lx2-btn-primary" onClick={() => onNavigateShop('All Products')}>
              Explore Full Catalogue <ArrowRight size={17} />
            </button>
            <a href={whatsappGeneralHref} target="_blank" rel="noopener noreferrer" className="lx2-btn-ivory" style={{ textDecoration: 'none', color: '#15803d', borderColor: '#86efac' }}>
              <MessageCircle size={17} /> Chat on WhatsApp
            </a>
            <a href={settings.instagramUrl || 'https://www.instagram.com/omprints24?cnvx=MXB3cmdiN202OWtldA=='} target="_blank" rel="noopener noreferrer" className="lx2-btn-ivory" style={{ textDecoration: 'none', color: '#be185d', borderColor: '#f9a8d4' }}>
              <Instagram size={17} /> {settings.instagramHandle || '@omprints24'}
            </a>
          </div>
        </div>
      </section>

      {/* Gallery Lightbox Modal */}
      {galleryPreview && (
        <div className="modal-overlay" onClick={() => setGalleryPreview(null)}>
          <div className="modal-content wide" style={{ maxWidth: '820px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setGalleryPreview(null)} aria-label="Close"><X size={18} /></button>
            <span className="section-tag">GALLERY INSPIRATION</span>
            <h3 style={{ fontSize: '22px', fontWeight: '800', margin: '4px 0 12px' }}>{galleryPreview.title}</h3>
            <img
              src={galleryPreview.image}
              alt={galleryPreview.title}
              style={{ width: '100%', maxHeight: '60vh', objectFit: 'cover', borderRadius: '14px', marginBottom: '16px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <span style={{ color: '#475569', fontSize: '14.5px' }}>{galleryPreview.subtitle}</span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const targetCat = galleryPreview.cat;
                  setGalleryPreview(null);
                  onNavigateShop(targetCat);
                }}
              >
                Shop {galleryPreview.cat} <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
