// Database Layer for OM PRINTS
// Robust LocalStorage-backed state with schema validation, seed data, and Web Crypto SHA-256 password hashing.

const DB_KEYS = {
  PRODUCTS: 'om_products',
  ORDERS: 'om_orders',
  ACCOUNTS: 'om_accounts',
  PAYMENTS: 'om_admin_payments',
  SETTINGS: 'om_admin_settings',
  AUDIT: 'om_audit_log'
};

// Web Crypto SHA-256 password hashing
export async function hashPassword(password, salt = 'om_salt_2026') {
  if (!password) return '';
  const textBuffer = new TextEncoder().encode(password + ':' + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', textBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(inputPassword, storedHashOrPlain, salt = 'om_salt_2026') {
  if (!inputPassword || !storedHashOrPlain) return false;
  // If stored in plain (e.g. from legacy demo), accept direct match
  if (storedHashOrPlain === inputPassword) return true;
  const computed = await hashPassword(inputPassword, salt);
  return computed === storedHashOrPlain;
}

// Initial Comprehensive Product Catalog
export const SEED_PRODUCTS = [
  // Commercial & Corporate Printing Services
  {
    id: 'BIZ-01',
    name: 'Premium Velvet Business Cards',
    cat: 'Business Cards',
    price: 499,
    size: '3.5 × 2.0 in',
    tag: 'Bestseller',
    desc: '450 GSM velvet touch cardstock with optional raised gold/silver metallic foil embellishment.',
    specifications: ['450 GSM Art Card', 'Velvet Soft-Touch Lamination', 'Raised Metallic Foil Options', 'Round or Sharp Corners', 'Pack of 100/500/1000'],
    minQty: 100,
    unit: 'cards',
    image: '/products/biz-card.svg',
    color: '#dce8fb',
    active: true
  },
  {
    id: 'BRO-01',
    name: 'Gloss & Matte Tri-Fold Brochures',
    cat: 'Brochures & Flyers',
    price: 899,
    size: 'A4 / 8.5 × 11 in (Folded)',
    tag: 'Popular',
    desc: 'High-impact promotional trifold brochures printed on 170-300 GSM premium gloss/matte art paper.',
    specifications: ['170/250/300 GSM Art Paper', 'Precision Machine Creased', 'Full Color Both Sides (CMYK)', 'High Gloss or Silky Matte Finish'],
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
    size: '6 × 3 ft (Customizable)',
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
    size: '18 × 24 in / A2',
    tag: 'Vibrant',
    desc: 'Museum-grade 300 GSM archival photo posters with rich, vibrant pigment inks for exhibitions and ads.',
    specifications: ['300 GSM Satin/Lustre Photo Paper', '12-Color Archival Pigment Inks', 'Zero Color Bleed', 'Rolled in Protective Tube'],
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
    size: 'A4 Letterhead + DL Envelope',
    tag: 'Corporate',
    desc: 'Complete branded corporate kit: premium 100 GSM bond letterheads, branded envelopes and memo pads.',
    specifications: ['100 GSM Sunshine Bond Paper', 'Printer-Friendly Laser/Inkjet Compatible', 'Matching Peel & Seal Envelopes', 'Official Corporate Branding'],
    minQty: 100,
    unit: 'kit',
    image: '/products/stationery-kit.svg',
    color: '#dce6ef',
    active: true
  },
  {
    id: 'INV-01',
    name: 'Royal Gold Foil Wedding & Event Invitations',
    cat: 'Invitation Cards',
    price: 850,
    size: '7 × 5 in with Outer Box',
    tag: 'Luxury',
    desc: 'Opulent wedding, anniversary, and gala invitations embellished with hot foil stamping & embossed borders.',
    specifications: ['600 GSM Rigid Textured Board', 'Hot Stamp Gold/Rose-Gold Foil', 'Custom Monogram Wax Seal Option', 'Matching Luxury Envelope Included'],
    minQty: 50,
    unit: 'cards',
    image: '/products/invitation-card.svg',
    color: '#f5d6d5',
    active: true
  },

  // Catalogue MDF Wall Frames
  { id: 'WL 01', image: '/products/wl-01.webp', name: 'Family Tree Memories', cat: 'Wall Frames', price: 800, size: '17 × 20 in', tag: 'Bestseller', desc: 'A beautiful family tree collage frame for your favourite moments.', color: '#f7d7bd', active: true },
  { id: 'WL 02', image: '/products/wl-02.webp', name: 'Multi Photo Love Frame', cat: 'Wall Frames', price: 750, size: '16 × 15 in', tag: 'Popular', desc: 'A creative collage to celebrate your favourite people.', color: '#dce8fb', active: true },
  { id: 'WL 03', image: '/products/wl-03.webp', name: 'Classic Family Collage', cat: 'Wall Frames', price: 350, size: '12 × 8 in', desc: 'A compact personalised wall frame.', color: '#f9e5c8', active: true },
  { id: 'WL 04', image: '/products/wl-04.webp', name: 'Love Couple Frame', cat: 'Wall Frames', price: 550, size: '15 × 10 in', desc: 'A thoughtful gift for couples.', color: '#f4d8e7', active: true },
  { id: 'WL 05', image: '/products/wl-05.webp', name: 'Happy Family Collage', cat: 'Wall Frames', price: 980, size: '20 × 17 in', tag: 'Premium', desc: 'A statement frame for family photographs.', color: '#d9e7dc', active: true },
  { id: 'WL 06', image: '/products/wl-06.webp', name: 'Love Is Photo Frame', cat: 'Wall Frames', price: 750, size: '17 × 11 in', desc: 'Celebrate love with a personalised photo collage.', color: '#e8ddfa', active: true },
  { id: 'WL 07', image: '/products/wl-07.webp', name: 'Infinite Memories Wall Frame', cat: 'Wall Frames', price: 620, size: '18 × 12 in', desc: 'Horizontal panorama collage for travel & family.', color: '#e8eef7', active: true },
  { id: 'WL 08', image: '/products/wl-08.webp', name: 'Heritage Heritage Wall Frame', cat: 'Wall Frames', price: 890, size: '22 × 16 in', tag: 'Popular', desc: 'Multi-window vintage portrait display frame.', color: '#fdf0e6', active: true },
  { id: 'WL 09', image: '/products/wl-09.webp', name: 'Anniversary Special Wall Frame', cat: 'Wall Frames', price: 699, size: '16 × 14 in', desc: 'Celebrate key milestone years with your partner.', color: '#f5eafa', active: true },
  { id: 'WL 10', image: '/products/wl-10.webp', name: 'Modern Minimalist Wall Frame', cat: 'Wall Frames', price: 520, size: '14 × 10 in', desc: 'Sleek black bezel with wide museum white mat.', color: '#eaf1ff', active: true },
  { id: 'WL 11', image: '/products/wl-11.webp', name: 'Grand Milestone Wall Frame', cat: 'Wall Frames', price: 1100, size: '24 × 18 in', tag: 'Premium', desc: 'High-capacity family heritage wall centerpiece.', color: '#e8ddfa', active: true },
  { id: 'WL 12', image: '/products/wl-12.webp', name: 'Sweet Home Collage Frame', cat: 'Wall Frames', price: 580, size: '15 × 12 in', desc: 'Welcoming home entrance photo display.', color: '#f9e5c8', active: true },
  { id: 'WL 13', image: '/products/wl-13.webp', name: 'Happy Family Large', cat: 'Wall Frames', price: 1200, size: '28 × 13 in', tag: 'Premium', desc: 'Large-format family collage frame.', color: '#f7e2b7', active: true },
  { id: 'WL 16', image: '/products/wl-16.webp', name: 'Memories Frame', cat: 'Wall Frames', price: 449, size: '16 × 11 in', desc: 'A simple way to keep memories close.', color: '#dce6ef', active: true },
  { id: 'WL 37', image: '/products/wl-37.webp', name: 'Happy Birthday Frame', cat: 'Wall Frames', price: 449, size: '12 × 11 in', desc: 'Personalised birthday photo frame.', color: '#f5d6d5', active: true },

  // Catalogue Clocks
  { id: 'CL 01', image: '/products/cl-01.webp', name: 'Photo Clock', cat: 'Clocks', price: 649, size: '14 × 15 in', tag: 'Popular', desc: 'A personalised clock featuring your photos.', color: '#dbe8fa', active: true },
  { id: 'CL 02', image: '/products/cl-02.webp', name: 'Round Photo Clock', cat: 'Clocks', price: 559, size: '12 × 12 in', desc: 'A personalised timepiece for your home.', color: '#f3e2c9', active: true },
  { id: 'CL 04', image: '/products/cl-04.webp', name: 'Diamond Photo Clock', cat: 'Clocks', price: 1199, size: '20 × 20 in', tag: 'Premium', desc: 'A statement personalised wall clock.', color: '#e2dafa', active: true },

  // Catalogue Table Frames
  { id: 'TL 01', image: '/products/tl-01.webp', name: 'Best Father Table Frame', cat: 'Table Frames', price: 299, size: '8 × 6 in', desc: 'A desk-sized personalised gift.', color: '#e8e1d5', active: true },
  { id: 'TL 04', image: '/products/tl-04.webp', name: 'My Family Table Frame', cat: 'Table Frames', price: 349, size: '8 × 6 in', desc: 'A lovely personalised table frame.', color: '#f5dfd2', active: true },
  { id: 'TL 08', image: '/products/tl-08.webp', name: 'King & Queen Frame', cat: 'Table Frames', price: 349, size: '8 × 6 in', desc: 'A couple gift with your favourite photo.', color: '#e9dff4', active: true },
  { id: 'TL 17', image: '/products/tl-17.webp', name: 'Birthday Photo Frame', cat: 'Table Frames', price: 349, size: '10 × 8 in', desc: 'A personalised birthday keepsake.', color: '#f7e4c8', active: true },

  // Mugs & Bottles
  { id: 'MUG-11', image: '/products/mug-11.webp', name: 'Ceramic 11oz Mug', cat: 'Mugs & Bottles', price: 299, size: '11 oz', desc: 'Your photo, name or message on a glossy ceramic mug.', color: '#e8eef7', active: true },
  { id: 'MUG-MAGIC', image: '/products/mug-magic.webp', name: 'Ceramic Magic Mug', cat: 'Mugs & Bottles', price: 499, size: '11 oz', tag: 'Popular', desc: 'Heat-activated color change mug revealing your photo.', color: '#ddd9ef', active: true },
  { id: 'BOT-SIP', image: '/products/bot-sip.webp', name: 'Aluminium Sipper Bottle', cat: 'Mugs & Bottles', price: 449, size: '750 ml', desc: 'A custom photo sipper bottle with carabiner hook.', color: '#d8eaf0', active: true },
  { id: 'BOT-SPORT', image: '/products/bot-sport.webp', name: 'Stainless Sports Bottle', cat: 'Mugs & Bottles', price: 299, size: '600 ml', desc: 'Personalised insulated bottle for fitness & everyday use.', color: '#e0e9f7', active: true },

  // Keychains
  { id: 'KEY-MDF', image: '/products/keychain-mdf.webp', name: 'MDF Photo Keychain', cat: 'Keychains', price: 99, size: '2 × 2 in', desc: 'Carry a favourite memory everywhere on durable MDF.', color: '#f4e2ce', active: true },
  { id: 'KEY-METAL', image: '/products/keychain-mdf.webp', name: 'Engraved Metal Keychain', cat: 'Keychains', price: 149, size: '1.5 × 2.5 in', desc: 'A sleek, premium polished metal photo keychain.', color: '#e3e7ed', active: true },

  // Trophies
  { id: 'TY 01', image: '/products/ty-01.webp', name: 'Classic Gold Star Trophy', cat: 'Trophies', price: 180, size: '8 in height', desc: 'Celebrate corporate & sports achievements with custom engraving.', color: '#f3dfb8', active: true },
  { id: 'TY 03', image: '/products/ty-03.webp', name: 'Crystal Acrylic Pinnacle Award', cat: 'Trophies', price: 299, size: '10 in height', tag: 'Premium', desc: 'A crystal-cut acrylic award for extraordinary recognition.', color: '#ead8bf', active: true },

  // Photo Gifts
  { id: 'LED-01', image: '/products/led-01.webp', name: 'Illuminated LED Acrylic Photo Frame', cat: 'Photo Gifts', price: 549, size: '9 × 7 in', desc: 'Warm LED backlighting brings your portrait to life.', color: '#e2e5f5', active: true },
  { id: 'PIG-01', image: '/products/pig-01.webp', name: 'Personalised Photo Piggy Bank', cat: 'Photo Gifts', price: 380, size: '7 × 9 in', desc: 'A fun personalised ceramic savings bank for kids & families.', color: '#f5dbe3', active: true },
  { id: 'PEN-01', image: '/products/pen-01.webp', name: 'Executive Wooden Pen & Card Stand', cat: 'Photo Gifts', price: 99, size: '4 × 3 in', desc: 'A functional desk accessory with customized laser engraving.', color: '#e8e1d4', active: true }
];

export const CATEGORIES = [
  'All Products',
  'Business Cards',
  'Brochures & Flyers',
  'Flex & Banners',
  'Posters & Large Format',
  'Packaging & Labels',
  'Corporate Stationery',
  'Invitation Cards',
  'Wall Frames',
  'Clocks',
  'Table Frames',
  'Mugs & Bottles',
  'Keychains',
  'Trophies',
  'Photo Gifts'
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

// Helper to safely load JSON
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

// Helper to safely save JSON
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`Error saving ${key}:`, err);
    return false;
  }
}

