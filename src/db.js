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
  CUSTOM_SIZES: 'om_custom_size_requests',
  CATEGORIES: 'om_categories',
  COUPONS: 'om_coupons',
  INVENTORY: 'om_inventory',
  STOCK_TX: 'om_stock_transactions',
  SUPPLIERS: 'om_suppliers',
  MACHINES: 'om_machines',
  QUOTATIONS: 'om_quotations',
  EXPENSES: 'om_expenses',
  SAVED_DESIGNS: 'om_saved_designs',
  INVOICES: 'om_invoices',
  WHATSAPP_ENQUIRIES: 'om_whatsapp_enquiries',
  CUSTOMIZATION_DRAFTS: 'om_customization_drafts'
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
  // Confirmed Commercial Business Card (Only BIZ-01; 300 GSM, Standard/Square, Matte/Glossy/Premium Raised Metallic Foil)
  {
    id: 'BIZ-01',
    name: 'Premium Commercial Business Cards',
    cat: 'Business Cards',
    price: 499,
    size: 'Standard (3.5 × 2.0 in)',
    sizeCm: '8.9 × 5.1 cm',
    tag: 'Bestseller',
    desc: 'Crisp 300 GSM commercial business cards with Matte, Glossy, or Premium Raised Metallic Foil finishing.',
    specifications: [
      '300 GSM Commercial Cardstock',
      'Standard (3.5 × 2.0 in) & Square (2.5 × 2.5 in)',
      'Matte Lamination, Glossy Lamination & Premium Raised Metallic Foil',
      'Pack of 100 / 200 / 500 / 1000'
    ],
    sizeOptions: [
      { label: 'Standard (3.5 × 2.0 in)', sizeCm: '8.9 × 5.1 cm', price: 499, enabled: true, isDefault: true },
      { label: 'Square (2.5 × 2.5 in)', sizeCm: '6.4 × 6.4 cm', price: 549, enabled: true }
    ],
    qtyOptions: [100, 200, 500, 1000],
    minQty: 100,
    unit: 'cards',
    image: '/products/biz-card.svg',
    color: '#dce8fb',
    active: true
  },

  // Acrylic Photo Frames (5 mm / 8 mm thickness + Matte / Glossy Lamination)
  {
    id: 'ACR-01',
    name: 'Crystal Clear Acrylic Wall Frame',
    cat: 'Acrylic Frames',
    price: 899,
    size: '12 × 18 in',
    sizeCm: '30.5 × 45.7 cm',
    tag: 'New',
    desc: 'Cast acrylic photo frame available in 5 mm and 8 mm thickness with separate Matte or Glossy Lamination.',
    specifications: [
      '5 mm or 8 mm Cast Acrylic Thickness',
      'Separate Matte or Glossy Lamination',
      'Direct HD UV Fade-Proof Printing',
      'Chrome Standoff Mounting Hardware Included'
    ],
    sizeOptions: buildFrameSizes('12 × 18 in', 899, 1.25),
    supportsCustomSize: true,
    customizable: true,
    image: '/products/acrylic-standoff.webp',
    color: '#e0f2fe',
    active: true
  },

  // Sunboard Cutout (Customer-Approved Exclusive Lion Image)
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
    image: '/products/sunboard-lion.webp',
    color: '#fef3c7',
    active: true
  },

  // Other Commercial Print Services
  {
    id: 'BRO-01',
    name: 'Glass Matte Tri-Fold Brochures',
    cat: 'Brochures & Flyers',
    price: 899,
    size: 'A4',
    sizeCm: '21.0 × 29.7 cm',
    tag: 'Popular',
    desc: 'Glass Matte Tri-Fold, Bi-Fold, and flat brochures in A5, A4, and A3 sizes on 90 GSM & 130 GSM stock.',
    specifications: ['Glass Matte Tri-Fold Finishing', 'A5, A4 & A3 Sizes Available', '90 GSM & 130 GSM Paper Options', 'Full Color Both Sides (CMYK)'],
    sizeOptions: [
      { label: 'A5', sizeCm: '14.8 × 21.0 cm', price: 699, enabled: true },
      { label: 'A4', sizeCm: '21.0 × 29.7 cm', price: 899, enabled: true, isDefault: true },
      { label: 'A3', sizeCm: '29.7 × 42.0 cm', price: 1399, enabled: true },
      { label: 'Glass Matte Tri-Fold (A4)', sizeCm: '21.0 × 29.7 cm', price: 999, enabled: true }
    ],
    qtyOptions: [50, 100, 250, 500],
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
  { id: 'MUG-11', image: '/products/mug-11.webp', name: 'Ceramic 11oz Mug', cat: 'Mugs & Bottles', price: 299, size: '11 oz', desc: 'Your photo, name or message on a glossy ceramic mug.', specifications: ['325 ml (11 oz) High-Gloss Ceramic', 'Fade-Proof Sublimation Photo Print', 'Microwave & Dishwasher Friendly', 'Bulk Corporate & Event Orders Available'], customizable: true, color: '#e8eef7', active: true },
  { id: 'MUG-MAGIC', image: '/products/mug-magic.webp', name: 'Ceramic Magic Mug', cat: 'Mugs & Bottles', price: 499, size: '11 oz', tag: 'Popular', desc: 'Heat-activated color change mug revealing your photo.', specifications: ['325 ml (11 oz) Heat-Activated Ceramic', 'Matte Black Cold -> Reveals Photo When Hot', 'Scratch-Resistant Print Coating', 'Gift Box & Bulk Orders Available'], customizable: true, color: '#ddd9ef', active: true },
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

export const PRODUCTION_STAGES = [
  'New Order',
  'Payment Pending',
  'Order Confirmed',
  'Design Pending',
  'Design Under Review',
  'Customer Approval Pending',
  'Design Approved',
  'Production Queued',
  'Printing in Progress',
  'Printing Completed',
  'Cutting and Finishing',
  'Quality Checking',
  'Rework Required',
  'Packaging',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
  'Completed',
  'Cancelled'
];

export const QC_CHECKLIST_ITEMS = [
  'Correct product',
  'Correct quantity',
  'Correct dimensions',
  'Correct material',
  'Correct colours',
  'Correct printing',
  'No visible printing defects',
  'Proper cutting',
  'Proper lamination',
  'Proper finishing',
  'Correct packaging'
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

  // Safe migration: remove INV-01 / Invitation Cards & ACR-02 (Magnetic Acrylic) from customer catalog
  // without touching historical orders; update BIZ-01 / ACR-01 / BRO-01 specs & merge missing seed items.
  let changed = false;
  const filtered = stored.filter(p => {
    if (p.id === 'INV-01' || p.cat === 'Invitation Cards' || p.id === 'ACR-02') {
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
    if (!next.qtyOptions && seedMatch.qtyOptions) {
      next.qtyOptions = seedMatch.qtyOptions;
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
    // Clean deprecated phrasing from migrated records
    if (p.id === 'BIZ-01' && (next.desc?.includes('450 GSM') || next.name?.includes('Velvet'))) {
      next.name = seedMatch.name;
      next.desc = seedMatch.desc;
      next.specifications = seedMatch.specifications;
      next.sizeOptions = seedMatch.sizeOptions;
      next.qtyOptions = seedMatch.qtyOptions;
      changed = true;
    }
    if (p.id === 'ACR-01' && ((next.specifications || []).some(s => s.includes('Diamond-Polished') || s.includes('Sparkle')) || next.image === '/products/acrylic-frame.svg')) {
      next.desc = seedMatch.desc;
      next.specifications = seedMatch.specifications;
      next.image = seedMatch.image;
      changed = true;
    }
    if (p.id === 'SUN-01' && next.image !== seedMatch.image) {
      next.image = seedMatch.image;
      changed = true;
    }
    if (p.id === 'BRO-01' && (next.desc?.includes('170-300 GSM') || next.name === 'Gloss & Matte Brochures' || !(next.sizeOptions || []).some(s => s.label === 'A5'))) {
      next.name = seedMatch.name;
      next.desc = seedMatch.desc;
      next.specifications = seedMatch.specifications;
      next.sizeOptions = seedMatch.sizeOptions;
      next.qtyOptions = seedMatch.qtyOptions;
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

// Product-Type Configuration Option Matrices (configurable per product via product.configOptions)
export const CATEGORY_CONFIG_SCHEMAS = {
  'Business Cards': {
    materials: [
      { label: '300 GSM', delta: 0 }
    ],
    printingSides: [
      { label: 'Single Side', delta: 0 },
      { label: 'Double Side', delta: 150 }
    ],
    laminations: [
      { label: 'Matte Lamination', delta: 0 },
      { label: 'Glossy Lamination', delta: 50 },
      { label: 'None', delta: 0 }
    ],
    premiumFinishings: [
      { label: 'None', delta: 0 },
      { label: 'Raised Metallic Foil', delta: 220 }
    ],
    corners: [
      { label: 'Straight Corners', delta: 0 },
      { label: 'Rounded Corners', delta: 60 }
    ]
  },
  'Brochures & Flyers': {
    materials: [
      { label: '90 GSM', delta: 0 },
      { label: '130 GSM', delta: 80 },
      { label: 'Glass Matte', delta: 120 }
    ],
    printingSides: [
      { label: 'Double Side (CMYK)', delta: 0 },
      { label: 'Single Side', delta: -100 }
    ],
    laminations: [
      { label: 'Glass Matte Lamination', delta: 0 },
      { label: 'Glossy Lamination', delta: 60 },
      { label: 'Matte Lamination', delta: 60 }
    ],
    folds: [
      { label: 'Glass Matte Tri-Fold', delta: 0 },
      { label: 'Bi-Fold', delta: 0 },
      { label: 'Flat Sheet', delta: -50 }
    ]
  },
  'Flex & Banners': {
    materials: [
      { label: '340 GSM Star Flex', delta: 0 },
      { label: 'Backlit Vinyl Flex', delta: 250 },
      { label: 'Eco-Solvent Vinyl', delta: 180 }
    ],
    laminations: [
      { label: 'Matte Lamination', delta: 0 },
      { label: 'Glossy Lamination', delta: 60 }
    ]
  },
  'Posters & Large Format': {
    materials: [
      { label: 'Art Paper', delta: 0 },
      { label: 'Silk', delta: 90 },
      { label: '130 GSM', delta: 40 },
      { label: '90 GSM', delta: -30 }
    ],
    laminations: [
      { label: 'None', delta: 0 },
      { label: 'Matte Lamination', delta: 60 },
      { label: 'Glossy Lamination', delta: 60 }
    ]
  },
  'Corporate Stationery': {
    materials: [
      { label: '90 GSM', delta: 0 },
      { label: '130 GSM', delta: 80 },
      { label: 'Art Paper', delta: 110 },
      { label: 'Silk', delta: 140 }
    ],
    laminations: [
      { label: 'None', delta: 0 },
      { label: 'Matte Lamination', delta: 60 },
      { label: 'Glossy Lamination', delta: 60 }
    ]
  },
  'Wall Frames': {
    // Wall frames use standard sizes directly without forcing extra customization options
  },
  'Acrylic Frames': {
    thicknesses: [
      { label: '5 mm', delta: 0 },
      { label: '8 mm', delta: 200 }
    ],
    laminations: [
      { label: 'Matte Lamination', delta: 0 },
      { label: 'Glossy Lamination', delta: 40 }
    ]
  },
  'Sunboard Cutouts': {
    materials: [
      { label: '5mm Rigid Sunboard', delta: 0 },
      { label: '8mm Heavy Display Board', delta: 150 }
    ],
    laminations: [
      { label: 'Matte Lamination', delta: 0 },
      { label: 'Glossy Lamination', delta: 40 }
    ]
  }
};

export function getProductConfigOptions(product) {
  if (!product) return {};
  return product.configOptions || CATEGORY_CONFIG_SCHEMAS[product.cat] || {};
}

// Trusted Price Resolution from authoritative database records (prevents frontend price tampering)
export function resolveAuthoritativeItemPrice(item, productsList = getProducts()) {
  const dbProd = productsList.find(p => p.id === item.id);
  if (!dbProd) {
    return {
      unitPrice: Number(item.price) || 0,
      size: item.selectedSize || item.size || 'Standard',
      sizeCm: item.selectedSizeCm || item.sizeCm || '',
      configAddon: 0
    };
  }

  let baseUnitPrice = Number(dbProd.price);
  let resolvedSize = dbProd.size || item.selectedSize || item.size || 'Standard';
  let resolvedSizeCm = dbProd.sizeCm || convertInchesToCm(dbProd.size);

  if (item.isCustomSizeRequest && item.customDimensions) {
    resolvedSize = `Custom: ${item.customDimensions}`;
    resolvedSizeCm = item.customDimensionsCm || '';
  } else {
    const chosenLabel = item.selectedSize || item.size;
    if (chosenLabel && Array.isArray(dbProd.sizeOptions) && dbProd.sizeOptions.length > 0) {
      const matchedOption = dbProd.sizeOptions.find(opt => opt.label === chosenLabel && opt.enabled !== false);
      if (matchedOption) {
        baseUnitPrice = Number(matchedOption.price);
        resolvedSize = matchedOption.label;
        resolvedSizeCm = matchedOption.sizeCm || convertInchesToCm(matchedOption.label);
      }
    }
  }

  // Authoritatively add configured option deltas (material, sides, lamination, corners, folds)
  const schema = getProductConfigOptions(dbProd);
  const cfg = item.selectedConfig || {};
  let configAddon = 0;
  const checkOpt = (listKey, chosenVal) => {
    if (!chosenVal || !Array.isArray(schema[listKey])) return;
    const match = schema[listKey].find(o => o.label === chosenVal);
    if (match) configAddon += Number(match.delta || 0);
  };
  checkOpt('materials', cfg.material);
  checkOpt('thicknesses', cfg.thickness);
  checkOpt('printingSides', cfg.printingSides);
  checkOpt('laminations', cfg.lamination);
  checkOpt('premiumFinishings', cfg.premiumFinishing);
  checkOpt('corners', cfg.corners);
  checkOpt('folds', cfg.folds);

  return {
    unitPrice: Math.max(0, baseUnitPrice + configAddon),
    size: resolvedSize,
    sizeCm: resolvedSizeCm,
    configAddon
  };
}

export function calculateOrderPricing({ items = [], couponCode = '', applyDelivery = false } = {}, productsList = getProducts(), settingsObj = getSettings()) {
  const validatedItems = (items || []).map(item => {
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    const resolved = resolveAuthoritativeItemPrice(item, productsList);
    const lineRaw = resolved.unitPrice * qty;
    // Bulk quantity tier discount: >=5 units -> 5%, >=10 units -> 10%
    const bulkRate = qty >= 10 ? 0.1 : qty >= 5 ? 0.05 : 0;
    const bulkDiscount = Math.round(lineRaw * bulkRate);
    return {
      ...item,
      qty,
      unitPrice: resolved.unitPrice,
      size: resolved.size,
      sizeCm: resolved.sizeCm,
      lineRaw,
      bulkDiscount,
      lineTotal: lineRaw - bulkDiscount
    };
  });

  const rawSubtotal = validatedItems.reduce((s, it) => s + it.lineRaw, 0);
  const bulkDiscount = validatedItems.reduce((s, it) => s + it.bulkDiscount, 0);
  const afterBulk = Math.max(0, rawSubtotal - bulkDiscount);

  let couponDiscount = 0;
  let appliedCoupon = null;
  if (couponCode && String(couponCode).trim()) {
    const check = validateCoupon(couponCode, afterBulk);
    if (check.valid) {
      couponDiscount = check.discountAmount;
      appliedCoupon = check.coupon;
    }
  }

  const discountedSubtotal = Math.max(0, afterBulk - couponDiscount);
  const minFree = Number(settingsObj.minFreeShipping ?? 999);
  const baseDelivery = Number(settingsObj.deliveryFee ?? 79);
  const deliveryCharge = applyDelivery && discountedSubtotal > 0 && discountedSubtotal < minFree ? baseDelivery : 0;

  const gstRate = Number(settingsObj.gstRate ?? 18);
  const pricesIncludeGst = settingsObj.pricesIncludeGst !== false;
  let taxableAmount = discountedSubtotal;
  let gstAmount = 0;
  let finalTotal = discountedSubtotal + deliveryCharge;

  if (pricesIncludeGst) {
    taxableAmount = Number((discountedSubtotal / (1 + gstRate / 100)).toFixed(2));
    gstAmount = Number((discountedSubtotal - taxableAmount).toFixed(2));
  } else {
    gstAmount = Math.round((discountedSubtotal * gstRate) / 100);
    finalTotal = discountedSubtotal + gstAmount + deliveryCharge;
  }

  return {
    items: validatedItems,
    rawSubtotal,
    bulkDiscount,
    couponDiscount,
    appliedCoupon,
    discountedSubtotal,
    deliveryCharge,
    gstRate,
    taxableAmount,
    gstAmount,
    finalTotal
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

  // Idempotency guard: prevent duplicate orders from rapid double-clicks or retries
  const existingOrders = getOrders();
  if (orderData.idempotencyKey) {
    const duplicate = existingOrders.find(o => o.idempotencyKey === orderData.idempotencyKey);
    if (duplicate) return duplicate;
  }

  const gstinClean = (orderData.customerGstin || orderData.gstin || '').trim().toUpperCase();
  if (gstinClean && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstinClean)) {
    throw new Error('Invalid GSTIN format. Expected 15-character Indian GSTIN (e.g. 29ABCDE1234F1Z5).');
  }

  const productsList = getProducts();
  const settingsObj = getSettings();
  const pricing = calculateOrderPricing(
    {
      items: orderData.items,
      couponCode: orderData.couponCode || '',
      applyDelivery: Boolean(orderData.applyDelivery)
    },
    productsList,
    settingsObj
  );

  const validatedItems = pricing.items.map(item => {
    const sanitizedPhotos = Array.isArray(item.photos)
      ? item.photos.map(ph => ({
          mediaId: ph.mediaId || null,
          name: ph.name || 'photo.jpg',
          width: ph.width || null,
          height: ph.height || null,
          thumbData: ph.thumbData || ph.data || '',
          previewData: ph.previewData || ph.data || '',
          data: ph.previewData || ph.data || '',
          qualityStatus: ph.qualityStatus || null
        }))
      : [];

    return {
      ...item,
      qty: item.qty,
      price: item.unitPrice,
      size: item.size,
      selectedSize: item.size,
      sizeCm: item.sizeCm,
      selectedSizeCm: item.sizeCm,
      photos: sanitizedPhotos
    };
  });

  const orders = getOrders();
  const nowIso = new Date().toISOString();
  const orderId = 'OM-' + (1000 + orders.length + 1) + '-' + Math.floor(100 + Math.random() * 900);
  const hasCustomDesign = validatedItems.some(it => (it.photos && it.photos.length > 0) || it.designId);

  const newOrder = {
    ...orderData,
    gstin: gstinClean,
    customerGstin: gstinClean,
    id: orderId,
    invoiceNumber: 'INV-' + orderId,
    date: nowIso,
    status: 'Pending',
    productionStage: hasCustomDesign ? 'Design Pending' : 'New Order',
    designApprovalStatus: hasCustomDesign ? 'Pending Review' : 'Not Required',
    designProofs: [],
    qualityCheck: null,
    internalRemarks: [],
    paymentStatus: orderData.method === 'UPI / Online payment' ? 'Pending Verification' : 'Due on Delivery',
    timeline: [
      { status: 'Pending', stage: 'New Order', timestamp: nowIso, note: 'Order placed by customer' }
    ],
    items: validatedItems,
    pricingSnapshot: {
      rawSubtotal: pricing.rawSubtotal,
      bulkDiscount: pricing.bulkDiscount,
      couponCode: pricing.appliedCoupon?.code || null,
      couponDiscount: pricing.couponDiscount,
      discountedSubtotal: pricing.discountedSubtotal,
      deliveryCharge: pricing.deliveryCharge,
      gstRate: pricing.gstRate,
      taxableAmount: pricing.taxableAmount,
      gstAmount: pricing.gstAmount,
      pricesIncludeGst: settingsObj.pricesIncludeGst !== false
    },
    total: pricing.finalTotal
  };

  if (!saveData(DB_KEYS.ORDERS, [newOrder, ...orders])) {
    throw new Error('Storage quota exceeded while saving order.');
  }

  // Persist associated samples, invoice & custom size requests
  createOrGetInvoiceForOrder(newOrder, actor);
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
    total: newOrder.total,
    couponCode: pricing.appliedCoupon?.code || null
  });

  return newOrder;
}

function moneyStr(v) {
  return '₹' + Number(v || 0).toLocaleString('en-IN');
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
  const defaults = {
    storeName: 'OM PRINTS',
    tagline: 'PERSONALISED WITH LOVE',
    phone: '+91 96869 99333',
    whatsappNumber: '919686999333',
    instagramUrl: 'https://www.instagram.com/omprints24?cnvx=MXB3cmdiN202OWtldA==',
    instagramHandle: '@omprints24',
    whatsappApiConfigured: false,
    email: 'contact@omprints.in',
    gstin: '29ABCDE1234F1Z5',
    gstRate: 18,
    pricesIncludeGst: true,
    deliveryFee: 79,
    allowNegativeStock: false,
    upiId: 'omprints@okhdfcbank',
    currency: 'INR (₹)',
    address: 'Sy.No.119/3, Beside Sunshine Smart Kids School, Doddathoguru, Electronic City Phase-1, Bangalore – 560100',
    announcement: 'Welcome to OM PRINTS! Express 24-48 Hour Dispatch on Custom Photo Frames, Acrylic Frames & Prints.',
    enableOnlinePayment: true,
    enableCashOnDelivery: true,
    minFreeShipping: 999
  };
  const merged = { ...defaults, ...loadData(DB_KEYS.SETTINGS, {}) };
  if (merged.instagramUrl === 'https://www.instagram.com/omprints.in/') {
    merged.instagramUrl = defaults.instagramUrl;
    if (merged.instagramHandle === '@omprints.in') merged.instagramHandle = defaults.instagramHandle;
  }
  return merged;
}

export function saveSettings(settings, actor) {
  const success = saveData(DB_KEYS.SETTINGS, settings);
  if (success && actor) {
    logAudit('SAVE_SETTINGS', actor);
  }
  return success;
}

// Notification Dispatcher with strict deduplication
export function emitCustomerNotification({ customerEmail, orderId = null, type, title, message, dedupeKey = null }) {
  if (!customerEmail || !type) return null;
  const normalized = customerEmail.trim().toLowerCase();
  const all = getAllNotifications();
  const effectiveKey = dedupeKey || `${type}:${orderId || ''}:${normalized}`;
  if (all.some(n => (n.dedupeKey && n.dedupeKey === effectiveKey) || (orderId && n.orderId === orderId && n.type === type && !dedupeKey))) {
    return null;
  }
  const notification = {
    id: 'NTF-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    customerEmail: normalized,
    orderId,
    type,
    title,
    message,
    dedupeKey: effectiveKey,
    read: false,
    createdAt: new Date().toISOString()
  };
  saveData(DB_KEYS.NOTIFICATIONS, [notification, ...all]);
  return notification;
}

// =========================================================================
// DYNAMIC CATEGORIES MANAGEMENT (Super Admin Configurable)
// =========================================================================
export function getCategories() {
  const stored = loadData(DB_KEYS.CATEGORIES, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    saveData(DB_KEYS.CATEGORIES, CATEGORIES);
    return CATEGORIES;
  }
  return stored;
}

export function addCategory(name, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Category name cannot be empty.');
  const list = getCategories();
  if (list.some(c => c.toLowerCase() === clean.toLowerCase())) throw new Error(`Category "${clean}" already exists.`);
  const next = [...list, clean];
  saveData(DB_KEYS.CATEGORIES, next);
  logAudit('ADD_CATEGORY', actor, { category: clean });
  return next;
}

export function deleteCategory(name, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  if (name === 'All Products') throw new Error('Cannot remove "All Products".');
  const next = getCategories().filter(c => c !== name);
  saveData(DB_KEYS.CATEGORIES, next);
  logAudit('DELETE_CATEGORY', actor, { category: name });
  return next;
}

// =========================================================================
// COUPONS & DISCOUNTS MANAGEMENT
// =========================================================================
const SEED_COUPONS = [
  { code: 'OM10', type: 'percent', value: 10, minOrder: 499, maxDiscount: 500, active: true, desc: '10% Off orders ₹499+' },
  { code: 'WELCOME100', type: 'flat', value: 100, minOrder: 799, maxDiscount: 100, active: true, desc: '₹100 Off orders ₹799+' },
  { code: 'BULK15', type: 'percent', value: 15, minOrder: 2500, maxDiscount: 1500, active: true, desc: '15% Off bulk orders ₹2,500+' }
];

export function getCoupons() {
  const stored = loadData(DB_KEYS.COUPONS, null);
  if (!stored || !Array.isArray(stored)) {
    saveData(DB_KEYS.COUPONS, SEED_COUPONS);
    return SEED_COUPONS;
  }
  return stored;
}

export function saveCoupon(coupon, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const cleanCode = String(coupon.code || '').trim().toUpperCase();
  if (!cleanCode) throw new Error('Coupon code is required.');
  const list = getCoupons();
  const normalized = {
    code: cleanCode,
    type: coupon.type === 'flat' ? 'flat' : 'percent',
    value: Math.max(0, Number(coupon.value) || 0),
    minOrder: Math.max(0, Number(coupon.minOrder) || 0),
    maxDiscount: Math.max(0, Number(coupon.maxDiscount) || 0),
    active: coupon.active !== false,
    desc: coupon.desc || ''
  };
  const exists = list.some(c => c.code === cleanCode);
  const next = exists ? list.map(c => (c.code === cleanCode ? normalized : c)) : [normalized, ...list];
  saveData(DB_KEYS.COUPONS, next);
  logAudit('SAVE_COUPON', actor, { code: cleanCode });
  return next;
}

export function deleteCoupon(code, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const next = getCoupons().filter(c => c.code !== code);
  saveData(DB_KEYS.COUPONS, next);
  logAudit('DELETE_COUPON', actor, { code });
  return next;
}

export function validateCoupon(code, subtotal = 0) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return { valid: false, reason: 'Enter a coupon code.', discountAmount: 0 };
  const match = getCoupons().find(c => c.code === clean && c.active !== false);
  if (!match) return { valid: false, reason: `Coupon "${clean}" is invalid or inactive.`, discountAmount: 0 };
  if (subtotal < Number(match.minOrder || 0)) {
    return { valid: false, reason: `Minimum order ₹${match.minOrder} required for ${clean}.`, discountAmount: 0 };
  }
  let discount = match.type === 'flat' ? Number(match.value) : Math.round((subtotal * Number(match.value)) / 100);
  if (match.maxDiscount > 0) discount = Math.min(discount, Number(match.maxDiscount));
  discount = Math.min(discount, subtotal);
  return { valid: true, coupon: match, discountAmount: discount, reason: `${clean} applied (-₹${discount})` };
}

// =========================================================================
// DIGITAL PROOFS, CUSTOMER APPROVAL & 19-STAGE PRODUCTION + QUALITY CONTROL
// =========================================================================
export function submitDesignProof(orderId, { proofDataUrl = '', proofName = 'Digital Proof', versionNote = '' }, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required to send design proofs.');
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error(`Order ${orderId} not found.`);

  const nextVersion = (target.designProofs?.length || 0) + 1;
  const nowIso = new Date().toISOString();
  const proofEntry = {
    id: 'PRF-' + Date.now() + '-' + nextVersion,
    version: nextVersion,
    proofDataUrl: proofDataUrl || target.items?.[0]?.photos?.[0]?.previewData || target.items?.[0]?.image || '',
    proofName,
    versionNote: versionNote || `Digital Proof v${nextVersion} prepared by OM PRINTS`,
    uploadedBy: actor.email,
    createdAt: nowIso,
    status: 'Awaiting Customer Approval',
    customerComment: '',
    respondedAt: null
  };

  const timelineEntry = {
    status: target.status,
    stage: 'Customer Approval Pending',
    timestamp: nowIso,
    note: `Digital Proof v${nextVersion} sent for customer approval`
  };

  const nextOrders = orders.map(o =>
    o.id === orderId
      ? {
          ...o,
          productionStage: 'Customer Approval Pending',
          designApprovalStatus: 'Awaiting Approval',
          designProofs: [proofEntry, ...(o.designProofs || [])],
          timeline: [...(o.timeline || []), timelineEntry]
        }
      : o
  );

  saveData(DB_KEYS.ORDERS, nextOrders);
  emitCustomerNotification({
    customerEmail: target.email,
    orderId: target.id,
    type: 'PROOF_READY',
    dedupeKey: `PROOF_READY:${target.id}:v${nextVersion}`,
    title: 'Digital Proof Ready for Review',
    message: `Digital Proof v${nextVersion} is ready for your approval on Order #${target.id}.`
  });
  logAudit('SUBMIT_DESIGN_PROOF', actor, { orderId, version: nextVersion });
  return nextOrders;
}

export function respondToDesignProof(orderId, proofId, { decision, comment = '' }, actor) {
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error('Order not found.');
  if (!actor || (actor.role !== 'admin' && (target.email || '').toLowerCase() !== (actor.email || '').toLowerCase())) {
    throw new Error('Access denied: you can only review proofs for your own orders.');
  }
  if (!['Approved', 'Revision Requested'].includes(decision)) {
    throw new Error('Invalid proof decision.');
  }

  const nowIso = new Date().toISOString();
  const nextStage = decision === 'Approved' ? 'Design Approved' : 'Design Under Review';
  const nextProofs = (target.designProofs || []).map(p =>
    p.id === proofId ? { ...p, status: decision, customerComment: comment, respondedAt: nowIso, respondedBy: actor.email } : p
  );

  const timelineEntry = {
    status: target.status,
    stage: nextStage,
    timestamp: nowIso,
    note:
      decision === 'Approved'
        ? `Customer approved digital proof${comment ? ': ' + comment : ''}`
        : `Customer requested design revision${comment ? ': ' + comment : ''}`
  };

  const nextOrders = orders.map(o =>
    o.id === orderId
      ? {
          ...o,
          designApprovalStatus: decision,
          designApprovedAt: decision === 'Approved' ? nowIso : o.designApprovedAt,
          productionStage: nextStage,
          designProofs: nextProofs,
          timeline: [...(o.timeline || []), timelineEntry]
        }
      : o
  );

  saveData(DB_KEYS.ORDERS, nextOrders);
  emitCustomerNotification({
    customerEmail: target.email,
    orderId: target.id,
    type: decision === 'Approved' ? 'DESIGN_APPROVED' : 'DESIGN_REVISION',
    dedupeKey: `${decision}:${target.id}:${proofId}`,
    title: decision === 'Approved' ? 'Design Approved' : 'Design Revision Requested',
    message:
      decision === 'Approved'
        ? `Your design proof for Order #${target.id} is approved for production.`
        : `Revision request recorded for Order #${target.id}. Our studio will update your proof.`
  });
  logAudit('RESPOND_DESIGN_PROOF', actor, { orderId, proofId, decision });
  return nextOrders;
}

const PRODUCTION_EXECUTION_STAGES = [
  'Production Queued',
  'Printing in Progress',
  'Printing Completed',
  'Cutting and Finishing',
  'Packaging',
  'Ready for Dispatch'
];

export function updateOrderProductionStage(orderId, stage, { note = '', isInternal = false, machineId = null, trackingNumber = null, expectedDeliveryDate = null } = {}, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error(`Order ${orderId} not found.`);

  // Enforce Design Approval gate before starting production when custom proof was requested/awaiting
  if (
    PRODUCTION_EXECUTION_STAGES.includes(stage) &&
    (target.designApprovalStatus === 'Awaiting Approval' || target.designApprovalStatus === 'Revision Requested')
  ) {
    throw new Error('Cannot start production before customer approves the pending digital proof.');
  }

  // Enforce QC Passed gate before Ready for Dispatch if QC failed
  if (stage === 'Ready for Dispatch' && target.qualityCheck && target.qualityCheck.passed === false) {
    throw new Error('Quality Control check failed. Please complete rework and pass QC before marking Ready for Dispatch.');
  }

  // Map 19 production stage cleanly to top-level ORDER_STATUSES
  let topStatus = target.status;
  if (stage === 'Order Confirmed' || stage === 'Design Approved') topStatus = 'Confirmed';
  else if (['Production Queued', 'Printing in Progress', 'Printing Completed', 'Cutting and Finishing', 'Quality Checking', 'Rework Required', 'Packaging'].includes(stage)) {
    topStatus = 'In Production';
  } else if (stage === 'Ready for Dispatch') topStatus = 'Ready to Dispatch';
  else if (stage === 'Shipped') topStatus = 'Shipped';
  else if (stage === 'Delivered' || stage === 'Completed') topStatus = 'Delivered';
  else if (stage === 'Cancelled') topStatus = 'Cancelled';

  const nowIso = new Date().toISOString();
  const customerTimeline = isInternal
    ? target.timeline || []
    : [...(target.timeline || []), { status: topStatus, stage, timestamp: nowIso, note: note || `Stage updated to ${stage}` }];

  const nextInternal = isInternal
    ? [{ timestamp: nowIso, author: actor.email, stage, note }, ...(target.internalRemarks || [])]
    : target.internalRemarks || [];

  const nextOrders = orders.map(o =>
    o.id === orderId
      ? {
          ...o,
          status: topStatus,
          productionStage: stage,
          assignedMachineId: machineId || o.assignedMachineId || null,
          trackingNumber: trackingNumber !== null ? trackingNumber : o.trackingNumber || '',
          expectedDeliveryDate: expectedDeliveryDate !== null ? expectedDeliveryDate : o.expectedDeliveryDate || '',
          timeline: customerTimeline,
          internalRemarks: nextInternal
        }
      : o
  );

  saveData(DB_KEYS.ORDERS, nextOrders);
  if (!isInternal && ['Printing in Progress', 'Ready for Dispatch', 'Shipped', 'Delivered'].includes(stage)) {
    emitCustomerNotification({
      customerEmail: target.email,
      orderId: target.id,
      type: `STAGE_${stage.toUpperCase().replace(/\s+/g, '_')}`,
      dedupeKey: `STAGE:${target.id}:${stage}`,
      title: `Order Update: ${stage}`,
      message: `Order #${target.id} is now ${stage}.`
    });
  }
  logAudit('UPDATE_PRODUCTION_STAGE', actor, { orderId, stage, isInternal, machineId });
  return nextOrders;
}

export function recordQualityCheck(orderId, { checklist = {}, passed, remarks = '', reworkRequired = false }, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const orders = getOrders();
  const target = orders.find(o => o.id === orderId);
  if (!target) throw new Error(`Order ${orderId} not found.`);

  const nowIso = new Date().toISOString();
  const qcRecord = {
    passed: Boolean(passed) && !reworkRequired,
    reworkRequired: Boolean(reworkRequired),
    checklist,
    remarks,
    checkedBy: actor.email,
    checkedAt: nowIso
  };
  const nextStage = qcRecord.passed ? 'Packaging' : 'Rework Required';

  const nextOrders = orders.map(o =>
    o.id === orderId
      ? {
          ...o,
          qualityCheck: qcRecord,
          productionStage: nextStage,
          status: 'In Production',
          timeline: [
            ...(o.timeline || []),
            {
              status: 'In Production',
              stage: nextStage,
              timestamp: nowIso,
              note: qcRecord.passed ? 'Quality check passed; moving to packaging' : 'Quality check flagged rework'
            }
          ]
        }
      : o
  );
  saveData(DB_KEYS.ORDERS, nextOrders);
  logAudit('QUALITY_CHECK', actor, { orderId, passed: qcRecord.passed, nextStage });
  return nextOrders;
}

export function getCustomerOrderTracking(orderId, actor) {
  const order = getOrders().find(o => o.id === orderId);
  if (!order) return null;
  if (!actor || (actor.role !== 'admin' && (order.email || '').toLowerCase() !== (actor.email || '').toLowerCase())) {
    throw new Error('Access denied: cannot view another customer order.');
  }
  // Never expose private internalRemarks to customers
  const { internalRemarks, ...safeOrder } = order;
  return actor.role === 'admin' ? order : safeOrder;
}

// =========================================================================
// INVENTORY, STOCK TRANSACTIONS & SUPPLIERS
// =========================================================================
const SEED_INVENTORY = [
  { id: 'INV-PAPER-450', name: '450 GSM Velvet Art Card', category: 'Paper', unit: 'sheets', stock: 1200, minLevel: 250, unitCost: 6, supplierId: 'SUP-01' },
  { id: 'INV-INK-CMYK', name: 'Archival CMYK UV Ink Set', category: 'Ink', unit: 'liters', stock: 24, minLevel: 6, unitCost: 1450, supplierId: 'SUP-02' },
  { id: 'INV-MDF-8MM', name: '8mm High-Density MDF Board', category: 'Other Printing Supplies', unit: 'sheets', stock: 180, minLevel: 40, unitCost: 220, supplierId: 'SUP-01' },
  { id: 'INV-ACR-8MM', name: '8mm Crystal Cast Acrylic Sheet', category: 'Other Printing Supplies', unit: 'sheets', stock: 65, minLevel: 15, unitCost: 680, supplierId: 'SUP-02' },
  { id: 'INV-LAM-MATTE', name: 'Velvet Matte Lamination Roll', category: 'Lamination Materials', unit: 'rolls', stock: 14, minLevel: 4, unitCost: 950, supplierId: 'SUP-01' },
  { id: 'INV-BOX-CORR', name: 'Protective Frame Corrugated Mailer', category: 'Packaging Materials', unit: 'boxes', stock: 340, minLevel: 60, unitCost: 28, supplierId: 'SUP-01' }
];

const SEED_SUPPLIERS = [
  { id: 'SUP-01', name: 'Sri Balaji Paper & Frame Boards', contact: '+91 98450 11223', city: 'Bengaluru', materials: 'Art Paper, MDF Boards, Lamination, Packaging' },
  { id: 'SUP-02', name: 'Apex UV Inks & Cast Acrylics', contact: '+91 99001 44556', city: 'Bengaluru', materials: 'UV Inks, Cast Acrylic, Vinyl Media' }
];

export function getInventory() {
  const stored = loadData(DB_KEYS.INVENTORY, null);
  if (!stored || !Array.isArray(stored)) {
    saveData(DB_KEYS.INVENTORY, SEED_INVENTORY);
    return SEED_INVENTORY;
  }
  return stored;
}

export function saveInventoryItem(item, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const list = getInventory();
  const id = item.id || 'INV-' + Date.now();
  const clean = { ...item, id, stock: Math.max(0, Number(item.stock) || 0), minLevel: Math.max(0, Number(item.minLevel) || 0), unitCost: Math.max(0, Number(item.unitCost) || 0) };
  const exists = list.some(i => i.id === id);
  const next = exists ? list.map(i => (i.id === id ? clean : i)) : [clean, ...list];
  saveData(DB_KEYS.INVENTORY, next);
  logAudit('SAVE_INVENTORY_ITEM', actor, { id, name: clean.name, stock: clean.stock });
  return next;
}

export function getStockTransactions() {
  return loadData(DB_KEYS.STOCK_TX, []);
}

export function recordStockTransaction({ itemId, type, qty, orderId = '', note = '' }, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const deltaQty = Math.abs(Number(qty) || 0);
  if (deltaQty <= 0) throw new Error('Transaction quantity must be greater than 0.');
  const list = getInventory();
  const target = list.find(i => i.id === itemId);
  if (!target) throw new Error('Inventory item not found.');

  const settingsObj = getSettings();
  const signedDelta = type === 'OUT' ? -deltaQty : deltaQty;
  const nextStock = Number(target.stock) + signedDelta;
  if (nextStock < 0 && !settingsObj.allowNegativeStock) {
    throw new Error(`Insufficient stock for "${target.name}" (available: ${target.stock} ${target.unit}).`);
  }

  const nextInventory = list.map(i => (i.id === itemId ? { ...i, stock: nextStock } : i));
  saveData(DB_KEYS.INVENTORY, nextInventory);

  const tx = {
    id: 'TX-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
    itemId,
    itemName: target.name,
    type: type === 'OUT' ? 'OUT' : 'IN',
    qty: deltaQty,
    resultingStock: nextStock,
    orderId,
    note,
    actor: actor.email,
    timestamp: new Date().toISOString()
  };
  saveData(DB_KEYS.STOCK_TX, [tx, ...getStockTransactions()].slice(0, 500));
  logAudit('STOCK_TRANSACTION', actor, { itemId, type: tx.type, qty: deltaQty, resultingStock: nextStock });
  return { inventory: nextInventory, transaction: tx };
}

export function getSuppliers() {
  const stored = loadData(DB_KEYS.SUPPLIERS, null);
  if (!stored || !Array.isArray(stored)) {
    saveData(DB_KEYS.SUPPLIERS, SEED_SUPPLIERS);
    return SEED_SUPPLIERS;
  }
  return stored;
}

export function saveSupplier(supplier, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const list = getSuppliers();
  const id = supplier.id || 'SUP-' + Date.now();
  const clean = { ...supplier, id };
  const exists = list.some(s => s.id === id);
  const next = exists ? list.map(s => (s.id === id ? clean : s)) : [clean, ...list];
  saveData(DB_KEYS.SUPPLIERS, next);
  logAudit('SAVE_SUPPLIER', actor, { id, name: clean.name });
  return next;
}

// =========================================================================
// MACHINE MANAGEMENT
// =========================================================================
const SEED_MACHINES = [
  { id: 'MCH-01', name: 'Roland TrueVIS UV Flatbed', category: 'Acrylic & Rigid UV Printer', status: 'Available', capacityPerDay: '120 sq.ft', lastMaintenance: '2026-11-15', maintenanceLog: [] },
  { id: 'MCH-02', name: 'Canon imagePROGRAF PRO-4100', category: 'Fine Art Photo Press', status: 'Available', capacityPerDay: '250 prints', lastMaintenance: '2026-11-22', maintenanceLog: [] },
  { id: 'MCH-03', name: 'CNC Contour Router & Laser Cutter', category: 'MDF & Sunboard Die-Cutter', status: 'Available', capacityPerDay: '80 frames', lastMaintenance: '2026-11-10', maintenanceLog: [] }
];

export function getMachines() {
  const stored = loadData(DB_KEYS.MACHINES, null);
  if (!stored || !Array.isArray(stored)) {
    saveData(DB_KEYS.MACHINES, SEED_MACHINES);
    return SEED_MACHINES;
  }
  return stored;
}

export function saveMachine(machine, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const list = getMachines();
  const id = machine.id || 'MCH-' + Date.now();
  const clean = { maintenanceLog: [], ...machine, id };
  const exists = list.some(m => m.id === id);
  const next = exists ? list.map(m => (m.id === id ? clean : m)) : [clean, ...list];
  saveData(DB_KEYS.MACHINES, next);
  logAudit('SAVE_MACHINE', actor, { id, name: clean.name, status: clean.status });
  return next;
}

export function recordMachineMaintenance(machineId, { type = 'Routine Maintenance', note = '', nextStatus = 'Available' }, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const nowIso = new Date().toISOString();
  const next = getMachines().map(m => {
    if (m.id !== machineId) return m;
    const entry = { id: 'MNT-' + Date.now(), type, note, actor: actor.email, date: nowIso };
    return { ...m, status: nextStatus, lastMaintenance: nowIso.slice(0, 10), maintenanceLog: [entry, ...(m.maintenanceLog || [])] };
  });
  saveData(DB_KEYS.MACHINES, next);
  logAudit('MACHINE_MAINTENANCE', actor, { machineId, type, nextStatus });
  return next;
}

// =========================================================================
// QUOTATIONS MANAGEMENT (Customer Request -> Admin Quote -> Convert to Order)
// =========================================================================
export function getQuotations(requester = null) {
  const all = loadData(DB_KEYS.QUOTATIONS, []);
  if (!requester || requester.role === 'admin') return all;
  const email = (requester.email || '').trim().toLowerCase();
  return all.filter(q => (q.customerEmail || '').toLowerCase() === email);
}

export function createQuotationRequest(reqData, actor) {
  if (!actor) throw new Error('Please sign in to submit a quotation request.');
  const all = loadData(DB_KEYS.QUOTATIONS, []);
  const nowIso = new Date().toISOString();
  const quote = {
    id: 'QUO-' + (100 + all.length + 1) + '-' + Math.floor(10 + Math.random() * 90),
    customerName: reqData.customerName || actor.name,
    customerEmail: (reqData.customerEmail || actor.email).trim().toLowerCase(),
    customerPhone: reqData.customerPhone || actor.phone || '',
    productId: reqData.productId || 'CUSTOM',
    productName: reqData.productName || 'Custom Print Requirement',
    quantity: Math.max(1, Number(reqData.quantity) || 1),
    specifications: reqData.specifications || '',
    referenceFileName: reqData.referenceFileName || '',
    status: 'Requested',
    materialCost: 0,
    productionCost: 0,
    discount: 0,
    gstRate: Number(getSettings().gstRate ?? 18),
    deliveryCharge: 0,
    quotedTotal: 0,
    adminRemarks: '',
    convertedOrderId: null,
    createdAt: nowIso,
    updatedAt: nowIso
  };
  saveData(DB_KEYS.QUOTATIONS, [quote, ...all]);
  logAudit('CREATE_QUOTATION_REQUEST', actor, { quoteId: quote.id, productName: quote.productName });
  return quote;
}

export function prepareQuotation(quoteId, { materialCost = 0, productionCost = 0, discount = 0, deliveryCharge = 0, gstRate = 18, adminRemarks = '' }, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const all = loadData(DB_KEYS.QUOTATIONS, []);
  const target = all.find(q => q.id === quoteId);
  if (!target) throw new Error('Quotation not found.');

  const base = Math.max(0, Number(materialCost) + Number(productionCost) - Number(discount));
  const gstAmount = Math.round((base * Number(gstRate)) / 100);
  const quotedTotal = base + gstAmount + Math.max(0, Number(deliveryCharge));
  const nowIso = new Date().toISOString();

  const next = all.map(q =>
    q.id === quoteId
      ? {
          ...q,
          materialCost: Number(materialCost),
          productionCost: Number(productionCost),
          discount: Number(discount),
          gstRate: Number(gstRate),
          gstAmount,
          deliveryCharge: Number(deliveryCharge),
          quotedTotal,
          adminRemarks,
          status: 'Quoted',
          updatedAt: nowIso
        }
      : q
  );
  saveData(DB_KEYS.QUOTATIONS, next);
  emitCustomerNotification({
    customerEmail: target.customerEmail,
    orderId: quoteId,
    type: 'QUOTATION_READY',
    dedupeKey: `QUOTATION_READY:${quoteId}:${quotedTotal}`,
    title: 'Quotation Ready',
    message: `Your custom quotation #${quoteId} is ready (${moneyStr(quotedTotal)} incl. GST).`
  });
  logAudit('PREPARE_QUOTATION', actor, { quoteId, quotedTotal });
  return next;
}

export function respondToQuotation(quoteId, decision, comment = '', actor) {
  const all = loadData(DB_KEYS.QUOTATIONS, []);
  const target = all.find(q => q.id === quoteId);
  if (!target) throw new Error('Quotation not found.');
  if (!actor || (actor.role !== 'admin' && (target.customerEmail || '').toLowerCase() !== (actor.email || '').toLowerCase())) {
    throw new Error('Access denied.');
  }
  if (!['Accepted', 'Rejected'].includes(decision)) throw new Error('Invalid decision.');
  const next = all.map(q =>
    q.id === quoteId ? { ...q, status: decision, customerComment: comment, updatedAt: new Date().toISOString() } : q
  );
  saveData(DB_KEYS.QUOTATIONS, next);
  logAudit('RESPOND_QUOTATION', actor, { quoteId, decision });
  return next;
}

export function convertQuotationToOrder(quoteId, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const all = loadData(DB_KEYS.QUOTATIONS, []);
  const target = all.find(q => q.id === quoteId);
  if (!target) throw new Error('Quotation not found.');
  if (target.convertedOrderId) {
    throw new Error(`Quotation ${quoteId} has already been converted to Order #${target.convertedOrderId}.`);
  }
  if (target.status !== 'Accepted') {
    throw new Error('Customer must accept the quotation before converting it into an order.');
  }

  const nowIso = new Date().toISOString();
  const orders = getOrders();
  const orderId = 'OM-Q-' + (1000 + orders.length + 1);
  const newOrder = {
    id: orderId,
    invoiceNumber: 'INV-' + orderId,
    quotationId: quoteId,
    customer: target.customerName,
    email: target.customerEmail,
    phone: target.customerPhone,
    address: 'Custom Quotation Address',
    city: 'Bengaluru',
    pin: '560100',
    method: 'UPI / Online payment',
    date: nowIso,
    status: 'Confirmed',
    productionStage: 'Order Confirmed',
    designApprovalStatus: 'Not Required',
    paymentStatus: 'Pending Verification',
    timeline: [{ status: 'Confirmed', stage: 'Order Confirmed', timestamp: nowIso, note: `Converted from accepted Quotation #${quoteId}` }],
    items: [
      {
        uid: 'QITEM-' + Date.now(),
        id: target.productId || 'CUSTOM',
        name: target.productName,
        qty: target.quantity,
        price: Math.round(target.quotedTotal / Math.max(1, target.quantity)),
        size: target.specifications || 'Custom Quote',
        photos: []
      }
    ],
    total: target.quotedTotal
  };

  saveData(DB_KEYS.ORDERS, [newOrder, ...orders]);
  const nextQuotes = all.map(q => (q.id === quoteId ? { ...q, convertedOrderId: orderId, status: 'Converted', updatedAt: nowIso } : q));
  saveData(DB_KEYS.QUOTATIONS, nextQuotes);
  emitCustomerNotification({
    customerEmail: target.customerEmail,
    orderId,
    type: 'QUOTATION_CONVERTED',
    title: 'Quotation Converted to Order',
    message: `Accepted Quotation #${quoteId} is now Order #${orderId}.`
  });
  logAudit('CONVERT_QUOTATION_TO_ORDER', actor, { quoteId, orderId });
  return newOrder;
}

// =========================================================================
// EXPENSES & ORDER-WISE / BUSINESS PROFITABILITY
// =========================================================================
export const EXPENSE_CATEGORIES = [
  'Paper expenses',
  'Ink expenses',
  'Printing expenses',
  'Packaging expenses',
  'Delivery expenses',
  'Machine maintenance',
  'Operational expenses',
  'Other business expenses'
];

export function getExpenses() {
  return loadData(DB_KEYS.EXPENSES, []);
}

export function addExpense(expense, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const clean = {
    id: 'EXP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
    category: expense.category || 'Operational expenses',
    date: expense.date || new Date().toISOString().slice(0, 10),
    amount: Math.max(0, Number(expense.amount) || 0),
    paymentMethod: expense.paymentMethod || 'UPI / Bank',
    reference: expense.reference || '',
    orderId: expense.orderId || '',
    note: expense.note || '',
    createdBy: actor.email,
    createdAt: new Date().toISOString()
  };
  const next = [clean, ...getExpenses()];
  saveData(DB_KEYS.EXPENSES, next);
  logAudit('ADD_EXPENSE', actor, { id: clean.id, amount: clean.amount, orderId: clean.orderId });
  return next;
}

export function deleteExpense(id, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const next = getExpenses().filter(e => e.id !== id);
  saveData(DB_KEYS.EXPENSES, next);
  logAudit('DELETE_EXPENSE', actor, { id });
  return next;
}

export function computeOrderProfitability(orderId) {
  const order = getOrders().find(o => o.id === orderId);
  if (!order) return null;
  const revenue = Number(order.total || 0);
  const linkedActualExpenses = getExpenses()
    .filter(e => e.orderId === orderId)
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const estimatedMaterialCost = Math.round(revenue * 0.35);
  const estimatedProductionCost = Math.round(revenue * 0.15);
  const hasActual = linkedActualExpenses > 0;
  const costUsed = hasActual ? linkedActualExpenses : estimatedMaterialCost + estimatedProductionCost;
  return {
    orderId,
    revenue,
    estimatedMaterialCost,
    estimatedProductionCost,
    actualRecordedExpenses: linkedActualExpenses,
    costBasis: hasActual ? 'actual' : 'estimated',
    netProfit: revenue - costUsed
  };
}

export function computeBusinessProfitability() {
  const activeOrders = getOrders().filter(o => o.status !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const totalExpenses = getExpenses().reduce((s, e) => s + Number(e.amount || 0), 0);
  return {
    totalRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses
  };
}

// =========================================================================
// SAVED CUSTOM DESIGNS (Online Design Studio Persistence)
// =========================================================================
export function getSavedDesigns(requester = null) {
  const all = loadData(DB_KEYS.SAVED_DESIGNS, []);
  if (!requester || requester.role === 'admin') return all;
  const email = (requester.email || '').trim().toLowerCase();
  return all.filter(d => (d.ownerEmail || '').toLowerCase() === email);
}

export function saveCustomDesign(design, actor) {
  const ownerEmail = (actor?.email || design.ownerEmail || 'guest').trim().toLowerCase();
  const id = design.id || 'DSN-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5);
  const clean = {
    ...design,
    id,
    ownerEmail,
    updatedAt: new Date().toISOString(),
    createdAt: design.createdAt || new Date().toISOString()
  };
  const all = loadData(DB_KEYS.SAVED_DESIGNS, []);
  const exists = all.some(d => d.id === id);
  const next = exists ? all.map(d => (d.id === id ? clean : d)) : [clean, ...all];
  saveData(DB_KEYS.SAVED_DESIGNS, next);
  return clean;
}

export function deleteCustomDesign(designId, actor) {
  const all = loadData(DB_KEYS.SAVED_DESIGNS, []);
  const target = all.find(d => d.id === designId);
  if (!target) return all;
  if (actor?.role !== 'admin' && (target.ownerEmail || '').toLowerCase() !== (actor?.email || '').toLowerCase()) {
    throw new Error('Access denied: cannot delete another customer design.');
  }
  const next = all.filter(d => d.id !== designId);
  saveData(DB_KEYS.SAVED_DESIGNS, next);
  return next;
}

// Customer CRM Notes
export function addCustomerNote(email, noteText, actor) {
  if (!actor || actor.role !== 'admin') throw new Error('Unauthorized: Super Admin required.');
  const normalized = (email || '').trim().toLowerCase();
  const accounts = getAccounts();
  const next = accounts.map(a => {
    if (a.email.toLowerCase() !== normalized) return a;
    const notes = [{ id: 'NOTE-' + Date.now(), text: noteText, author: actor.email, date: new Date().toISOString() }, ...(a.crmNotes || [])];
    return { ...a, crmNotes: notes };
  });
  saveData(DB_KEYS.ACCOUNTS, next);
  logAudit('ADD_CRM_NOTE', actor, { targetEmail: normalized });
  return next;
}

// Full Database Export and Import for Backups
export function exportDatabaseBackup() {
  const data = {
    version: '2.1.0',
    exportDate: new Date().toISOString(),
    products: getProducts(),
    categories: getCategories(),
    orders: getOrders(),
    accounts: getAccounts(),
    payments: getPayments(),
    samples: getSamples(),
    notifications: getAllNotifications(),
    customSizeRequests: getCustomSizeRequests(),
    coupons: getCoupons(),
    inventory: getInventory(),
    stockTransactions: getStockTransactions(),
    suppliers: getSuppliers(),
    machines: getMachines(),
    quotations: loadData(DB_KEYS.QUOTATIONS, []),
    expenses: getExpenses(),
    savedDesigns: loadData(DB_KEYS.SAVED_DESIGNS, []),
    invoices: getInvoices(),
    whatsappEnquiries: getWhatsAppEnquiries(),
    customizationDrafts: loadData(DB_KEYS.CUSTOMIZATION_DRAFTS, {}),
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
    if (Array.isArray(data.categories)) saveData(DB_KEYS.CATEGORIES, data.categories);
    saveData(DB_KEYS.ORDERS, data.orders);
    if (Array.isArray(data.accounts)) saveData(DB_KEYS.ACCOUNTS, data.accounts);
    if (Array.isArray(data.payments)) saveData(DB_KEYS.PAYMENTS, data.payments);
    if (Array.isArray(data.samples)) saveData(DB_KEYS.SAMPLES, data.samples);
    if (Array.isArray(data.notifications)) saveData(DB_KEYS.NOTIFICATIONS, data.notifications);
    if (Array.isArray(data.customSizeRequests)) saveData(DB_KEYS.CUSTOM_SIZES, data.customSizeRequests);
    if (Array.isArray(data.coupons)) saveData(DB_KEYS.COUPONS, data.coupons);
    if (Array.isArray(data.inventory)) saveData(DB_KEYS.INVENTORY, data.inventory);
    if (Array.isArray(data.stockTransactions)) saveData(DB_KEYS.STOCK_TX, data.stockTransactions);
    if (Array.isArray(data.suppliers)) saveData(DB_KEYS.SUPPLIERS, data.suppliers);
    if (Array.isArray(data.machines)) saveData(DB_KEYS.MACHINES, data.machines);
    if (Array.isArray(data.quotations)) saveData(DB_KEYS.QUOTATIONS, data.quotations);
    if (Array.isArray(data.expenses)) saveData(DB_KEYS.EXPENSES, data.expenses);
    if (Array.isArray(data.savedDesigns)) saveData(DB_KEYS.SAVED_DESIGNS, data.savedDesigns);
    if (Array.isArray(data.invoices)) saveData(DB_KEYS.INVOICES, data.invoices);
    if (Array.isArray(data.whatsappEnquiries)) saveData(DB_KEYS.WHATSAPP_ENQUIRIES, data.whatsappEnquiries);
    if (data.customizationDrafts && typeof data.customizationDrafts === 'object') saveData(DB_KEYS.CUSTOMIZATION_DRAFTS, data.customizationDrafts);
    if (data.settings) saveData(DB_KEYS.SETTINGS, data.settings);
    logAudit('IMPORT_BACKUP', actor, { exportDate: data.exportDate });
    return true;
  } catch (err) {
    throw new Error('Failed to restore backup: ' + err.message);
  }
}

// Per-Product Independent Customization Drafts (Strict Image & Config Isolation)
export function getCustomizationDraft(productId, ownerEmail = 'guest') {
  if (!productId) return null;
  const key = `${(ownerEmail || 'guest').toLowerCase()}::${productId}`;
  const drafts = loadData(DB_KEYS.CUSTOMIZATION_DRAFTS, {});
  return drafts[key] || null;
}

export function saveCustomizationDraft(productId, draft, ownerEmail = 'guest') {
  if (!productId) return null;
  const key = `${(ownerEmail || 'guest').toLowerCase()}::${productId}`;
  const drafts = loadData(DB_KEYS.CUSTOMIZATION_DRAFTS, {});
  const record = {
    ...draft,
    productId,
    ownerEmail: (ownerEmail || 'guest').toLowerCase(),
    customizationId: draft?.customizationId || `CUST-${productId}-${Date.now().toString(36).toUpperCase()}`,
    updatedAt: new Date().toISOString()
  };
  saveData(DB_KEYS.CUSTOMIZATION_DRAFTS, { ...drafts, [key]: record });
  return record;
}

export function clearCustomizationDraft(productId, ownerEmail = 'guest') {
  if (!productId) return;
  const key = `${(ownerEmail || 'guest').toLowerCase()}::${productId}`;
  const drafts = loadData(DB_KEYS.CUSTOMIZATION_DRAFTS, {});
  if (drafts[key]) {
    const next = { ...drafts };
    delete next[key];
    saveData(DB_KEYS.CUSTOMIZATION_DRAFTS, next);
  }
}

// Persistent Invoice Records
export function getInvoices() {
  const stored = loadData(DB_KEYS.INVOICES, []);
  const orders = getOrders();
  const byOrderId = new Map(stored.map(inv => [inv.orderId, inv]));
  let changed = false;
  const settingsObj = getSettings();
  orders.forEach(ord => {
    if (!byOrderId.has(ord.id)) {
      const inv = buildInvoiceRecordFromOrder(ord, settingsObj);
      stored.push(inv);
      byOrderId.set(ord.id, inv);
      changed = true;
    }
  });
  if (changed) saveData(DB_KEYS.INVOICES, stored);
  return stored.sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
}

function buildInvoiceRecordFromOrder(order, settingsObj = getSettings()) {
  const snap = order.pricingSnapshot || {};
  const gstRate = Number(snap.gstRate ?? settingsObj.gstRate ?? 18);
  const finalTotal = Number(order.total || 0);
  const taxableAmount = snap.taxableAmount != null ? Number(snap.taxableAmount) : Number((finalTotal / (1 + gstRate / 100)).toFixed(2));
  const gstAmount = snap.gstAmount != null ? Number(snap.gstAmount) : Number((finalTotal - taxableAmount).toFixed(2));
  return {
    id: order.invoiceNumber || `INV-${order.id}`,
    invoiceNumber: order.invoiceNumber || `INV-${order.id}`,
    orderId: order.id,
    orderDate: order.date,
    issuedAt: order.date || new Date().toISOString(),
    customerName: order.customer || '',
    customerEmail: order.email || '',
    customerPhone: order.phone || '',
    customerAddress: order.address || '',
    customerGstin: order.customerGstin || order.gstin || '',
    businessName: settingsObj.businessName || 'OM PRINTS',
    businessGstin: settingsObj.gstin || '',
    subtotal: Number(snap.rawSubtotal ?? finalTotal),
    discounts: Number(snap.bulkDiscount || 0) + Number(snap.couponDiscount || 0),
    taxableAmount,
    gstRate,
    gstAmount,
    deliveryCharge: Number(snap.deliveryCharge || 0),
    finalAmount: finalTotal,
    paymentStatus: order.paymentStatus || 'Due on Delivery',
    paymentMethod: order.method || 'Standard',
    items: order.items || [],
    downloads: 0
  };
}

export function createOrGetInvoiceForOrder(orderOrId, actor) {
  const order = typeof orderOrId === 'string' ? getOrders().find(o => o.id === orderOrId) : orderOrId;
  if (!order) return null;
  const all = loadData(DB_KEYS.INVOICES, []);
  const existing = all.find(inv => inv.orderId === order.id);
  if (existing) return existing;
  const created = buildInvoiceRecordFromOrder(order);
  saveData(DB_KEYS.INVOICES, [created, ...all]);
  if (actor) logAudit('GENERATE_INVOICE', actor, { invoiceNumber: created.invoiceNumber, orderId: order.id });
  return created;
}

export function markInvoiceDownloaded(invoiceNumber, actor) {
  const all = loadData(DB_KEYS.INVOICES, []);
  const next = all.map(inv => inv.invoiceNumber === invoiceNumber ? { ...inv, downloads: (inv.downloads || 0) + 1, lastDownloadedAt: new Date().toISOString() } : inv);
  saveData(DB_KEYS.INVOICES, next);
  if (actor) logAudit('DOWNLOAD_INVOICE', actor, { invoiceNumber });
  return next;
}

// WhatsApp Enquiries Log
export function getWhatsAppEnquiries() {
  return loadData(DB_KEYS.WHATSAPP_ENQUIRIES, []);
}

export function logWhatsAppEnquiry({ productId = '', productName = '', enquiryType = 'General', message = '', customerEmail = '', customerName = '', qty = '', customDimensions = '' }) {
  const all = getWhatsAppEnquiries();
  const entry = {
    id: 'WA-' + Date.now().toString(36).toUpperCase(),
    timestamp: new Date().toISOString(),
    productId,
    productName,
    enquiryType,
    message,
    customerEmail,
    customerName,
    qty,
    customDimensions
  };
  saveData(DB_KEYS.WHATSAPP_ENQUIRIES, [entry, ...all].slice(0, 300));
  return entry;
}
