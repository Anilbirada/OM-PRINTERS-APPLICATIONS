// OM PRINTS Comprehensive QA & Automated Test Suite
// Validates Authentication, Password Hashing, Catalog CRUD, Order Flow,
// Payment Linking, Role Authorization, and Backup/Restore.

import {
  hashPassword, verifyPassword,
  getProducts, addProduct, updateProduct, deleteProduct, toggleProductActive,
  getOrders, createOrder, updateOrderStatus, deleteOrder,
  createAccount, authenticate, updateAccount, deleteAccount,
  getPayments, savePayments,
  getSettings, saveSettings,
  exportDatabaseBackup, importDatabaseBackup,
  getAuditLogs, CATEGORIES, ORDER_STATUSES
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
  console.log('\n========================================');
  console.log('  STARTING OM PRINTS AUTOMATED QA SUITE ');
  console.log('========================================\n');

  // 1. Password Hashing & Web Crypto Verification
  console.log('TEST GROUP 1: Security & Password Hashing');
  const plain = 'SecretPass@2026';
  const hashed = await hashPassword(plain);
  assert(hashed && hashed.length === 64, 'SHA-256 produces 64-char hex hash');
  assert(hashed !== plain, 'Password is never stored in plaintext');

  const validMatch = await verifyPassword(plain, hashed);
  assert(validMatch === true, 'Valid password verifies correctly against hash');

  const invalidMatch = await verifyPassword('WrongPassword', hashed);
  assert(invalidMatch === false, 'Invalid password is firmly rejected');

  // 2. Authentication & Role-Based Access Control
  console.log('\nTEST GROUP 2: Authentication & Role-Based Access Control');
  const adminAuth = await authenticate('admin@omprints.in', 'OmPrints@123', 'admin');
  assert(adminAuth && adminAuth.role === 'admin', 'Default admin signs in with role "admin"');

  const adminRejectNonAdminRole = await authenticate('admin@omprints.in', 'OmPrints@123', 'customer');
  assert(adminRejectNonAdminRole === null, 'Admin cannot sign in under customer role check');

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
  assert(blockedAdminReg === true, 'Cannot register a duplicate/admin account using admin@omprints.in');

  const newCustomer = await createAccount({
    name: 'Anil Test User',
    email: 'anil.test@example.com',
    phone: '9876543210',
    password: 'SecureUser@123'
  });
  assert(newCustomer && newCustomer.email === 'anil.test@example.com', 'Customer account registered');

  const customerAuth = await authenticate('anil.test@example.com', 'SecureUser@123', 'customer');
  assert(customerAuth && customerAuth.role === 'customer', 'Customer signs in successfully');

  const customerWrongPass = await authenticate('anil.test@example.com', 'BadPass', 'customer');
  assert(customerWrongPass === null, 'Wrong password fails customer authentication');

  // 3. Product Catalog & Commercial Printing Services
  console.log('\nTEST GROUP 3: Product Catalogue & Specifications');
  const prods = getProducts();
  assert(prods.length >= 30, `Product catalogue initialized with ${prods.length} items (30+ required)`);
  assert(prods.some(p => p.id === 'BIZ-01' && p.cat === 'Business Cards'), 'Commercial service: Velvet Business Cards loaded');
  assert(prods.some(p => p.id === 'FLX-01' && p.cat === 'Flex & Banners'), 'Commercial service: Outdoor Flex Banners loaded');
  assert(prods.some(p => p.id === 'WL 01' && p.cat === 'Wall Frames'), 'Preserved catalogue: MDF Wall Frame WL 01 loaded');

  // Add new product
  const customProd = {
    id: 'TEST-CARD-99',
    name: 'QA Automated Test Card',
    cat: 'Business Cards',
    price: 399,
    size: '3.5 × 2.0 in',
    tag: 'Test',
    desc: 'Automated test product for QA verification',
    specifications: ['400 GSM', 'Matte Finish'],
    active: true
  };
  addProduct(customProd, { email: 'admin@omprints.in', role: 'admin' });
  const afterAdd = getProducts();
  assert(afterAdd.some(p => p.id === 'TEST-CARD-99'), 'Admin can add a new product to catalogue');

  // Update product price
  updateProduct({ id: 'TEST-CARD-99', price: 449 }, { email: 'admin@omprints.in', role: 'admin' });
  const afterUpdate = getProducts().find(p => p.id === 'TEST-CARD-99');
  assert(afterUpdate.price === 449, 'Admin can update product prices');

  // Toggle active visibility
  toggleProductActive('TEST-CARD-99', { email: 'admin@omprints.in', role: 'admin' });
  const afterToggle = getProducts().find(p => p.id === 'TEST-CARD-99');
  assert(afterToggle.active === false, 'Admin can toggle product visibility (deactivate)');

  // Delete product
  deleteProduct('TEST-CARD-99', { email: 'admin@omprints.in', role: 'admin' });
  assert(!getProducts().some(p => p.id === 'TEST-CARD-99'), 'Admin can delete a product');

  // 4. End-to-End Order Creation & Tracking Lifecycle
  console.log('\nTEST GROUP 4: End-to-End Order Creation & Status Lifecycle');
  const orderReq = {
    customer: 'Anil Test User',
    email: 'anil.test@example.com',
    phone: '9876543210',
    address: 'Sy.No. 119/3, Doddathoguru',
    city: 'Bengaluru',
    pin: '560100',
    method: 'UPI / Online payment',
    items: [
      { id: 'WL 01', name: 'Family Tree Memories', price: 800, qty: 1, personalName: 'Sharma Family' }
    ],
    total: 800,
    shipping: 0
  };
  const placed = createOrder(orderReq, customerAuth);
  assert(placed && placed.id.startsWith('OM-'), `Order placed with unique ref: ${placed.id}`);
  assert(placed.status === 'Pending', 'Initial order status is "Pending"');
  assert(placed.timeline && placed.timeline.length === 1, 'Initial timeline milestone logged');

  // Status progression through stages
  updateOrderStatus(placed.id, 'Confirmed', 'Payment received via UPI', adminAuth);
  let cur = getOrders().find(o => o.id === placed.id);
  assert(cur.status === 'Confirmed', 'Order status moved to "Confirmed"');

  updateOrderStatus(placed.id, 'In Production', 'Sent to Roland Large Format Press', adminAuth);
  cur = getOrders().find(o => o.id === placed.id);
  assert(cur.status === 'In Production', 'Order status moved to "In Production"');

  updateOrderStatus(placed.id, 'Ready to Dispatch', 'Quality inspection passed', adminAuth);
  cur = getOrders().find(o => o.id === placed.id);
  assert(cur.status === 'Ready to Dispatch', 'Order status moved to "Ready to Dispatch"');

  updateOrderStatus(placed.id, 'Delivered', 'Delivered to customer doorstep', adminAuth);
  cur = getOrders().find(o => o.id === placed.id);
  assert(cur.status === 'Delivered', 'Order status moved to "Delivered"');
  assert(cur.timeline.length === 5, 'Full 5-milestone audit timeline recorded');

  // 5. Payment Records Linking & Business Rule Deletion Guard
  console.log('\nTEST GROUP 5: Payment Records & Deletion Business Rules');
  const paymentEntry = {
    id: 'PAY-QA-001',
    orderId: placed.id,
    amount: 800,
    method: 'UPI / QR Scan',
    reference: 'UTR1234567890',
    date: new Date().toISOString(),
    status: 'Verified'
  };
  savePayments([paymentEntry], adminAuth);
  assert(getPayments().some(p => p.id === 'PAY-QA-001'), 'Manual payment record linked to order');

  // Deletion guard: Cannot delete order while linked payments exist
  let caughtGuard = false;
  try {
    deleteOrder(placed.id, adminAuth);
  } catch (err) {
    caughtGuard = true;
  }
  assert(caughtGuard === true, 'Business rule enforced: Cannot delete order while linked payments exist');

  // Clear payment first, then delete order
  savePayments([], adminAuth);
  deleteOrder(placed.id, adminAuth);
  assert(!getOrders().some(o => o.id === placed.id), 'Order deleted cleanly after removing linked payments');

  // 6. Database Disaster Recovery & Backup Export/Import
  console.log('\nTEST GROUP 6: Disaster Recovery & Full Backup Export/Restore');
  const backupJson = exportDatabaseBackup();
  assert(backupJson && backupJson.includes('"version": "2.0.0"'), 'Backup JSON exported with schema version 2.0.0');

  const restored = importDatabaseBackup(backupJson, adminAuth);
  assert(restored === true, 'Full database restore executed and verified');

  // 7. Audit Log Integrity
  console.log('\nTEST GROUP 7: Security Audit Trail');
  const logs = getAuditLogs();
  assert(logs.length > 0, `Audit log captured ${logs.length} administrative events`);
  assert(logs.some(l => l.action === 'CREATE_ORDER'), 'Audit captures customer order creation');
  assert(logs.some(l => l.action === 'UPDATE_ORDER_STATUS'), 'Audit captures admin status modification');

  console.log('\n========================================');
  console.log(`  QA SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED `);
  console.log('========================================\n');

  if (failed > 0) process.exit(1);
}

runTestSuite();