// Log audit event
export function logAudit(action, actor, details = {}) {
  try {
    const logs = loadData(DB_KEYS.AUDIT, []);
    const entry = {
      id: 'AUD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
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

// Product Management
export function getProducts() {
  const stored = loadData(DB_KEYS.PRODUCTS, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    saveData(DB_KEYS.PRODUCTS, SEED_PRODUCTS);
    return SEED_PRODUCTS;
  }
  return stored;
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
  const exists = products.find(p => p.id === product.id);
  if (exists) throw new Error(`Product with ID "${product.id}" already exists.`);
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
  const next = products.map(p => p.id === productId ? { ...p, active: !p.active } : p);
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
  
  // Admin account verification using salted SHA-256 hash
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
  const orders = getOrders();
  const newOrder = {
    id: 'OM-' + (1000 + orders.length + 1) + '-' + Math.floor(100 + Math.random() * 900),
    date: new Date().toISOString(),
    status: 'Pending',
    paymentStatus: orderData.method === 'UPI / Online payment' ? 'Pending Verification' : 'Due on Delivery',
    timeline: [
      { status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed by customer' }
    ],
    ...orderData
  };
  saveData(DB_KEYS.ORDERS, [newOrder, ...orders]);
  logAudit('CREATE_ORDER', actor || { email: orderData.email, role: 'customer' }, { orderId: newOrder.id, total: newOrder.total });
  return newOrder;
}

export function updateOrderStatus(orderId, nextStatus, note = '', actor) {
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
      timeline
    };
  });

  saveData(DB_KEYS.ORDERS, next);
  logAudit('UPDATE_ORDER_STATUS', actor, { orderId, nextStatus, note });
  return next;
}

export function updateOrder(order, actor) {
  const orders = getOrders();
  const next = orders.map(o => o.id === order.id ? { ...o, ...order } : o);
  saveData(DB_KEYS.ORDERS, next);
  logAudit('UPDATE_ORDER', actor, { orderId: order.id });
  return next;
}

export function deleteOrder(orderId, actor) {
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
    tagline: 'Premium Printing & Personalized Keepsakes',
    phone: '+91 96869 99333',
    email: 'contact@omprints.in',
    gstin: '29ABCDE1234F1Z5',
    upiId: 'omprints@okhdfcbank',
    currency: 'INR (₹)',
    address: 'Sy.No.119/3, Beside Sunshine Smart Kids School, Doddathoguru, Electronic City Phase-1, Bangalore – 560100',
    announcement: '✨ Welcome to OM PRINTS! Express 24-48 Hour Dispatch on All Custom & Corporate Print Orders.',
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
    version: '2.0.0',
    exportDate: new Date().toISOString(),
    products: getProducts(),
    orders: getOrders(),
    accounts: getAccounts(),
    payments: getPayments(),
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
    if (data.settings) saveData(DB_KEYS.SETTINGS, data.settings);
    logAudit('IMPORT_BACKUP', actor, { exportDate: data.exportDate });
    return true;
  } catch (err) {
    throw new Error('Failed to restore backup: ' + err.message);
  }
}
