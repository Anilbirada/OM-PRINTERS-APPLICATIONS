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
  getAuditLogs, CATEGORIES,
  calculateOrderPricing, validateCoupon, saveCoupon,
  submitDesignProof, respondToDesignProof, updateOrderProductionStage, recordQualityCheck, getCustomerOrderTracking,
  getInventory, recordStockTransaction, getMachines, recordMachineMaintenance,
  createQuotationRequest, prepareQuotation, respondToQuotation, convertQuotationToOrder,
  addExpense, computeOrderProfitability, computeBusinessProfitability,
  saveCustomDesign, getSavedDesigns, deleteCustomDesign,
  addCategory, getCategories, deleteCategory,
  getProductConfigOptions, getCustomizationDraft, saveCustomizationDraft,
  getInvoices, createOrGetInvoiceForOrder, markInvoiceDownloaded,
  logWhatsAppEnquiry, getWhatsAppEnquiries
} from './src/db.js';
import { evaluateDesignQuality } from './src/mediaStore.js';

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
  assert(!prods.some(p => p.id === 'ACR-02'), 'Magnetic Acrylic (ACR-02) removed from customer catalog');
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

  // 9. Dynamic Pricing Engine, Coupons, Bulk Discounts & GST
  console.log('\nTEST GROUP 9: Dynamic Pricing Engine, Coupons, Bulk Discounts & GST');
  const bizPricing = calculateOrderPricing({
    items: [{
      id: 'BIZ-01',
      qty: 5,
      selectedConfig: { material: '300 GSM', printingSides: 'Double Side', lamination: 'Glossy Lamination', premiumFinishing: 'Raised Metallic Foil', corners: 'Rounded Corners' }
    }],
    couponCode: 'OM10',
    applyDelivery: true
  });
  assert(bizPricing.items[0].unitPrice === (499 + 150 + 50 + 220 + 60), 'Authoritative pricing includes 300 GSM, Double Side, Glossy, Premium Raised Metallic Foil & Rounded Corners');
  const acrPricing = calculateOrderPricing({
    items: [{ id: 'ACR-01', selectedSize: '12 × 18 in', qty: 1, selectedConfig: { thickness: '8 mm', lamination: 'Glossy Lamination' } }]
  });
  assert(acrPricing.items[0].unitPrice === (899 + 200 + 40), 'Acrylic 8 mm + Glossy Lamination pricing resolved authoritatively');
  const broPricing = calculateOrderPricing({
    items: [{ id: 'BRO-01', selectedSize: 'A5', qty: 1, selectedConfig: { material: 'Glass Matte', lamination: 'Matte Lamination' } }]
  });
  assert(broPricing.items[0].unitPrice === (699 + 120 + 60), 'Brochure A5 + Glass Matte + Matte Lamination pricing resolved authoritatively');
  assert(bizPricing.bulkDiscount > 0, 'Bulk quantity tier discount applied for 5+ units');
  assert(bizPricing.couponDiscount > 0 && bizPricing.appliedCoupon?.code === 'OM10', 'Valid coupon OM10 applied cleanly');
  assert(bizPricing.gstAmount > 0 && bizPricing.taxableAmount > 0, 'GST taxable breakdown computed');

  // 10. Design Quality Report, Digital Proofs & Approval Gate
  console.log('\nTEST GROUP 10: Design Validation, Digital Proofs & Production Gate');
  assert(evaluateDesignQuality({ name: 'art.pdf', mimeType: 'application/pdf' }).level === 'YELLOW', 'PDF correctly flagged YELLOW for manual pre-press check');
  assert(evaluateDesignQuality({ name: 'tiny.jpg', width: 200, height: 200 }, '12 × 18 in').level === 'RED', 'Low-res image flagged RED');
  assert(evaluateDesignQuality({ name: 'hi.jpg', width: 2400, height: 3000 }, '8 × 10 in').level === 'GREEN', 'High-res image flagged GREEN');

  const customOrder = createOrder({
    customer: 'Anil Proof User',
    email: 'anil.test@example.com',
    phone: '9876543210',
    address: 'Electronic City',
    city: 'Bengaluru',
    pin: '560100',
    method: 'UPI / Online payment',
    items: [{ id: 'WL 01', name: 'Family Tree Memories', selectedSize: '12 × 15 in', qty: 1, photos: [{ name: 'pic.jpg', previewData: 'data:image/jpeg;base64,a' }] }]
  }, customerAuth);

  submitDesignProof(customOrder.id, { versionNote: 'Proof v1' }, adminAuth);
  let blockedPrematureProd = false;
  try {
    updateOrderProductionStage(customOrder.id, 'Printing in Progress', {}, adminAuth);
  } catch {
    blockedPrematureProd = true;
  }
  assert(blockedPrematureProd === true, 'Production blocked until customer approves digital proof');

  const proofId = getOrders().find(o => o.id === customOrder.id).designProofs[0].id;
  respondToDesignProof(customOrder.id, proofId, { decision: 'Approved', comment: 'Looks great' }, customerAuth);
  assert(getOrders().find(o => o.id === customOrder.id).designApprovalStatus === 'Approved', 'Customer approval saved on order');

  // 11. 19-Stage Production, QC Gate & Tracking Privacy
  console.log('\nTEST GROUP 11: Production Stages, QC Gate & Customer Tracking Privacy');
  updateOrderProductionStage(customOrder.id, 'Internal Note Only', { note: 'Secret margin note', isInternal: true }, adminAuth);
  const safeView = getCustomerOrderTracking(customOrder.id, customerAuth);
  assert(safeView.internalRemarks === undefined, 'Private internal remarks stripped from customer tracking view');

  recordQualityCheck(customOrder.id, { passed: false, reworkRequired: true, remarks: 'Dust speck on frame' }, adminAuth);
  let blockedFailedQcDispatch = false;
  try {
    updateOrderProductionStage(customOrder.id, 'Ready for Dispatch', {}, adminAuth);
  } catch {
    blockedFailedQcDispatch = true;
  }
  assert(blockedFailedQcDispatch === true, 'Failed QC blocks Ready for Dispatch');

  recordQualityCheck(customOrder.id, { passed: true, reworkRequired: false, remarks: 'Re-cleaned & passed' }, adminAuth);
  updateOrderProductionStage(customOrder.id, 'Ready for Dispatch', { trackingNumber: 'BLUEDART-999' }, adminAuth);
  assert(getOrders().find(o => o.id === customOrder.id).productionStage === 'Ready for Dispatch', 'Order moves to Ready for Dispatch after passing QC');

  // 12. Inventory Negative-Stock Guard, Machines & Dynamic Categories
  console.log('\nTEST GROUP 12: Inventory, Machines & Dynamic Categories');
  const firstInv = getInventory()[0];
  let blockedNegStock = false;
  try {
    recordStockTransaction({ itemId: firstInv.id, type: 'OUT', qty: 999999 }, adminAuth);
  } catch {
    blockedNegStock = true;
  }
  assert(blockedNegStock === true, 'Negative stock transaction prevented by default');
  recordStockTransaction({ itemId: firstInv.id, type: 'IN', qty: 25, note: 'PO-101' }, adminAuth);
  assert(getInventory()[0].stock === firstInv.stock + 25, 'Stock IN transaction updated inventory balance');

  const mchId = getMachines()[0].id;
  recordMachineMaintenance(mchId, { type: 'Calibration', nextStatus: 'Maintenance' }, adminAuth);
  assert(getMachines()[0].status === 'Maintenance', 'Machine maintenance status updated');

  addCategory('T-Shirts', adminAuth);
  assert(getCategories().includes('T-Shirts'), 'Dynamic category added by Super Admin');
  deleteCategory('T-Shirts', adminAuth);

  // 13. Quotations & Idempotent Order Conversion
  console.log('\nTEST GROUP 13: Quotations & Idempotent Conversion');
  const qReq = createQuotationRequest({ productName: '500 Custom Kits', quantity: 500, specifications: '450 GSM + Box' }, customerAuth);
  prepareQuotation(qReq.id, { materialCost: 4000, productionCost: 2000, discount: 500, gstRate: 18, deliveryCharge: 200 }, adminAuth);
  respondToQuotation(qReq.id, 'Accepted', 'Proceed', customerAuth);
  const convertedOrder = convertQuotationToOrder(qReq.id, adminAuth);
  assert(Boolean(convertedOrder.id) && convertedOrder.quotationId === qReq.id, 'Accepted quotation converted to order');
  let blockedDoubleConvert = false;
  try {
    convertQuotationToOrder(qReq.id, adminAuth);
  } catch {
    blockedDoubleConvert = true;
  }
  assert(blockedDoubleConvert === true, 'Duplicate conversion of quotation prevented');

  // 14. Expenses, Profitability & Saved Designs Ownership
  console.log('\nTEST GROUP 14: Expenses, Profitability & Design Ownership');
  addExpense({ category: 'Paper expenses', amount: 1200, orderId: customOrder.id, note: 'Frame boards' }, adminAuth);
  const ordProf = computeOrderProfitability(customOrder.id);
  const bizProf = computeBusinessProfitability();
  assert(ordProf.costBasis === 'actual' && ordProf.actualRecordedExpenses === 1200, 'Order profitability tracks actual linked expense');
  assert(bizProf.totalExpenses >= 1200, 'Business profitability aggregates recorded expenses cleanly');

  const savedDsn = saveCustomDesign({ title: 'My Card', bgColor: '#ffffff', frontElements: [] }, customerAuth);
  assert(getSavedDesigns(customerAuth).some(d => d.id === savedDsn.id), 'Saved design accessible by owner');
  let blockedOtherDesignDel = false;
  try {
    deleteCustomDesign(savedDsn.id, seededCustomerAuth);
  } catch {
    blockedOtherDesignDel = true;
  }
  assert(blockedOtherDesignDel === true, 'Other customer blocked from deleting another customer design');

  // 15. Customer Requirements Migration: Catalog, Image Isolation, Invoices & WhatsApp
  console.log('\nTEST GROUP 15: Customer Catalog Migration, Image Isolation, Invoices & WhatsApp');
  const migratedProducts = getProducts();
  const sunboard = migratedProducts.find(p => p.id === 'SUN-01');
  const acrylic = migratedProducts.find(p => p.id === 'ACR-01');
  const brochure = migratedProducts.find(p => p.id === 'BRO-01');
  const bizCard = migratedProducts.find(p => p.id === 'BIZ-01');
  assert(sunboard?.image === '/products/sunboard-lion.webp', 'Sunboard uses customer-approved Lion image');
  assert(migratedProducts.filter(p => p.image === '/products/sunboard-lion.webp').length === 1, 'Sunboard Lion image belongs exclusively to SUN-01');
  assert(acrylic?.image === '/products/acrylic-standoff.webp', 'Acrylic frame uses realistic standoff image');
  const acrylicCfg = getProductConfigOptions(acrylic);
  assert(acrylicCfg.laminations.some(l => l.label === 'Matte Lamination') && acrylicCfg.laminations.some(l => l.label === 'Glossy Lamination'), 'Acrylic frame has separate Matte & Glossy lamination');
  assert(!acrylicCfg.laminations.some(l => l.label.includes('Diamond')), 'Acrylic frame has no Diamond Polished Text LED option');
  const brochureCfg = getProductConfigOptions(brochure);
  assert((brochure?.sizeOptions || []).some(s => s.label === 'A5'), 'Brochure includes A5 size');
  assert(brochureCfg.materials.some(m => m.label === '90 GSM') && brochureCfg.materials.some(m => m.label === '130 GSM') && brochureCfg.materials.some(m => m.label === 'Glass Matte'), 'Brochure includes 90 GSM, 130 GSM & Glass Matte');
  assert(!brochureCfg.materials.some(m => m.label.includes('Art Paper')), 'Brochure removes Art Paper');
  const bizCfg = getProductConfigOptions(bizCard);
  assert(bizCfg.materials.some(m => m.label === '300 GSM') && bizCfg.premiumFinishings.some(f => f.label === 'Raised Metallic Foil'), 'Business cards configured with 300 GSM and Raised Metallic Foil');

  // Image Isolation across products
  saveCustomizationDraft('WL 01', { photos: [{ name: 'photoA.jpg', data: 'data:image/png;base64,AAA' }], selectedSize: '17 × 20 in' }, 'buyer@omprints.in');
  const frameBDraft = getCustomizationDraft('WL 08', 'buyer@omprints.in');
  const frameADraft = getCustomizationDraft('WL 01', 'buyer@omprints.in');
  assert(frameBDraft === null, 'Frame B does not receive Frame A uploaded photo');
  assert(frameADraft?.photos?.[0]?.name === 'photoA.jpg', 'Returning to Frame A restores saved customization');

  // Invoices & WhatsApp Enquiries
  const inv = createOrGetInvoiceForOrder(customOrder.id, adminAuth);
  assert(Boolean(inv?.invoiceNumber) && getInvoices().some(i => i.orderId === customOrder.id), 'Persistent invoice created for order');
  markInvoiceDownloaded(inv.invoiceNumber, adminAuth);
  assert(getInvoices().find(i => i.invoiceNumber === inv.invoiceNumber)?.downloads >= 1, 'Invoice download tracked');
  logWhatsAppEnquiry({ productId: 'MUG-11', productName: 'Ceramic 11oz Mug', enquiryType: 'Mug Bulk Order', qty: 50, customerEmail: 'buyer@omprints.in' });
  assert(getWhatsAppEnquiries().some(w => w.productId === 'MUG-11' && w.qty === 50), 'WhatsApp bulk enquiry logged');

  // 16. Failure, Deduplication & GSTIN Validation Tests
  console.log('\nTEST GROUP 16: Enterprise Failure, Deduplication & GSTIN Validation');
  let rejectedEmpty = false;
  try {
    createOrder({ customer: 'Anil', email: 'buyer@omprints.in', items: [] }, customerAuth);
  } catch {
    rejectedEmpty = true;
  }
  assert(rejectedEmpty === true, 'Zero-item order rejected');

  let rejectedBadGstin = false;
  try {
    createOrder({
      customer: 'Anil',
      email: 'buyer@omprints.in',
      gstin: 'BAD-GSTIN-123',
      items: [{ id: 'WL 01', name: 'Family Tree Memories', qty: 1 }]
    }, customerAuth);
  } catch {
    rejectedBadGstin = true;
  }
  assert(rejectedBadGstin === true, 'Invalid GSTIN format rejected on backend');

  const countBeforeIdemp = getOrders().length;
  const idempOrder1 = createOrder({
    idempotencyKey: 'TEST-IDEMP-001',
    customer: 'Anil',
    email: 'buyer@omprints.in',
    gstin: '29ABCDE1234F1Z5',
    items: [{ id: 'WL 01', name: 'Family Tree Memories', qty: 1 }]
  }, customerAuth);
  const idempOrder2 = createOrder({
    idempotencyKey: 'TEST-IDEMP-001',
    customer: 'Anil',
    email: 'buyer@omprints.in',
    gstin: '29ABCDE1234F1Z5',
    items: [{ id: 'WL 01', name: 'Family Tree Memories', qty: 1 }]
  }, customerAuth);
  assert(idempOrder1.id === idempOrder2.id && getOrders().length === countBeforeIdemp + 1, 'Duplicate order prevented via idempotencyKey');
  const gstInvoice = createOrGetInvoiceForOrder(idempOrder1.id, adminAuth);
  assert(gstInvoice.customerGstin === '29ABCDE1234F1Z5', 'Validated customer GSTIN propagated to persistent invoice');

  console.log('\n================================================');
  console.log(`  QA SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================\n');

  if (failed > 0) process.exit(1);
}

runTestSuite();
