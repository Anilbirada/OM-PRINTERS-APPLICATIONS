// Database Layer for OM PRINTS
// LocalStorage-backed persistent state with schema validation, trusted price calculation,
// dynamic size options, sample indexing, custom size requests, order approval notifications,
// Web Crypto SHA-256 password hashing, and audit logging.

const DB_KEYS = {
  PRODUCTS: 'om_products',
  ORDERS: 'om_orders',
  ACCOUNTS: 'om_accounts',
  PAYMENTS: 'om_admin_payments',
  SETTINGS: 'om_admin_settings',
  AUDIT: 'om_audit_log',
  SAMPLES: 'om_samples',
  NOTIFICATIONS: 'om_notifications',
  CUSTOM_SIZES: 'om_custom_size_requests'
};

// Web Crypto SHA-256 password hashing with safe fallback for non-HTTPS LAN previews
export async function hashPassword(password, salt = 'om_salt_2026') {
  if (!password) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const textBuffer = new TextEncoder().encode(password + ':' + salt);
    const hashBuffer = await crypto.subtle.digest('SHA-256', textBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback hash only when Web Crypto subtle is unavailable
  let h = 2166136261;
  const input = password + ':' + salt;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fallback_' + (h >>> 0).toString(16).padStart(8, '0');
}

export async function verifyPassword(inputPassword, storedHashOrPlain, salt = 'om_salt_2026') {
  if (!inputPassword || !storedHashOrPlain) return false;
  if (storedHashOrPlain === inputPassword) return true;
  const computed = await hashPassword(inputPassword, salt);
  return computed === storedHashOrPlain;
}

// Client-requested Standard Print & Frame Sizes with explicit Inch & Centimetre measurements
export const STANDARD_SIZES = [
  { label: '4 × 6 in', short: '4 × 6', sizeCm: '10.2 × 15.2 cm' },
  { label: '6 × 8 in', short: '6 × 8', sizeCm: '15.2 × 20.3 cm' },
  { label: '8 × 10 in', short: '8 × 10', sizeCm: '20.3 × 25.4 cm' },
  { label: '8 × 12 in', short: '8 × 12', sizeCm: '20.3 × 30.5 cm' },
  { label: '12 × 15 in', short: '12 × 15', sizeCm: '30.5 × 38.1 cm' },
  { label: '12 × 18 in', short: '12 × 18', sizeCm: '30.5 × 45.7 cm' },
  { label: '16 × 20 in', short: '16 × 20', sizeCm: '40.6 × 50.8 cm' },
  { label: '16 × 24 in', short: '16 × 24', sizeCm: '40.6 × 61.0 cm' },
  { label: '20 × 24 in', short: '20 × 24', sizeCm: '50.8 × 61.0 cm' },
  { label: '20 × 30 in', short: '20 × 30', sizeCm: '50.8 × 76.2 cm' },
  { label: 'A4', short: 'A4', sizeCm: '21.0 × 29.7 cm (8.3 × 11.7 in)' },
  { label: 'A3', short: 'A3', sizeCm: '29.7 × 42.0 cm (11.7 × 16.5 in)' }
];

// Convert inch dimension string like "17 × 20 in" to cm cleanly
export function convertInchesToCm(sizeStr) {
  if (!sizeStr) return '';
  const std = STANDARD_SIZES.find(s => s.label === sizeStr || s.short === sizeStr);
  if (std) return std.sizeCm;
  const match = String(sizeStr).match(/(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*in/i);
  if (!match) return '';
  const wCm = (parseFloat(match[1]) * 2.54).toFixed(1);
  const hCm = (parseFloat(match[2]) * 2.54).toFixed(1);
  return `${wCm} × ${hCm} cm`;
}

export function formatDimensionsDisplay(sizeLabel, sizeCm) {
  if (!sizeLabel) return 'Standard';
  const cm = sizeCm || convertInchesToCm(sizeLabel);
  if (cm && !String(sizeLabel).includes('cm')) {
    return `${sizeLabel} (${cm})`;
  }
  return sizeLabel;
}

// Helper to build standard configurable MDF / Frame size list while preserving the product's primary catalogue size & price
function buildFrameSizes(primaryLabel, primaryPrice, multiplier = 1) {
  const baseSizes = [
    { label: '4 × 6 in', sizeCm: '10.2 × 15.2 cm', price: Math.round(199 * multiplier), enabled: true },
    { label: '6 × 8 in', sizeCm: '15.2 × 20.3 cm', price: Math.round(249 * multiplier), enabled: true },
    { label: '8 × 10 in', sizeCm: '20.3 × 25.4 cm', price: Math.round(349 * multiplier), enabled: true },
    { label: '8 × 12 in', sizeCm: '20.3 × 30.5 cm', price: Math.round(399 * multiplier), enabled: true },
    { label: '12 × 15 in', sizeCm: '30.5 × 38.1 cm', price: Math.round(549 * multiplier), enabled: true },
    { label: '12 × 18 in', sizeCm: '30.5 × 45.7 cm', price: Math.round(649 * multiplier), enabled: true },
    { label: '16 × 20 in', sizeCm: '40.6 × 50.8 cm', price: Math.round(799 * multiplier), enabled: true },
    { label: '16 × 24 in', sizeCm: '40.6 × 61.0 cm', price: Math.round(949 * multiplier), enabled: true },
    { label: '20 × 24 in', sizeCm: '50.8 × 61.0 cm', price: Math.round(1099 * multiplier), enabled: true },
    { label: '20 × 30 in', sizeCm: '50.8 × 76.2 cm', price: Math.round(1299 * multiplier), enabled: true },
    { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: Math.round(329 * multiplier), enabled: true },
    { label: 'A3', sizeCm: '29.7 × 42.0 cm', price: Math.round(599 * multiplier), enabled: true }
  ];

  if (!primaryLabel) return baseSizes;
  const primaryCm = convertInchesToCm(primaryLabel) || '';
  const withoutDup = baseSizes.filter(s => s.label !== primaryLabel);
  return [{ label: primaryLabel, sizeCm: primaryCm, price: primaryPrice, enabled: true, isDefault: true }, ...withoutDup];
}

// Initial Comprehensive Product Catalog
// Note: Preserves all original OM PRINTS catalogue items & prices; removes Invitation Cards;
// keeps only confirmed BIZ-01 in Business Cards (second design pending owner confirmation);
// adds Acrylic Frames and Sunboard Cutout.
export const SEED_PRODUCTS = [
  // Confirmed Commercial Business Card (Only BIZ-01; second design pending owner confirmation)
  {
    id: 'BIZ-01',
    name: 'Premium Velvet Business Cards',
    cat: 'Business Cards',
    price: 499,
    size: '3.5 × 2.0 in',
    sizeCm: '8.9 × 5.1 cm',
    tag: 'Bestseller',
    desc: '450 GSM velvet touch cardstock with optional raised gold/silver metallic foil embellishment.',
    specifications: ['450 GSM Art Card', 'Velvet Soft-Touch Lamination', 'Raised Metallic Foil Options', 'Round or Sharp Corners', 'Pack of 100/500/1000'],
    minQty: 100,
    unit: 'cards',
    image: '/products/biz-card.svg',
    color: '#dce8fb',
    active: true
  },

  // Acrylic Photo Frames (New Category)
  {
    id: 'ACR-01',
    name: 'Crystal Clear Acrylic Wall Frame',
    cat: 'Acrylic Frames',
    price: 899,
    size: '12 × 18 in',
    sizeCm: '30.5 × 45.7 cm',
    tag: 'New',
    desc: 'High-gloss 8mm cast acrylic wall photo frame with HD UV direct printing and chrome standoff mounting bolts.',
    specifications: ['8mm Crystal Clear Cast Acrylic', 'Direct UV Fade-Proof Printing', '4 Chrome Standoff Wall Bolts Included', 'Diamond-Polished Edges'],
    sizeOptions: buildFrameSizes('12 × 18 in', 899, 1.25),
    supportsCustomSize: true,
    customizable: true,
    image: '/products/acrylic-frame.svg',
    color: '#e0f2fe',
    active: true
  },
  {
    id: 'ACR-02',
    name: 'Magnetic Acrylic Desk Photo Block',
    cat: 'Acrylic Frames',
    price: 549,
    size: '6 × 8 in',
    sizeCm: '15.2 × 20.3 cm',
    tag: 'Popular',
    desc: 'Freestanding 20mm thick optical crystal acrylic desk photo block with corner neodymium magnets.',
    specifications: ['20mm Freestanding Optical Acrylic', '4 Corner Strong Magnets', 'Easy Photo Swap or Direct UV Print', 'Gift Box Ready'],
    sizeOptions: [
      { label: '4 × 6 in', sizeCm: '10.2 × 15.2 cm', price: 399, enabled: true },
      { label: '6 × 8 in', sizeCm: '15.2 × 20.3 cm', price: 549, enabled: true, isDefault: true },
      { label: '8 × 10 in', sizeCm: '20.3 × 25.4 cm', price: 699, enabled: true },
      { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 799, enabled: true }
    ],
    supportsCustomSize: true,
    customizable: true,
    image: '/products/acrylic-desk.svg',
    color: '#fce7f3',
    active: true
  },

  // Sunboard Cutout (New Product)
  {
    id: 'SUN-01',
    name: 'Custom Die-Cut Sunboard Cutout',
    cat: 'Sunboard Cutouts',
    price: 499,
    size: '12 × 18 in',
    sizeCm: '30.5 × 45.7 cm',
    tag: 'Custom Cutout',
    desc: 'Rigid 5mm PVC foam sunboard photo cutout or event standee with precision contour die-cutting and waterproof matte vinyl print.',
    specifications: ['5mm High-Density Rigid Sunboard', 'Precision Contour Die-Cut Shape', 'Matte Scratch-Resistant Lamination', 'Optional Table/Floor Standee Easel'],
    sizeOptions: [
      { label: '8 × 12 in', sizeCm: '20.3 × 30.5 cm', price: 349, enabled: true },
      { label: '12 × 18 in', sizeCm: '30.5 × 45.7 cm', price: 499, enabled: true, isDefault: true },
      { label: '16 × 24 in', sizeCm: '40.6 × 61.0 cm', price: 799, enabled: true },
      { label: '20 × 30 in', sizeCm: '50.8 × 76.2 cm', price: 1099, enabled: true },
      { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 329, enabled: true },
      { label: 'A3', sizeCm: '29.7 × 42.0 cm', price: 479, enabled: true }
    ],
    supportsCustomSize: true,
    customizable: true,
    image: '/products/sunboard-cutout.svg',
    color: '#fef3c7',
    active: true
  },

  // Other Commercial Print Services
  {
    id: 'BRO-01',
    name: 'Gloss & Matte Tri-Fold Brochures',
    cat: 'Brochures & Flyers',
    price: 899,
    size: 'A4',
    sizeCm: '21.0 × 29.7 cm',
    tag: 'Popular',
    desc: 'High-impact promotional trifold brochures printed on 170-300 GSM premium gloss/matte art paper.',
    specifications: ['170/250/300 GSM Art Paper', 'Precision Machine Creased', 'Full Color Both Sides (CMYK)', 'High Gloss or Silky Matte Finish'],
    sizeOptions: [
      { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 899, enabled: true, isDefault: true },
      { label: 'A3', sizeCm: '29.7 × 42.0 cm', price: 1399, enabled: true }
    ],
    minQty: 50,
    unit: 'brochures',
    image: '/products/brochure-tri.svg',
    color: '#e8ddfa',
    active: true
  },
  {
    id: 'FLX-01',
    name: 'Outdoor Weatherproof Flex & Vinyl Banners',
    cat: 'Flex & Banners',
    price: 650,
    size: '6 × 3 ft',
    sizeCm: '182.9 × 91.4 cm',
    tag: 'Heavy Duty',
    desc: 'Heavy-grade star flex banner printed with UV-resistant solvent inks. Fitted with brass eyelets.',
    specifications: ['340 GSM Heavy Star Flex', 'Fade-Resistant Eco-Solvent / UV Inks', 'Heat-Welded Reinforced Edges', 'Brass Eyelets Every 2 Feet'],
    minQty: 1,
    unit: 'banner',
    image: '/products/flex-banner.svg',
    color: '#d9e7dc',
    active: true
  },
  {
    id: 'POS-01',
    name: 'Archival Fine Art & Event Posters',
    cat: 'Posters & Large Format',
    price: 349,
    size: '16 × 24 in',
    sizeCm: '40.6 × 61.0 cm',
    tag: 'Vibrant',
    desc: 'Museum-grade 300 GSM archival photo posters with rich, vibrant pigment inks for exhibitions and ads.',
    specifications: ['300 GSM Satin/Lustre Photo Paper', '12-Color Archival Pigment Inks', 'Zero Color Bleed', 'Rolled in Protective Tube'],
    sizeOptions: [
      { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 149, enabled: true },
      { label: 'A3', sizeCm: '29.7 × 42.0 cm', price: 249, enabled: true },
      { label: '12 × 18 in', sizeCm: '30.5 × 45.7 cm', price: 279, enabled: true },
      { label: '16 × 24 in', sizeCm: '40.6 × 61.0 cm', price: 349, enabled: true, isDefault: true },
      { label: '20 × 30 in', sizeCm: '50.8 × 76.2 cm', price: 499, enabled: true }
    ],
    supportsCustomSize: true,
    customizable: true,
    minQty: 1,
    unit: 'poster',
    image: '/products/poster-large.svg',
    color: '#f4d8e7',
    active: true
  },
  {
    id: 'BOX-01',
    name: 'Custom Product Packaging & Roll Labels',
    cat: 'Packaging & Labels',
    price: 1299,
    size: 'Custom Dimensions',
    tag: 'Custom Die-Cut',
    desc: 'Rigid carton and corrugated presentation packaging boxes with precision die-cut vinyl roll labels.',
    specifications: ['350-400 GSM Duplex/SBS Board', 'Custom Die-Cut Shape', 'Gloss/Matte Lamination & Spot UV', 'Waterproof Adhesive Vinyl Labels'],
    minQty: 100,
    unit: 'boxes',
    image: '/products/packaging-box.svg',
    color: '#f9e5c8',
    active: true
  },
  {
    id: 'STN-01',
    name: 'Executive Corporate Stationery Suite',
    cat: 'Corporate Stationery',
    price: 799,
    size: 'A4',
    sizeCm: '21.0 × 29.7 cm',
    tag: 'Corporate',
    desc: 'Complete branded corporate kit: premium 100 GSM bond letterheads, branded envelopes and memo pads.',
    specifications: ['100 GSM Sunshine Bond Paper', 'Printer-Friendly Laser/Inkjet Compatible', 'Matching Peel & Seal Envelopes', 'Official Corporate Branding'],
    minQty: 100,
    unit: 'kit',
    image: '/products/stationery-kit.svg',
    color: '#dce6ef',
    active: true
  },

  // Catalogue MDF Wall Frames (Preserved original prices/sizes + configurable sizeOptions & custom size request)
  { id: 'WL 01', image: '/products/wl-01.webp', name: 'Family Tree Memories', cat: 'Wall Frames', price: 800, size: '17 × 20 in', sizeCm: '43.2 × 50.8 cm', tag: 'Bestseller', desc: 'A beautiful family tree collage frame for your favourite moments.', sizeOptions: buildFrameSizes('17 × 20 in', 800, 1.0), supportsCustomSize: true, customizable: true, color: '#f7d7bd', active: true },
  { id: 'WL 02', image: '/products/wl-02.webp', name: 'Multi Photo Love Frame', cat: 'Wall Frames', price: 750, size: '16 × 15 in', sizeCm: '40.6 × 38.1 cm', tag: 'Popular', desc: 'A creative collage to celebrate your favourite people.', sizeOptions: buildFrameSizes('16 × 15 in', 750, 1.0), supportsCustomSize: true, customizable: true, color: '#dce8fb', active: true },
  { id: 'WL 03', image: '/products/wl-03.webp', name: 'Classic Family Collage', cat: 'Wall Frames', price: 350, size: '12 × 8 in', sizeCm: '30.5 × 20.3 cm', desc: 'A compact personalised wall frame.', sizeOptions: buildFrameSizes('12 × 8 in', 350, 0.9), supportsCustomSize: true, customizable: true, color: '#f9e5c8', active: true },
  { id: 'WL 04', image: '/products/wl-04.webp', name: 'Love Couple Frame', cat: 'Wall Frames', price: 550, size: '15 × 10 in', sizeCm: '38.1 × 25.4 cm', desc: 'A thoughtful gift for couples.', sizeOptions: buildFrameSizes('15 × 10 in', 550, 1.0), supportsCustomSize: true, customizable: true, color: '#f4d8e7', active: true },
  { id: 'WL 05', image: '/products/wl-05.webp', name: 'Happy Family Collage', cat: 'Wall Frames', price: 980, size: '20 × 17 in', sizeCm: '50.8 × 43.2 cm', tag: 'Premium', desc: 'A statement frame for family photographs.', sizeOptions: buildFrameSizes('20 × 17 in', 980, 1.1), supportsCustomSize: true, customizable: true, color: '#d9e7dc', active: true },
  { id: 'WL 06', image: '/products/wl-06.webp', name: 'Love Is Photo Frame', cat: 'Wall Frames', price: 750, size: '17 × 11 in', sizeCm: '43.2 × 27.9 cm', desc: 'Celebrate love with a personalised photo collage.', sizeOptions: buildFrameSizes('17 × 11 in', 750, 1.0), supportsCustomSize: true, customizable: true, color: '#e8ddfa', active: true },
  { id: 'WL 07', image: '/products/wl-07.webp', name: 'Infinite Memories Wall Frame', cat: 'Wall Frames', price: 620, size: '18 × 12 in', sizeCm: '45.7 × 30.5 cm', desc: 'Horizontal panorama collage for travel & family.', sizeOptions: buildFrameSizes('18 × 12 in', 620, 1.0), supportsCustomSize: true, customizable: true, color: '#e8eef7', active: true },
  { id: 'WL 08', image: '/products/wl-08.webp', name: 'Heritage Wall Frame', cat: 'Wall Frames', price: 890, size: '22 × 16 in', sizeCm: '55.9 × 40.6 cm', tag: 'Popular', desc: 'Multi-window vintage portrait display frame.', sizeOptions: buildFrameSizes('22 × 16 in', 890, 1.05), supportsCustomSize: true, customizable: true, color: '#fdf0e6', active: true },
  { id: 'WL 09', image: '/products/wl-09.webp', name: 'Anniversary Special Wall Frame', cat: 'Wall Frames', price: 699, size: '16 × 14 in', sizeCm: '40.6 × 35.6 cm', desc: 'Celebrate key milestone years with your partner.', sizeOptions: buildFrameSizes('16 × 14 in', 699, 1.0), supportsCustomSize: true, customizable: true, color: '#f5eafa', active: true },
  { id: 'WL 10', image: '/products/wl-10.webp', name: 'Modern Minimalist Wall Frame', cat: 'Wall Frames', price: 520, size: '14 × 10 in', sizeCm: '35.6 × 25.4 cm', desc: 'Sleek black bezel with wide museum white mat.', sizeOptions: buildFrameSizes('14 × 10 in', 520, 0.95), supportsCustomSize: true, customizable: true, color: '#eaf1ff', active: true },
  { id: 'WL 11', image: '/products/wl-11.webp', name: 'Grand Milestone Wall Frame', cat: 'Wall Frames', price: 1100, size: '24 × 18 in', sizeCm: '61.0 × 45.7 cm', tag: 'Premium', desc: 'High-capacity family heritage wall centerpiece.', sizeOptions: buildFrameSizes('24 × 18 in', 1100, 1.15), supportsCustomSize: true, customizable: true, color: '#e8ddfa', active: true },
  { id: 'WL 12', image: '/products/wl-12.webp', name: 'Sweet Home Collage Frame', cat: 'Wall Frames', price: 580, size: '15 × 12 in', sizeCm: '38.1 × 30.5 cm', desc: 'Welcoming home entrance photo display.', sizeOptions: buildFrameSizes('15 × 12 in', 580, 1.0), supportsCustomSize: true, customizable: true, color: '#f9e5c8', active: true },
  { id: 'WL 13', image: '/products/wl-13.webp', name: 'Happy Family Large', cat: 'Wall Frames', price: 1200, size: '28 × 13 in', sizeCm: '71.1 × 33.0 cm', tag: 'Premium', desc: 'Large-format family collage frame.', sizeOptions: buildFrameSizes('28 × 13 in', 1200, 1.2), supportsCustomSize: true, customizable: true, color: '#f7e2b7', active: true },
  { id: 'WL 16', image: '/products/wl-16.webp', name: 'Memories Frame', cat: 'Wall Frames', price: 449, size: '16 × 11 in', sizeCm: '40.6 × 27.9 cm', desc: 'A simple way to keep memories close.', sizeOptions: buildFrameSizes('16 × 11 in', 449, 0.95), supportsCustomSize: true, customizable: true, color: '#dce6ef', active: true },
  { id: 'WL 37', image: '/products/wl-37.webp', name: 'Happy Birthday Frame', cat: 'Wall Frames', price: 449, size: '12 × 11 in', sizeCm: '30.5 × 27.9 cm', desc: 'Personalised birthday photo frame.', sizeOptions: buildFrameSizes('12 × 11 in', 449, 0.95), supportsCustomSize: true, customizable: true, color: '#f5d6d5', active: true },

  // Catalogue Clocks
  { id: 'CL 01', image: '/products/cl-01.webp', name: 'Photo Clock', cat: 'Clocks', price: 649, size: '14 × 15 in', sizeCm: '35.6 × 38.1 cm', tag: 'Popular', desc: 'A personalised clock featuring your photos.', customizable: true, color: '#dbe8fa', active: true },
  { id: 'CL 02', image: '/products/cl-02.webp', name: 'Round Photo Clock', cat: 'Clocks', price: 559, size: '12 × 12 in', sizeCm: '30.5 × 30.5 cm', desc: 'A personalised timepiece for your home.', customizable: true, color: '#f3e2c9', active: true },
  { id: 'CL 04', image: '/products/cl-04.webp', name: 'Diamond Photo Clock', cat: 'Clocks', price: 1199, size: '20 × 20 in', sizeCm: '50.8 × 50.8 cm', tag: 'Premium', desc: 'A statement personalised wall clock.', customizable: true, color: '#e2dafa', active: true },

  // Catalogue Table Frames (MDF Tabletop Frames with size customization)
  { id: 'TL 01', image: '/products/tl-01.webp', name: 'Best Father Table Frame', cat: 'Table Frames', price: 299, size: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', desc: 'A desk-sized personalised MDF gift.', sizeOptions: [{ label: '4 × 6 in', sizeCm: '10.2 × 15.2 cm', price: 249, enabled: true }, { label: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', price: 299, enabled: true, isDefault: true }, { label: '8 × 10 in', sizeCm: '20.3 × 25.4 cm', price: 379, enabled: true }, { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 429, enabled: true }], supportsCustomSize: true, customizable: true, color: '#e8e1d5', active: true },
  { id: 'TL 04', image: '/products/tl-04.webp', name: 'My Family Table Frame', cat: 'Table Frames', price: 349, size: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', desc: 'A lovely personalised MDF table frame.', sizeOptions: [{ label: '4 × 6 in', sizeCm: '10.2 × 15.2 cm', price: 279, enabled: true }, { label: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', price: 349, enabled: true, isDefault: true }, { label: '8 × 10 in', sizeCm: '20.3 × 25.4 cm', price: 429, enabled: true }, { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 479, enabled: true }], supportsCustomSize: true, customizable: true, color: '#f5dfd2', active: true },
  { id: 'TL 08', image: '/products/tl-08.webp', name: 'King & Queen Frame', cat: 'Table Frames', price: 349, size: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', desc: 'A couple gift with your favourite photo.', sizeOptions: [{ label: '4 × 6 in', sizeCm: '10.2 × 15.2 cm', price: 279, enabled: true }, { label: '8 × 6 in', sizeCm: '20.3 × 15.2 cm', price: 349, enabled: true, isDefault: true }, { label: '8 × 10 in', sizeCm: '20.3 × 25.4 cm', price: 429, enabled: true }], supportsCustomSize: true, customizable: true, color: '#e9dff4', active: true },
  { id: 'TL 17', image: '/products/tl-17.webp', name: 'Birthday Photo Frame', cat: 'Table Frames', price: 349, size: '10 × 8 in', sizeCm: '25.4 × 20.3 cm', desc: 'A personalised birthday keepsake.', sizeOptions: [{ label: '6 × 8 in', sizeCm: '15.2 × 20.3 cm', price: 299, enabled: true }, { label: '10 × 8 in', sizeCm: '25.4 × 20.3 cm', price: 349, enabled: true, isDefault: true }, { label: '12 × 15 in', sizeCm: '30.5 × 38.1 cm', price: 499, enabled: true }], supportsCustomSize: true, customizable: true, color: '#f7e4c8', active: true },

  // Mugs & Bottles
  { id: 'MUG-11', image: '/products/mug-11.webp', name: 'Ceramic 11oz Mug', cat: 'Mugs & Bottles', price: 299, size: '11 oz', desc: 'Your photo, name or message on a glossy ceramic mug.', customizable: true, color: '#e8eef7', active: true },
  { id: 'MUG-MAGIC', image: '/products/mug-magic.webp', name: 'Ceramic Magic Mug', cat: 'Mugs & Bottles', price: 499, size: '11 oz', tag: 'Popular', desc: 'Heat-activated color change mug revealing your photo.', customizable: true, color: '#ddd9ef', active: true },
  { id: 'BOT-SIP', image: '/products/bot-sip.webp', name: 'Aluminium Sipper Bottle', cat: 'Mugs & Bottles', price: 449, size: '750 ml', desc: 'A custom photo sipper bottle with carabiner hook.', customizable: true, color: '#d8eaf0', active: true },
  { id: 'BOT-SPORT', image: '/products/bot-sport.webp', name: 'Stainless Sports Bottle', cat: 'Mugs & Bottles', price: 299, size: '600 ml', desc: 'Personalised insulated bottle for fitness & everyday use.', customizable: true, color: '#e0e9f7', active: true },

  // Keychains
  { id: 'KEY-MDF', image: '/products/keychain-mdf.webp', name: 'MDF Photo Keychain', cat: 'Keychains', price: 99, size: '2 × 2 in', sizeCm: '5.1 × 5.1 cm', desc: 'Carry a favourite memory everywhere on durable MDF.', customizable: true, color: '#f4e2ce', active: true },
  { id: 'KEY-METAL', image: '/products/keychain-mdf.webp', name: 'Engraved Metal Keychain', cat: 'Keychains', price: 149, size: '1.5 × 2.5 in', sizeCm: '3.8 × 6.4 cm', desc: 'A sleek, premium polished metal photo keychain.', customizable: true, color: '#e3e7ed', active: true },

  // Trophies
  { id: 'TY 01', image: '/products/ty-01.webp', name: 'Classic Gold Star Trophy', cat: 'Trophies', price: 180, size: '8 in height', sizeCm: '20.3 cm height', desc: 'Celebrate corporate & sports achievements with custom engraving.', color: '#f3dfb8', active: true },
  { id: 'TY 03', image: '/products/ty-03.webp', name: 'Crystal Acrylic Pinnacle Award', cat: 'Trophies', price: 299, size: '10 in height', sizeCm: '25.4 cm height', tag: 'Premium', desc: 'A crystal-cut acrylic award for extraordinary recognition.', color: '#ead8bf', active: true },

  // Photo Gifts
  { id: 'LED-01', image: '/products/led-01.webp', name: 'Illuminated LED Acrylic Photo Frame', cat: 'Photo Gifts', price: 549, size: '9 × 7 in', sizeCm: '22.9 × 17.8 cm', desc: 'Warm LED backlighting brings your portrait to life.', sizeOptions: [{ label: '6 × 8 in', sizeCm: '15.2 × 20.3 cm', price: 499, enabled: true }, { label: '9 × 7 in', sizeCm: '22.9 × 17.8 cm', price: 549, enabled: true, isDefault: true }, { label: '8 × 12 in', sizeCm: '20.3 × 30.5 cm', price: 699, enabled: true }], supportsCustomSize: true, customizable: true, color: '#e2e5f5', active: true },
  { id: 'PIG-01', image: '/products/pig-01.webp', name: 'Personalised Photo Piggy Bank', cat: 'Photo Gifts', price: 380, size: '7 × 9 in', sizeCm: '17.8 × 22.9 cm', desc: 'A fun personalised savings bank for kids & families.', customizable: true, color: '#f5dbe3', active: true },
  { id: 'PEN-01', image: '/products/pen-01.webp', name: 'Executive Wooden Pen & Card Stand', cat: 'Photo Gifts', price: 99, size: '4 × 3 in', sizeCm: '10.2 × 7.6 cm', desc: 'A functional desk accessory with customized laser engraving.', customizable: true, color: '#e8e1d4', active: true }
];

