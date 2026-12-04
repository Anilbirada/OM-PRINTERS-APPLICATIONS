import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight, Sparkles, Layers, Award, MessageCircle, Instagram
} from 'lucide-react';
import ThreeLuxuryScene from './ThreeLuxuryScenes.jsx';

gsap.registerPlugin(ScrollTrigger);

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
  const rootRef = useRef(null);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.lx-hero-stagger', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out'
      });

      gsap.utils.toArray('.lx-reveal-section').forEach(section => {
        const items = section.querySelectorAll('.lx-reveal-item');
        if (!items.length) return;
        gsap.from(items, {
          y: 36,
          opacity: 0,
          duration: 0.85,
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true
          }
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const scrollToSection = id => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main ref={rootRef} className="lx-page">
      {/* FULL-SCREEN HERO EXPERIENCE */}
      <section className="lx-hero">
        <div className="lx-hero-canvas-layer">
          <ThreeLuxuryScene
            variant="hero"
            fallbackImage="/luxury/business-branding.jpg"
            fallbackAlt="OM PRINTS 3D Luxury Printing Atelier"
          />
        </div>
        <div className="lx-hero-scrim" aria-hidden="true" />

        <div className="lx-hero-content">
          <span className="lx-eyebrow lx-hero-stagger">
            <Sparkles size={13} /> OM PRINTS ATELIER · BESPOKE PRINT &amp; BRANDING
          </span>
          <h1 className="lx-hero-title lx-hero-stagger">
            Where Creativity Meets{' '}
            <em>Extraordinary Printing.</em>
          </h1>
          <p className="lx-hero-subtitle lx-hero-stagger">
            Transforming Ideas into Premium Printing Experiences.
          </p>
          <div className="lx-hero-actions lx-hero-stagger">
            <button
              type="button"
              className="lx-btn-gold"
              onClick={() => onNavigateShop('All Products')}
            >
              Explore Our Collection <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="lx-btn-ivory"
              onClick={onCreateDesign}
            >
              Create Your Design
            </button>
          </div>
        </div>

        <button
          type="button"
          className="lx-scroll-cue"
          onClick={() => scrollToSection('lx-sec-1')}
          aria-label="Scroll to Luxury Printing"
        >
          <span>SCROLL TO DISCOVER</span>
          <i />
        </button>
      </section>

      {/* SECTION 1 – LUXURY PRINTING */}
      <section id="lx-sec-1" className="lx-fullscreen-section lx-ivory-bg lx-reveal-section">
        <div className="lx-split-grid">
          <div className="lx-copy-col lx-reveal-item">
            <span className="lx-section-num">01 · LUXURY PRINTING</span>
            <h2 className="lx-section-heading">
              Archival Craftsmanship in Every Layer.
            </h2>
            <p className="lx-section-desc">
              Museum-grade pigments, crystal cast acrylic, and precision-milled MDF substrates crafted with zero compromise on colour depth or longevity.
            </p>
            <div className="lx-inline-links">
              <button type="button" className="lx-btn-dark" onClick={() => onNavigateShop('Acrylic Frames')}>
                Explore Acrylic &amp; Wall Frames <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="lx-visual-col lx-reveal-item">
            <div className="lx-3d-frame">
              <ThreeLuxuryScene
                variant="showcase"
                fallbackImage="/luxury/custom-creations.jpg"
                fallbackAlt="Floating Luxury Printed Collection"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 – BUSINESS BRANDING */}
      <section id="lx-sec-2" className="lx-fullscreen-section lx-champagne-bg lx-reveal-section">
        <div className="lx-split-grid lx-reverse-desktop">
          <div className="lx-copy-col lx-reveal-item">
            <span className="lx-section-num">02 · BUSINESS BRANDING</span>
            <h2 className="lx-section-heading">
              Tactile Identity Built to Command Respect.
            </h2>
            <p className="lx-section-desc">
              450 GSM velvet-touch business cards, metallic gold foil edges, embossed crests, and executive corporate stationery engineered for unforgettable first impressions.
            </p>
            <div className="lx-inline-links">
              <button type="button" className="lx-btn-dark" onClick={() => onNavigateShop('Business Cards')}>
                Configure Business Cards <ArrowRight size={16} />
              </button>
              <button type="button" className="lx-btn-ghost" onClick={() => onNavigateShop('Corporate Stationery')}>
                Corporate Stationery
              </button>
            </div>
          </div>

          <div className="lx-visual-col lx-reveal-item">
            <div className="lx-editorial-card">
              <img
                src="/luxury/business-branding.jpg"
                alt="Luxury embossed business cards with metallic gold foil edges"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 – PREMIUM PACKAGING */}
      <section id="lx-sec-3" className="lx-fullscreen-section lx-ivory-bg lx-reveal-section">
        <div className="lx-split-grid">
          <div className="lx-copy-col lx-reveal-item">
            <span className="lx-section-num">03 · PREMIUM PACKAGING</span>
            <h2 className="lx-section-heading">
              Unboxing Elevated into Brand Theatre.
            </h2>
            <p className="lx-section-desc">
              Interactive rigid presentation boxes, custom die-cut carton sleeves, and waterproof metallic roll labels tailored to elevate your product from shelf to doorstep.
            </p>
            <div className="lx-inline-links">
              <button type="button" className="lx-btn-dark" onClick={() => onNavigateShop('Packaging & Labels')}>
                Explore Custom Packaging <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="lx-visual-col lx-reveal-item">
            <div className="lx-3d-frame">
              <ThreeLuxuryScene
                variant="packaging"
                fallbackImage="/luxury/packaging-luxury.jpg"
                fallbackAlt="3D Opening Luxury Packaging Box"
              />
              <div className="lx-floating-thumb">
                <img src="/luxury/packaging-luxury.jpg" alt="Bespoke Packaging Studio" loading="lazy" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 – CREATIVE MARKETING */}
      <section id="lx-sec-4" className="lx-fullscreen-section lx-obsidian-bg lx-reveal-section">
        <div className="lx-split-grid lx-reverse-desktop">
          <div className="lx-copy-col lx-reveal-item">
            <span className="lx-section-num lx-gold-text">04 · CREATIVE MARKETING</span>
            <h2 className="lx-section-heading lx-light-text">
              Bold Formats That Own Every Room.
            </h2>
            <p className="lx-section-desc lx-light-muted">
              Machine-creased tri-fold brochures, archival exhibition posters, 5mm contour-cut sunboard standees, and high-definition large-format banners.
            </p>
            <div className="lx-inline-links">
              <button type="button" className="lx-btn-gold" onClick={() => onNavigateShop('Brochures & Flyers')}>
                Brochures &amp; Posters <ArrowRight size={16} />
              </button>
              <button type="button" className="lx-btn-ivory" onClick={() => onNavigateShop('Flex & Banners')}>
                Banners &amp; Signage
              </button>
            </div>
          </div>

          <div className="lx-visual-col lx-reveal-item">
            <div className="lx-video-stage">
              <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster="/videos/acrylic-frames-poster.webp"
                aria-label="Creative Marketing & Large Format Showcase"
              >
                <source src="/videos/acrylic-frames.mp4" type="video/mp4" />
                <source src="/videos/mdf-frames.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 – CUSTOM CREATIONS */}
      <section id="lx-sec-5" className="lx-fullscreen-section lx-ivory-bg lx-reveal-section">
        <div className="lx-split-grid">
          <div className="lx-copy-col lx-reveal-item">
            <span className="lx-section-num">05 · CUSTOM CREATIONS</span>
            <h2 className="lx-section-heading">
              Bespoke Keepsakes &amp; Personalised Suites.
            </h2>
            <p className="lx-section-desc">
              From bespoke gold-foil invitations and custom-dimension MDF collages to crystal acrylic desk blocks—design online in Studio or configure custom dimensions directly on any product.
            </p>
            <div className="lx-inline-links">
              <button type="button" className="lx-btn-dark" onClick={onCreateDesign}>
                Customize Photo Frames <ArrowRight size={16} />
              </button>
              <button type="button" className="lx-btn-ghost" onClick={() => onNavigateShop('Wall Frames')}>
                Explore Custom Frames
              </button>
            </div>
          </div>

          <div className="lx-visual-col lx-reveal-item">
            <div className="lx-editorial-card">
              <img
                src="/luxury/custom-creations.jpg"
                alt="Embossed bespoke invitations, crystal acrylic block, and editorial brochures"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* LIVE CURATED COLLECTION SHELVES (Connected to Actual DB Catalogue) */}
      <section id="lx-collection" className="lx-collection-band">
        <ProductCarouselShelf
          eyebrow="CURATED ATELIER COLLECTION"
          title="Personalised Photo Gifts & Acrylics"
          subtitle="Click any item to select custom dimensions, upload print-ready artwork, and preview your sample."
          items={products.filter(p =>
            p.active !== false &&
            ['Acrylic Frames', 'Mugs & Bottles', 'Table Frames', 'Clocks', 'Photo Gifts', 'Keychains', 'Trophies'].includes(p.cat)
          )}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onSelectProduct={onSelectProduct}
          onSeeAll={() => onNavigateShop('All Products')}
        />

        <ProductCarouselShelf
          eyebrow="ARCHITECTURAL WALL ART & COMMERCIAL"
          title="MDF Collages & Business Branding"
          subtitle="Precision-cut wall frames, 450 GSM business cards, sunboard cutouts, and luxury packaging."
          items={products.filter(p =>
            p.active !== false &&
            ['Wall Frames', 'Business Cards', 'Sunboard Cutouts', 'Brochures & Flyers', 'Flex & Banners', 'Posters & Large Format', 'Packaging & Labels', 'Corporate Stationery'].includes(p.cat)
          )}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onSelectProduct={onSelectProduct}
          onSeeAll={() => onNavigateShop('Wall Frames')}
        />
      </section>

      {/* SECTION 6 – FINAL BRAND EXPERIENCE */}
      <section className="lx-finale-section lx-reveal-section">
        <div className="lx-finale-inner lx-reveal-item">
          <div className="lx-finale-pillars">
            <span><Award size={15} /> Roland &amp; Canon Archival Press</span>
            <span><Layers size={15} /> 12+ Dimensions &amp; Custom Sizes</span>
          </div>
          <h2 className="lx-finale-title">Make Your Brand Impossible to Ignore.</h2>
          <p className="lx-finale-sub">
            Trusted by Bengaluru businesses, studios, and families for extraordinary print precision and 24–48 hour express dispatch.
          </p>
          <div className="lx-hero-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="lx-btn-gold" onClick={() => onNavigateShop('All Products')}>
              Start Your Printing Journey <ArrowRight size={18} />
            </button>
            <a href={whatsappGeneralHref} target="_blank" rel="noopener noreferrer" className="lx-btn-ivory" style={{ textDecoration: 'none' }}>
              <MessageCircle size={17} /> WhatsApp Concierge
            </a>
            <a href={settings.instagramUrl || 'https://www.instagram.com/omprints24?cnvx=MXB3cmdiN202OWtldA=='} target="_blank" rel="noopener noreferrer" className="lx-btn-ivory" style={{ textDecoration: 'none' }}>
              <Instagram size={17} /> {settings.instagramHandle || '@omprints24'}
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
