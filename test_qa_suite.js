// OM PRINTS Comprehensive QA & Regression Test Suite
// Validates Authentication, Security/RBAC, Catalogue Updates, Dynamic Size & Trusted Pricing,
// Custom Size Requests, Sample Indexing & Revisions, Order Approval Notifications (with deduplication),
// Payment Linking, and Backup/Restore.

import {
  hashPassword, verifyPassword,
  getProducts, addProduct, updateProduct, deleteProduct, toggleProductActive,
  getOrders, createOrder, updateOrderStatus, approveOrder, deleteOrder,
  createAccount, authenticate,
  getPayments, savePayments,
  getSamples, reviseOrderSample,
  getCustomSizeRequests, updateCustomSizeRequest,
  getNotificationsForCustomer, markNotificationRead, markAllNotificationsRead,
  resolveAuthoritativeItemPrice, formatDimensionsDisplay, STANDARD_SIZES,
  exportDatabaseBackup, importDatabaseBackup,
  getAuditLogs, CATEGORIES
} from './src/db.js';

// Polyfill minimal localStorage for Node environment testing
const storage = new Map();
global.localStorage = {
  getItem: key => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, val) => storage.set(key, String(val)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear()
};

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  FAIL: ${testName}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log('\n================================================');
  console.log('  STARTING OM PRINTS FULL QA & REGRESSION SUITE  ');
  console.log('================================================\n');

  // 1. Security & Password Hashing
  console.log('TEST GROUP 1: Security & Password Hashing');
  const plain = 'SecretPass@2026';
  const hashed = await hashPassword(plain);
  assert(hashed && hashed.length === 64, 'SHA-256 produces 64-char hex hash');
  assert(hashed !== plain, 'Password is never stored in plaintext');
  assert((await verifyPassword(plain, hashed)) === true, 'Valid password verifies against hash');
  assert((await verifyPassword('WrongPassword', hashed)) === false, 'Invalid password is rejected');

  // 2. Authentication & RBAC
  console.log('\nTEST GROUP 2: Authentication & Role-Based Access Control');
  const adminAuth = await authenticate('admin@omprints.in', 'OmPrints@123', 'admin');
  assert(adminAuth && adminAuth.role === 'admin', 'Default admin signs in with role "admin"');
  assert((await authenticate('admin@omprints.in', 'OmPrints@123', 'customer')) === null, 'Admin cannot sign in under customer role check');
  const unifiedAdminAuth = await authenticate('admin@omprints.in', 'OmPrints@123');
  assert(unifiedAdminAuth && unifiedAdminAuth.role === 'admin', 'Unified login routes admin@omprints.in to admin role');

  const seededCustomerAuth = await authenticate('customer@omprints.in', 'Customer@123', 'customer');
  assert(seededCustomerAuth && seededCustomerAuth.role === 'customer', 'Default seeded customer signs in cleanly');

  let blockedAdminReg = false;
  try {
    await createAccount({ name: 'Fake Admin', email: 'admin@omprints.in', password: 'Password123' });
  } catch {
    blockedAdminReg = true;
  }
  assert(blockedAdminReg === true, 'Cannot register duplicate account using admin@omprints.in');

  const newCustomer = await createAccount({
    name: 'Anil Test User',
    email: 'anil.test@example.com',
    phone: '9876543210',
    password: 'SecureUser@123'
  });
  assert(newCustomer && newCustomer.email === 'anil.test@example.com', 'Customer account registered');
  const customerAuth = await authenticate('anil.test@example.com', 'SecureUser@123', 'customer');
  assert(customerAuth && customerAuth.role === 'customer', 'Customer signs in successfully');

  // 3. Catalogue Requirements & Preservation
  console.log('\nTEST GROUP 3: Product Catalogue Modifications & Historical Preservation');
  // Pre-seed a legacy historical order containing INV-01 to prove migration does NOT delete historical orders
  localStorage.setItem('om_orders', JSON.stringify([{
    id: 'OM-LEGACY-INV',
    date: '2026-10-01T10:00:00.000Z',
    customer: 'Legacy Buyer',
    email: 'legacy@example.com',
    items: [{ id: 'INV-01', name: 'Royal Gold Foil Wedding & Event Invitations', price: 850, qty: 1 }],
    total: 850,
    status: 'Delivered'
  }]));
  // Simulate legacy om_products containing INV-01
  localStorage.setItem('om_products', JSON.stringify([
    { id: 'INV-01', name: 'Invitation Card', cat: 'Invitation Cards', price: 850, active: true },
    { id: 'WL 01', name: 'Family Tree Memories', cat: 'Wall Frames', price: 800, size: '17 × 20 in', active: true }
  ]));

  const prods = getProducts();
  assert(!prods.some(p => p.id === 'INV-01' || p.cat === 'Invitation Cards'), 'Invitation Cards removed from customer-facing catalog');
  assert(!CATEGORIES.includes('Invitation Cards'), 'Invitation Cards category removed from CATEGORIES');
  assert(getOrders().some(o => o.id === 'OM-LEGACY-INV'), 'Historical Invitation Card order preserved intact');

  const bizCards = prods.filter(p => p.cat === 'Business Cards');
  assert(bizCards.length === 1 && bizCards[0].id === 'BIZ-01', 'Only confirmed BIZ-01 shown in Business Cards (2nd design not invented)');
  assert(prods.some(p => p.id === 'ACR-01' && p.cat === 'Acrylic Frames'), 'Acrylic Wall Frame (ACR-01) available');
  assert(prods.some(p => p.id === 'ACR-02' && p.cat === 'Acrylic Frames'), 'Magnetic Acrylic Desk Block (ACR-02) available');
  assert(prods.some(p => p.id === 'SUN-01' && p.cat === 'Sunboard Cutouts'), 'Sunboard Cutout (SUN-01) available');
  assert(prods.find(p => p.id === 'WL 01')?.price === 800, 'Preserved MDF Frame WL 01 price (₹800)');

  // Product CRUD
  addProduct({ id: 'QA-TEST-01', name: 'QA Frame', cat: 'Wall Frames', price: 500, size: '8 × 10 in', active: true }, adminAuth);
  assert(getProducts().some(p => p.id === 'QA-TEST-01'), 'Admin can add product');
  updateProduct({ id: 'QA-TEST-01', price: 550 }, adminAuth);
  assert(getProducts().find(p => p.id === 'QA-TEST-01').price === 550, 'Admin can update product price');
  toggleProductActive('QA-TEST-01', adminAuth);
  assert(getProducts().find(p => p.id === 'QA-TEST-01').active === false, 'Admin can disable product visibility');
  deleteProduct('QA-TEST-01', adminAuth);
  assert(!getProducts().some(p => p.id === 'QA-TEST-01'), 'Admin can delete product');

  // 4. Dynamic Size & Trusted Price Validation
  console.log('\nTEST GROUP 4: Dynamic Sizes, Inch/CM Display & Trusted Pricing');
  assert(STANDARD_SIZES.length === 12, 'All 12 standard sizes configured');
  const dimText = formatDimensionsDisplay('20 × 24 in');
  assert(dimText.includes('20 × 24 in') && dimText.includes('50.8 × 61.0 cm'), 'Sample dimension displays both inches and cm cleanly');

  const wl01 = getProducts().find(p => p.id === 'WL 01');
  const opt20x24 = wl01.sizeOptions.find(s => s.label === '20 × 24 in');
  assert(Boolean(opt20x24), 'MDF Wall Frame supports 20 × 24 in option');

  const resolved = resolveAuthoritativeItemPrice({ id: 'WL 01', selectedSize: '20 × 24 in', price: 1 });
  assert(resolved.unitPrice === opt20x24.price && resolved.unitPrice > 1, 'Authoritative DB pricing overrides tampered frontend price');

  // Admin edits size option price and disables a size
  const updatedSizeOpts = wl01.sizeOptions.map(s =>
    s.label === '20 × 24 in' ? { ...s, price: 1150 } : s.label === '4 × 6 in' ? { ...s, enabled: false } : s
  );
  updateProduct({ id: 'WL 01', sizeOptions: updatedSizeOpts }, adminAuth);
  const resolvedUpdated = resolveAuthoritativeItemPrice({ id: 'WL 01', selectedSize: '20 × 24 in' });
  assert(resolvedUpdated.unitPrice === 1150, 'Admin updated size price reflects immediately in DB resolution');

  // 5. Order Creation (Trusted Pricing + Custom Size + Sample Indexing)
  console.log('\nTEST GROUP 5: Order Creation, Custom Size Requests & Sample Indexing');
  const placed = createOrder({
    customer: 'Anil Test User',
    email: 'anil.test@example.com',
    phone: '9876543210',
    address: 'Sy.No. 119/3, Doddathoguru',
    city: 'Bengaluru',
    pin: '560100',
    method: 'UPI / Online payment',
    items: [
      {
        uid: 'item-1',
        id: 'WL 01',
        name: 'Family Tree Memories',
        selectedSize: '20 × 24 in',
        price: 1, // Deliberately tampered price to verify DB enforcement!
        qty: 2,
        personalName: 'Sharma Family',
        photos: [{ mediaId: 'MED-1', name: 'family.jpg', width: 4000, height: 3000, previewData: 'data:image/jpeg;base64,abc', thumbData: 'data:image/jpeg;base64,abc' }]
      },
      {
        uid: 'item-2',
        id: 'SUN-01',
        name: 'Custom Die-Cut Sunboard Cutout',
        selectedSize: '12 × 18 in',
        price: 499,
        qty: 1,
        photos: []
      },
      {
        uid: 'item-3',
        id: 'WL 02',
        name: 'Multi Photo Love Frame',
        isCustomSizeRequest: true,
        customDimensions: '30 × 40 in',
        price: 750,
        qty: 1,
        photos: []
      }
    ],
    total: 99, // Deliberately tampered order total!
    shipping: 0
  }, customerAuth);

  assert(placed.total === (1150 * 2 + 499 + 750), `Order total computed from trusted DB prices (${placed.total} === 3549)`);
  assert(placed.items[0].selectedSizeCm === '50.8 × 61.0 cm', 'Order item preserves exact cm dimensions');

  const adminSamples = getSamples(adminAuth);
  assert(adminSamples.some(s => s.orderId === placed.id && s.dimensions === '20 × 24 in'), 'Sample indexed into om_samples for Admin');
  assert(getSamples(seededCustomerAuth).length === 0, 'Other customer cannot access Anil samples');

  const customReqs = getCustomSizeRequests();
  assert(customReqs.some(r => r.orderId === placed.id && r.requestedDimensions === '30 × 40 in'), 'MDF custom size request saved persistently');

  // 6. Customer Sample Editing & Security Guard
  console.log('\nTEST GROUP 6: Sample Revision & Authorization Guards');
  reviseOrderSample(placed.id, 'item-1', [{ mediaId: 'MED-2', name: 'revised.jpg', previewData: 'data:image/jpeg;base64,xyz' }], 'Updated Family', 'Please brighten', customerAuth);
  const revisedOrder = getOrders().find(o => o.id === placed.id);
  assert(revisedOrder.items[0].personalName === 'Updated Family' && revisedOrder.items[0].photos[0].name === 'revised.jpg', 'Customer revised Pending sample successfully');

  let blockedOtherCustomer = false;
  try {
    reviseOrderSample(placed.id, 'item-1', [], 'Hacked', '', seededCustomerAuth);
  } catch {
    blockedOtherCustomer = true;
  }
  assert(blockedOtherCustomer === true, 'Other customer blocked from editing another user sample');

  // 7. Admin Order Approval & Deduplicated Customer Notifications
  console.log('\nTEST GROUP 7: Order Approval & Customer Notifications');
  let blockedCustomerApproval = false;
  try {
    approveOrder(placed.id, customerAuth);
  } catch {
    blockedCustomerApproval = true;
  }
  assert(blockedCustomerApproval === true, 'Customer blocked from self-approving order');

  approveOrder(placed.id, adminAuth);
  const approvedOrder = getOrders().find(o => o.id === placed.id);
  assert(approvedOrder.status === 'Confirmed' && Boolean(approvedOrder.approvedAt), 'Admin approval moves order to Confirmed with timestamp');

  // Re-trigger approval to verify duplicate notifications are prevented
  updateOrderStatus(placed.id, 'Confirmed', 'Re-confirm', adminAuth);
  const notifs = getNotificationsForCustomer('anil.test@example.com');
  assert(notifs.length === 1, 'No duplicate approval notification generated');
  assert(notifs[0].title === 'ORDER CONFIRMED!' && notifs[0].message.includes('approved by OM Prints') && notifs[0].orderId === placed.id, 'Notification matches required approval format & order ID');
  assert(notifs[0].read === false, 'Notification starts unread');

  // Cannot edit sample after order is Confirmed
  let blockedPostApprovalEdit = false;
  try {
    reviseOrderSample(placed.id, 'item-1', [], 'Too Late', '', customerAuth);
  } catch {
    blockedPostApprovalEdit = true;
  }
  assert(blockedPostApprovalEdit === true, 'Sample editing locked once order is Confirmed');

  const afterRead = markNotificationRead(notifs[0].id, 'anil.test@example.com');
  assert(afterRead[0].read === true, 'Customer notification read status persists');
  markAllNotificationsRead('anil.test@example.com');
  assert(getNotificationsForCustomer('anil.test@example.com').every(n => n.read === true), 'Mark all read persists');

  // 8. Payment Guard, Backup/Restore & Audit
  console.log('\nTEST GROUP 8: Payment Rules, Backup/Restore & Audit');
  savePayments([{ id: 'PAY-1', orderId: placed.id, amount: placed.total, method: 'UPI', date: new Date().toISOString() }], adminAuth);
  let blockedDelete = false;
  try {
    deleteOrder(placed.id, adminAuth);
  } catch {
    blockedDelete = true;
  }
  assert(blockedDelete === true, 'Cannot delete order while linked payments exist');

  savePayments([], adminAuth);
  deleteOrder(placed.id, adminAuth);
  assert(!getOrders().some(o => o.id === placed.id), 'Order deleted cleanly after clearing linked payments');

  const backupJson = exportDatabaseBackup();
  assert(backupJson.includes('"version": "2.1.0"'), 'Backup JSON includes version 2.1.0, samples & notifications');
  assert(importDatabaseBackup(backupJson, adminAuth) === true, 'Database backup restored cleanly');
  assert(getAuditLogs().length > 0, 'Security audit log recorded operational events');

  console.log('\n================================================');
  console.log(`  QA SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================\n');

  if (failed > 0) process.exit(1);
}

runTestSuite();