export const CATEGORIES = [
  'All Products',
  'Wall Frames',
  'Acrylic Frames',
  'Table Frames',
  'Sunboard Cutouts',
  'Business Cards',
  'Clocks',
  'Mugs & Bottles',
  'Keychains',
  'Trophies',
  'Photo Gifts',
  'Brochures & Flyers',
  'Flex & Banners',
  'Posters & Large Format',
  'Packaging & Labels',
  'Corporate Stationery'
];

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'In Production',
  'Ready to Dispatch',
  'Shipped',
  'Delivered',
  'Cancelled'
];

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error loading ${key}:`, err);
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`Error saving ${key}:`, err);
    return false;
  }
}

export function logAudit(action, actor, details = {}) {
  try {
    const logs = loadData(DB_KEYS.AUDIT, []);
    const entry = {
      id: 'AUD-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      timestamp: new Date().toISOString(),
      action,
      actor: actor?.email || 'system',
      actorRole: actor?.role || 'system',
      details
    };
    saveData(DB_KEYS.AUDIT, [entry, ...logs].slice(0, 500));
  } catch (e) {
    console.warn('Audit logging failed', e);
  }
}

export function getAuditLogs() {
  return loadData(DB_KEYS.AUDIT, []);
}

// Product Management with safe non-destructive schema migration
export function getProducts() {
  const stored = loadData(DB_KEYS.PRODUCTS, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    saveData(DB_KEYS.PRODUCTS, SEED_PRODUCTS);
    return SEED_PRODUCTS;
  }

  // Safe migration: remove INV-01 / Invitation Cards from customer catalog without touching historical orders;
  // merge in newly introduced seed products (ACR-01, ACR-02, SUN-01) and sizeOptions if missing.
  let changed = false;
  const filtered = stored.filter(p => {
    if (p.id === 'INV-01' || p.cat === 'Invitation Cards') {
      changed = true;
      return false;
    }
    return true;
  });

  const existingIds = new Set(filtered.map(p => p.id));
  const merged = filtered.map(p => {
    const seedMatch = SEED_PRODUCTS.find(sp => sp.id === p.id);
    if (!seedMatch) return p;
    const next = { ...p };
    if (!next.sizeCm && seedMatch.sizeCm) {
      next.sizeCm = seedMatch.sizeCm;
      changed = true;
    }
    if (!next.sizeOptions && seedMatch.sizeOptions) {
      next.sizeOptions = seedMatch.sizeOptions;
      changed = true;
    }
    if (next.supportsCustomSize === undefined && seedMatch.supportsCustomSize) {
      next.supportsCustomSize = seedMatch.supportsCustomSize;
      changed = true;
    }
    if (next.customizable === undefined && seedMatch.customizable) {
      next.customizable = seedMatch.customizable;
      changed = true;
    }
    return next;
  });

  for (const seedProd of SEED_PRODUCTS) {
    if (!existingIds.has(seedProd.id)) {
      merged.push(seedProd);
      changed = true;
    }
  }

  if (changed) {
    saveData(DB_KEYS.PRODUCTS, merged);
  }
  return merged;
}

export function saveProducts(products, actor) {
  const success = saveData(DB_KEYS.PRODUCTS, products);
  if (success && actor) {
    logAudit('SAVE_PRODUCTS', actor, { count: products.length });
  }
  return success;
}

export function addProduct(product, actor) {
  const products = getProducts();
  if (products.some(p => p.id === product.id)) {
    throw new Error(`Product with ID "${product.id}" already exists.`);
  }
  const next = [product, ...products];
  saveProducts(next, actor);
  return next;
}

export function updateProduct(product, actor) {
  const products = getProducts();
  const next = products.map(p => p.id === product.id ? { ...p, ...product } : p);
  saveProducts(next, actor);
  return next;
}

export function deleteProduct(productId, actor) {
  const products = getProducts();
  const next = products.filter(p => p.id !== productId);
  saveProducts(next, actor);
  return next;
}

export function toggleProductActive(productId, actor) {
  const products = getProducts();
  const next = products.map(p => p.id === productId ? { ...p, active: p.active === false ? true : false } : p);
  saveProducts(next, actor);
  return next;
}

// Accounts Management
const ADMIN_PASSWORD_HASH = 'e32a56b510b8a7d6662f66150c2efad98657251839c5d9d1ef8e95f25dd9ddd1';
const SEED_ACCOUNTS = [
  {
    id: 'ACC-DEMO-CUST',
    name: 'Priya Sharma',
    email: 'customer@omprints.in',
    phone: '9686999333',
    address: 'Sy.No.119/3, Doddathoguru, Electronic City Phase-1',
    city: 'Bengaluru',
    pincode: '560100',
    password: '4cf726b5967d3ae50c5a91f6fa08f814f1c77b19cec0ea1bc39c395bc6c0d3d7',
    role: 'customer',
    status: 'Active',
    createdAt: '2026-11-30T10:00:00.000Z'
  }
];

export function getAccounts() {
  const stored = loadData(DB_KEYS.ACCOUNTS, null);
  if (!stored || !Array.isArray(stored)) {
    saveData(DB_KEYS.ACCOUNTS, SEED_ACCOUNTS);
    return SEED_ACCOUNTS;
  }
  return stored;
}

export async function createAccount(account) {
  const accounts = getAccounts();
  const normalizedEmail = account.email.trim().toLowerCase();
  if (normalizedEmail === 'admin@omprints.in' || accounts.some(a => a.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }
  const passwordHash = await hashPassword(account.password);
  const newAccount = {
    id: 'ACC-' + Date.now(),
    name: account.name.trim(),
    email: normalizedEmail,
    phone: account.phone ? account.phone.trim() : '',
    address: account.address ? account.address.trim() : '',
    city: account.city ? account.city.trim() : '',
    pincode: account.pincode ? account.pincode.trim() : '',
    password: passwordHash,
    role: account.role || 'customer',
    status: 'Active',
    createdAt: new Date().toISOString()
  };
  saveData(DB_KEYS.ACCOUNTS, [...accounts, newAccount]);
  logAudit('CREATE_ACCOUNT', newAccount, { email: newAccount.email });
  return newAccount;
}

export async function authenticate(email, password, expectedRole = null) {
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedEmail === 'admin@omprints.in') {
    if (expectedRole && expectedRole !== 'admin') {
      return null;
    }
    const isAdminValid = await verifyPassword(password, ADMIN_PASSWORD_HASH);
    if (isAdminValid) {
      return {
        id: 'ACC-ADMIN',
        name: 'OM Prints Admin',
        email: 'admin@omprints.in',
        role: 'admin',
        status: 'Active'
      };
    }
    return null;
  }

  const accounts = getAccounts();
  const account = accounts.find(a => a.email.toLowerCase() === normalizedEmail);
  if (!account) return null;

  if (account.status === 'Suspended') {
    throw new Error('This account has been suspended by administration.');
  }

  if (expectedRole && account.role !== expectedRole) {
    return null;
  }

  const isValid = await verifyPassword(password, account.password);
  if (!isValid) return null;

  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    address: account.address,
    city: account.city,
    pincode: account.pincode,
    role: account.role,
    status: account.status
  };
}

export async function updateAccount(email, changes, actor) {
  const accounts = getAccounts();
  const normalized = email.trim().toLowerCase();
  const updatedAccounts = await Promise.all(accounts.map(async a => {
    if (a.email.toLowerCase() !== normalized) return a;
    let nextPassword = a.password;
    if (changes.password) {
      nextPassword = await hashPassword(changes.password);
    }
    return {
      ...a,
      ...changes,
      password: nextPassword
    };
  }));
  saveData(DB_KEYS.ACCOUNTS, updatedAccounts);
  logAudit('UPDATE_ACCOUNT', actor, { targetEmail: normalized });
  return updatedAccounts;
}

export function deleteAccount(email, actor) {
  const accounts = getAccounts();
  const normalized = email.trim().toLowerCase();
  const filtered = accounts.filter(a => a.email.toLowerCase() !== normalized);
  saveData(DB_KEYS.ACCOUNTS, filtered);
  logAudit('DELETE_ACCOUNT', actor, { targetEmail: normalized });
  return filtered;
}

// Trusted Price Resolution from authoritative database records (prevents frontend price tampering)
export function resolveAuthoritativeItemPrice(item, productsList = getProducts()) {
  const dbProd = productsList.find(p => p.id === item.id);
  if (!dbProd) {
    return { unitPrice: Number(item.price) || 0, size: item.selectedSize || item.size || 'Standard', sizeCm: item.selectedSizeCm || item.sizeCm || '' };
  }

  // If customer requested a custom size quote, keep base product price until Admin sets exact quote
  if (item.isCustomSizeRequest && item.customDimensions) {
    return {
      unitPrice: Number(dbProd.price),
      size: `Custom: ${item.customDimensions}`,
      sizeCm: item.customDimensionsCm || ''
    };
  }

  const chosenLabel = item.selectedSize || item.size;
  if (chosenLabel && Array.isArray(dbProd.sizeOptions) && dbProd.sizeOptions.length > 0) {
    const matchedOption = dbProd.sizeOptions.find(opt => opt.label === chosenLabel && opt.enabled !== false);
    if (matchedOption) {
      return {
        unitPrice: Number(matchedOption.price),
        size: matchedOption.label,
        sizeCm: matchedOption.sizeCm || convertInchesToCm(matchedOption.label)
      };
    }
  }

  return {
    unitPrice: Number(dbProd.price),
    size: dbProd.size || chosenLabel || 'Standard',
    sizeCm: dbProd.sizeCm || convertInchesToCm(dbProd.size)
  };
}

// Orders Management
export function getOrders() {
  return loadData(DB_KEYS.ORDERS, []);
}

export function saveOrders(orders, actor) {
  const success = saveData(DB_KEYS.ORDERS, orders);
  if (success && actor) {
    logAudit('SAVE_ORDERS', actor, { count: orders.length });
  }
  return success;
}

export function createOrder(orderData, actor) {
  if (!orderData || !Array.isArray(orderData.items) || orderData.items.length === 0) {
    throw new Error('Cannot create an order with zero items.');
  }

  const productsList = getProducts();
  const validatedItems = orderData.items.map(item => {
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    const resolved = resolveAuthoritativeItemPrice(item, productsList);
    // Strip heavy temporary fields if any, keeping lightweight preview & thumb + mediaId reference
    const sanitizedPhotos = Array.isArray(item.photos)
      ? item.photos.map(ph => ({
          mediaId: ph.mediaId || null,
          name: ph.name || 'photo.jpg',
          width: ph.width || null,
          height: ph.height || null,
          thumbData: ph.thumbData || ph.data || '',
          previewData: ph.previewData || ph.data || '',
          data: ph.previewData || ph.data || ''
        }))
      : [];

    return {
      ...item,
      qty,
      price: resolved.unitPrice,
      size: resolved.size,
      selectedSize: resolved.size,
      sizeCm: resolved.sizeCm,
      selectedSizeCm: resolved.sizeCm,
      photos: sanitizedPhotos
    };
  });

  const validatedTotal = validatedItems.reduce((sum, it) => sum + it.price * it.qty, 0);
  const orders = getOrders();
  const newOrder = {
    ...orderData,
    id: 'OM-' + (1000 + orders.length + 1) + '-' + Math.floor(100 + Math.random() * 900),
    date: new Date().toISOString(),
    status: 'Pending',
    paymentStatus: orderData.method === 'UPI / Online payment' ? 'Pending Verification' : 'Due on Delivery',
    timeline: [
      { status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed by customer' }
    ],
    items: validatedItems,
    total: validatedTotal
  };

  if (!saveData(DB_KEYS.ORDERS, [newOrder, ...orders])) {
    throw new Error('Storage quota exceeded while saving order.');
  }

  // Persist associated samples & custom size requests
  indexOrderSamples(newOrder);
  validatedItems.forEach(it => {
    if (it.isCustomSizeRequest && it.customDimensions) {
      recordCustomSizeRequest({
        orderId: newOrder.id,
        productId: it.id,
        productName: it.name,
        customerName: newOrder.customer,
        customerEmail: newOrder.email,
        customerPhone: newOrder.phone,
        requestedDimensions: it.customDimensions,
        notes: it.message || ''
      }, actor);
    }
  });

  logAudit('CREATE_ORDER', actor || { email: orderData.email, role: 'customer' }, {
    orderId: newOrder.id,
    total: validatedTotal
  });

  return newOrder;
}

export function updateOrderStatus(orderId, nextStatus, note = '', actor) {
  if (!actor || actor.role !== 'admin') {
    throw new Error('Unauthorized: admin privileges required to update order status.');
  }
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error(`Order ${orderId} not found.`);

  const timelineEntry = {
    status: nextStatus,
    timestamp: new Date().toISOString(),
    note: note || `Status updated to ${nextStatus}`
  };

  const next = orders.map(o => {
    if (o.id !== orderId) return o;
    const timeline = o.timeline ? [...o.timeline, timelineEntry] : [timelineEntry];
    return {
      ...o,
      status: nextStatus,
      ...(nextStatus === 'Confirmed' && !o.approvedAt ? { approvedAt: new Date().toISOString(), approvedBy: actor.email } : {}),
      timeline
    };
  });

  saveData(DB_KEYS.ORDERS, next);
  logAudit('UPDATE_ORDER_STATUS', actor, { orderId, nextStatus, note });

  // Automatically issue customer approval notification when approved/confirmed
  if (nextStatus === 'Confirmed') {
    createOrderApprovalNotification(target);
  }

  return next;
}

export function approveOrder(orderId, actor) {
  if (!actor || actor.role !== 'admin') {
    throw new Error('Unauthorized: admin privileges required to approve orders.');
  }
  return updateOrderStatus(orderId, 'Confirmed', 'Order approved by OM Prints', actor);
}

export function updateOrder(order, actor) {
  const orders = getOrders();
  const next = orders.map(o => o.id === order.id ? { ...o, ...order } : o);
  saveData(DB_KEYS.ORDERS, next);
  logAudit('UPDATE_ORDER', actor, { orderId: order.id });
  return next;
}

export function deleteOrder(orderId, actor) {
  if (!actor || actor.role !== 'admin') {
    throw new Error('Unauthorized: admin privileges required to delete orders.');
  }
  const orders = getOrders();
  const payments = loadData(DB_KEYS.PAYMENTS, []);
  if (payments.some(p => p.orderId === orderId)) {
    throw new Error('Please remove linked manual payment records before deleting this order.');
  }
  const next = orders.filter(o => o.id !== orderId);
  saveData(DB_KEYS.ORDERS, next);
  logAudit('DELETE_ORDER', actor, { orderId });
  return next;
}

// Customer Sample Indexing & Revision Management
export function getSamples(requester = null) {
  const all = loadData(DB_KEYS.SAMPLES, []);
  if (!requester) return all;
  if (requester.role === 'admin') return all;
  const email = (requester.email || '').toLowerCase();
  return all.filter(s => (s.customerEmail || '').toLowerCase() === email);
}

function indexOrderSamples(order) {
  const existing = loadData(DB_KEYS.SAMPLES, []);
  const newSamples = [];
  (order.items || []).forEach(item => {
    if (Array.isArray(item.photos) && item.photos.length > 0) {
      newSamples.push({
        id: 'SMP-' + order.id + '-' + (item.uid || Math.random().toString(36).slice(2, 6)),
        orderId: order.id,
        itemUid: item.uid,
        customerName: order.customer,
        customerEmail: (order.email || '').toLowerCase(),
        productId: item.id,
        productName: item.name,
        dimensions: item.selectedSize || item.size || 'Standard',
        dimensionsCm: item.selectedSizeCm || item.sizeCm || convertInchesToCm(item.selectedSize || item.size),
        personalName: item.personalName || '',
        message: item.message || '',
        photos: item.photos,
        status: order.status || 'Pending',
        createdAt: order.date,
        updatedAt: new Date().toISOString()
      });
    }
  });
  if (newSamples.length > 0) {
    saveData(DB_KEYS.SAMPLES, [...newSamples, ...existing]);
  }
}

export function reviseOrderSample(orderId, itemUid, updatedPhotos, personalName, message, actor) {
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error('Order not found.');
  if (!actor || (actor.role !== 'admin' && (target.email || '').toLowerCase() !== (actor.email || '').toLowerCase())) {
    throw new Error('Access denied: you can only edit your own samples.');
  }
  if (target.status !== 'Pending') {
    throw new Error('Samples can only be edited while the order status is Pending.');
  }

  const sanitizedPhotos = (updatedPhotos || []).map(ph => ({
    mediaId: ph.mediaId || null,
    name: ph.name || 'photo.jpg',
    width: ph.width || null,
    height: ph.height || null,
    thumbData: ph.thumbData || ph.data || '',
    previewData: ph.previewData || ph.data || '',
    data: ph.previewData || ph.data || ''
  }));

  const nextOrders = orders.map(o => {
    if (o.id !== orderId) return o;
    const nextItems = (o.items || []).map(it =>
      it.uid === itemUid ? { ...it, photos: sanitizedPhotos, personalName, message } : it
    );
    return { ...o, items: nextItems };
  });
  saveData(DB_KEYS.ORDERS, nextOrders);

  // Sync om_samples
  const samples = loadData(DB_KEYS.SAMPLES, []);
  const nextSamples = samples.map(s =>
    s.orderId === orderId && s.itemUid === itemUid
      ? { ...s, photos: sanitizedPhotos, personalName, message, updatedAt: new Date().toISOString() }
      : s
  );
  saveData(DB_KEYS.SAMPLES, nextSamples);

  logAudit('REVISE_ORDER_SAMPLE', actor, { orderId, itemUid, photoCount: sanitizedPhotos.length });
  return nextOrders;
}

// Custom Size Requests Management (for MDF & Acrylic custom dimensions)
export function getCustomSizeRequests() {
  return loadData(DB_KEYS.CUSTOM_SIZES, []);
}

export function recordCustomSizeRequest(reqData, actor) {
  const list = getCustomSizeRequests();
  const entry = {
    id: 'CSR-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
    status: 'Pending Review',
    createdAt: new Date().toISOString(),
    ...reqData
  };
  saveData(DB_KEYS.CUSTOM_SIZES, [entry, ...list]);
  logAudit('CREATE_CUSTOM_SIZE_REQUEST', actor || { email: reqData.customerEmail, role: 'customer' }, { id: entry.id, dimensions: entry.requestedDimensions });
  return entry;
}

export function updateCustomSizeRequest(id, changes, actor) {
  if (!actor || actor.role !== 'admin') {
    throw new Error('Unauthorized: admin privileges required.');
  }
  const list = getCustomSizeRequests();
  const next = list.map(item => item.id === id ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item);
  saveData(DB_KEYS.CUSTOM_SIZES, next);
  logAudit('UPDATE_CUSTOM_SIZE_REQUEST', actor, { id, ...changes });
  return next;
}

// Customer Order Approval Notifications
export function getAllNotifications() {
  return loadData(DB_KEYS.NOTIFICATIONS, []);
}

export function getNotificationsForCustomer(email) {
  if (!email) return [];
  const normalized = email.trim().toLowerCase();
  return getAllNotifications().filter(n => (n.customerEmail || '').toLowerCase() === normalized);
}

export function createOrderApprovalNotification(order) {
  if (!order || !order.id || !order.email) return null;
  const all = getAllNotifications();
  // Prevent duplicate approval notifications for the same order
  const exists = all.some(n => n.orderId === order.id && n.type === 'ORDER_APPROVED');
  if (exists) return null;

  const notification = {
    id: 'NTF-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    customerEmail: order.email.trim().toLowerCase(),
    orderId: order.id,
    type: 'ORDER_APPROVED',
    title: 'ORDER CONFIRMED!',
    message: `Your order has been approved by OM Prints. (Order #${order.id})`,
    read: false,
    createdAt: new Date().toISOString()
  };

  saveData(DB_KEYS.NOTIFICATIONS, [notification, ...all]);
  return notification;
}

export function markNotificationRead(id, customerEmail) {
  const all = getAllNotifications();
  const normalized = (customerEmail || '').trim().toLowerCase();
  const next = all.map(n =>
    n.id === id && (n.customerEmail || '').toLowerCase() === normalized
      ? { ...n, read: true, readAt: new Date().toISOString() }
      : n
  );
  saveData(DB_KEYS.NOTIFICATIONS, next);
  return next.filter(n => (n.customerEmail || '').toLowerCase() === normalized);
}

export function markAllNotificationsRead(customerEmail) {
  const all = getAllNotifications();
  const normalized = (customerEmail || '').trim().toLowerCase();
  const next = all.map(n =>
    (n.customerEmail || '').toLowerCase() === normalized
      ? { ...n, read: true, readAt: new Date().toISOString() }
      : n
  );
  saveData(DB_KEYS.NOTIFICATIONS, next);
  return next.filter(n => (n.customerEmail || '').toLowerCase() === normalized);
}

// Payment Records Management
export function getPayments() {
  return loadData(DB_KEYS.PAYMENTS, []);
}

export function savePayments(payments, actor) {
  const success = saveData(DB_KEYS.PAYMENTS, payments);
  if (success && actor) {
    logAudit('SAVE_PAYMENTS', actor, { count: payments.length });
  }
  return success;
}

// Settings Management
export function getSettings() {
  return loadData(DB_KEYS.SETTINGS, {
    storeName: 'OM PRINTS',
    tagline: 'PERSONALISED WITH LOVE',
    phone: '+91 96869 99333',
    whatsappNumber: '919686999333',
    instagramUrl: 'https://www.instagram.com/omprints.in/',
    instagramHandle: '@omprints.in',
    whatsappApiConfigured: false,
    email: 'contact@omprints.in',
    gstin: '29ABCDE1234F1Z5',
    upiId: 'omprints@okhdfcbank',
    currency: 'INR (₹)',
    address: 'Sy.No.119/3, Beside Sunshine Smart Kids School, Doddathoguru, Electronic City Phase-1, Bangalore – 560100',
    announcement: 'Welcome to OM PRINTS! Express 24-48 Hour Dispatch on Custom Photo Frames, Acrylic Frames & Prints.',
    enableOnlinePayment: true,
    enableCashOnDelivery: true,
    minFreeShipping: 999
  });
}

export function saveSettings(settings, actor) {
  const success = saveData(DB_KEYS.SETTINGS, settings);
  if (success && actor) {
    logAudit('SAVE_SETTINGS', actor);
  }
  return success;
}

// Full Database Export and Import for Backups
export function exportDatabaseBackup() {
  const data = {
    version: '2.1.0',
    exportDate: new Date().toISOString(),
    products: getProducts(),
    orders: getOrders(),
    accounts: getAccounts(),
    payments: getPayments(),
    samples: getSamples(),
    notifications: getAllNotifications(),
    customSizeRequests: getCustomSizeRequests(),
    settings: getSettings(),
    audit: getAuditLogs()
  };
  return JSON.stringify(data, null, 2);
}

export function importDatabaseBackup(jsonString, actor) {
  try {
    const data = JSON.parse(jsonString);
    if (!data.version || !Array.isArray(data.products) || !Array.isArray(data.orders)) {
      throw new Error('Invalid backup file format.');
    }
    saveData(DB_KEYS.PRODUCTS, data.products);
    saveData(DB_KEYS.ORDERS, data.orders);
    if (Array.isArray(data.accounts)) saveData(DB_KEYS.ACCOUNTS, data.accounts);
    if (Array.isArray(data.payments)) saveData(DB_KEYS.PAYMENTS, data.payments);
    if (Array.isArray(data.samples)) saveData(DB_KEYS.SAMPLES, data.samples);
    if (Array.isArray(data.notifications)) saveData(DB_KEYS.NOTIFICATIONS, data.notifications);
    if (Array.isArray(data.customSizeRequests)) saveData(DB_KEYS.CUSTOM_SIZES, data.customSizeRequests);
    if (data.settings) saveData(DB_KEYS.SETTINGS, data.settings);
    logAudit('IMPORT_BACKUP', actor, { exportDate: data.exportDate });
    return true;
  } catch (err) {
    throw new Error('Failed to restore backup: ' + err.message);
  }
}
