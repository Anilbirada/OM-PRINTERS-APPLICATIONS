import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard, ShoppingBag, Boxes, Users, Wallet, BarChart3, Settings,
  LogOut, Search, Plus, Trash2, Edit3, Eye, Download, Upload, CheckCircle2,
  ArrowUpRight, FileText, RefreshCw, AlertCircle, X, Phone, Mail, Activity,
  PackageCheck, Ruler, Image as ImageIcon, Check, MessageCircle, Instagram,
  Printer, Cpu, TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, CartesianGrid
} from 'recharts';
import {
  getProducts, addProduct, updateProduct, deleteProduct, toggleProductActive,
  getOrders, updateOrderStatus, approveOrder, deleteOrder,
  getAccounts, updateAccount, deleteAccount,
  getPayments, savePayments,
  getSamples, getCustomSizeRequests, updateCustomSizeRequest,
  getSettings, saveSettings,
  exportDatabaseBackup, importDatabaseBackup,
  getAuditLogs, CATEGORIES, ORDER_STATUSES, STANDARD_SIZES,
  formatDimensionsDisplay, convertInchesToCm,
  getInvoices, createOrGetInvoiceForOrder, markInvoiceDownloaded, getWhatsAppEnquiries
} from './db.js';
import { SavedPhotos, Preview } from './PhotoCustomizer.jsx';
import { downloadOriginalMedia } from './mediaStore.js';
import BrandLogo from './BrandLogo.jsx';
import {
  ProductionQCView, InventorySuppliersView, MachinesView,
  FinanceOpsView
} from './AdminOperationsTabs.jsx';

const money = val => '₹' + Number(val || 0).toLocaleString('en-IN');

export default function AdminDashboard({ go, onSignOut, actor, onDataSync }) {
  const [tab, setTab] = useState('Overview');
  const [products, setProducts] = useState(getProducts);
  const [orders, setOrders] = useState(getOrders);
  const [accounts, setAccounts] = useState(getAccounts);
  const [payments, setPayments] = useState(getPayments);
  const [samples, setSamples] = useState(() => getSamples(actor));
  const [customSizeReqs, setCustomSizeReqs] = useState(getCustomSizeRequests);
  const [settings, setSettings] = useState(getSettings);
  const [auditLogs, setAuditLogs] = useState(getAuditLogs);
  const [invoices, setInvoices] = useState(getInvoices);
  const [waEnquiries, setWaEnquiries] = useState(getWhatsAppEnquiries);
  const [invoiceSearch, setInvoiceSearch] = useState('');

  const [toast, setToast] = useState('');
  const [errorToast, setErrorToast] = useState('');
  const showToast = msg => { setToast(msg); setTimeout(() => setToast(''), 3200); };
  const showError = msg => { setErrorToast(msg); setTimeout(() => setErrorToast(''), 4200); };

  // Modals & Active Edit states
  const [orderModal, setOrderModal] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [productModal, setProductModal] = useState(null);
  const [productImageDraft, setProductImageDraft] = useState('');
  const [productGalleryDraft, setProductGalleryDraft] = useState([]);
  const [sizeModalProduct, setSizeModalProduct] = useState(null);
  const [customerModal, setCustomerModal] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('All Products');
  const [customerSearch, setCustomerSearch] = useState('');
  const [sampleSearch, setSampleSearch] = useState('');

  // Temporary size editor state inside Size Management Modal
  const [newSizeLabel, setNewSizeLabel] = useState(STANDARD_SIZES[0].label);
  const [newSizeCustomLabel, setNewSizeCustomLabel] = useState('');
  const [newSizeCm, setNewSizeCm] = useState(STANDARD_SIZES[0].sizeCm);
  const [newSizePrice, setNewSizePrice] = useState('');

  const refreshAll = () => {
    setProducts(getProducts());
    setOrders(getOrders());
    setAccounts(getAccounts());
    setPayments(getPayments());
    setSamples(getSamples(actor));
    setCustomSizeReqs(getCustomSizeRequests());
    setSettings(getSettings());
    setAuditLogs(getAuditLogs());
    setInvoices(getInvoices());
    setWaEnquiries(getWhatsAppEnquiries());
    if (onDataSync) onDataSync();
    showToast('Dashboard refreshed with latest data');
  };

  // Metrics calculations
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(o => o.status === 'Pending').length;
  const inProductionOrders = orders.filter(o => o.status === 'In Production' || o.status === 'Confirmed').length;
  const completedOrders = orders.filter(o => o.status === 'Delivered').length;
  const cancelledOrders = orders.filter(o => o.status === 'Cancelled').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const totalCustomers = accounts.filter(a => a.role !== 'admin').length;

  const weeklyTrendData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const counts = {};
    days.forEach(d => { counts[d] = { day: d, orders: 0, revenue: 0 }; });
    orders.forEach(o => {
      const d = new Date(o.date);
      if (!isNaN(d)) {
        const dayName = days[d.getDay()];
        if (counts[dayName]) {
          counts[dayName].orders += 1;
          counts[dayName].revenue += Number(o.total) || 0;
        }
      }
    });
    return days.map(d => ({
      day: d,
      orders: counts[d].orders,
      revenue: counts[d].revenue
    }));
  }, [orders]);

  const statusPieData = useMemo(() => {
    const map = {};
    orders.forEach(o => { map[o.status] = (map[o.status] || 0) + 1; });
    const colors = {
      'Pending': '#f59e0b',
      'Confirmed': '#3b82f6',
      'In Production': '#8b5cf6',
      'Ready to Dispatch': '#06b6d4',
      'Shipped': '#10b981',
      'Delivered': '#059669',
      'Cancelled': '#ef4444'
    };
    return Object.keys(map).map(status => ({
      name: status,
      value: map[status],
      color: colors[status] || '#6366f1'
    }));
  }, [orders]);

  // Order Handlers
  const handleStatusChange = (orderId, newStatus) => {
    try {
      const updated = updateOrderStatus(orderId, newStatus, `Status updated by Admin`, actor);
      setOrders(updated);
      setSamples(getSamples(actor));
      setAuditLogs(getAuditLogs());
      if (onDataSync) onDataSync();
      showToast(
        newStatus === 'Confirmed'
          ? `Order ${orderId} approved! Customer notification sent.`
          : `Order ${orderId} updated to ${newStatus}`
      );
    } catch (err) {
      showError(err.message);
    }
  };

  const handleApproveOrder = orderId => {
    try {
      const updated = approveOrder(orderId, actor);
      setOrders(updated);
      setSamples(getSamples(actor));
      setAuditLogs(getAuditLogs());
      if (onDataSync) onDataSync();
      if (orderModal?.id === orderId) {
        setOrderModal(updated.find(o => o.id === orderId) || null);
      }
      showToast(`ORDER CONFIRMED! Notification sent to customer for ${orderId}.`);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteOrder = orderId => {
    if (window.confirm(`Are you sure you want to delete order ${orderId}? This cannot be undone.`)) {
      try {
        const updated = deleteOrder(orderId, actor);
        setOrders(updated);
        setAuditLogs(getAuditLogs());
        if (onDataSync) onDataSync();
        showToast(`Order ${orderId} deleted successfully.`);
        if (orderModal?.id === orderId) setOrderModal(null);
      } catch (err) {
        showError(err.message);
      }
    }
  };

  // Product Handlers
  const handleSaveProduct = e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = fd.get('id').trim();
    const name = fd.get('name').trim();
    const cat = fd.get('cat');
    const price = Number(fd.get('price'));
    const size = fd.get('size').trim();
    const sizeCm = fd.get('sizeCm').trim() || convertInchesToCm(size);
    const tag = fd.get('tag').trim();
    const desc = fd.get('desc').trim();
    const image = fd.get('image').trim() || '/products/wl-01.webp';
    const specsRaw = fd.get('specifications').trim();
    const specifications = specsRaw ? specsRaw.split('\n').map(s => s.trim()).filter(Boolean) : [];
    const supportsCustomSize = fd.get('supportsCustomSize') === 'on';
    const customizable = fd.get('customizable') === 'on';

    if (!id || !name || !Number.isFinite(price) || price <= 0) {
      return showError('Please fill in valid Product ID, Name, and Price.');
    }

    const existing = productModal?.item;
    const materialsRaw = (fd.get('configMaterials') || '').toString().trim();
    const laminationsRaw = (fd.get('configLaminations') || '').toString().trim();
    let configOptions = existing?.configOptions ? { ...existing.configOptions } : undefined;
    if (materialsRaw || laminationsRaw) {
      configOptions = configOptions || {};
      if (materialsRaw) {
        configOptions.materials = materialsRaw.split(',').map(s => s.trim()).filter(Boolean).map((label, idx) => ({ label, delta: idx === 0 ? 0 : 60 }));
      }
      if (laminationsRaw) {
        configOptions.laminations = laminationsRaw.split(',').map(s => s.trim()).filter(Boolean).map((label, idx) => ({ label, delta: idx === 0 ? 0 : 40 }));
      }
    }
    const payload = {
      ...(existing || {}),
      id, name, cat, price, size, sizeCm, tag, desc,
      image: productImageDraft || image,
      gallery: productGalleryDraft,
      specifications,
      ...(configOptions ? { configOptions } : {}),
      supportsCustomSize, customizable, active: existing ? existing.active !== false : true
    };

    try {
      let next;
      if (productModal?.isEdit) {
        next = updateProduct(payload, actor);
        showToast(`Product ${id} updated.`);
      } else {
        next = addProduct(payload, actor);
        showToast(`Product ${id} created.`);
      }
      setProducts(next);
      setProductModal(null);
      setAuditLogs(getAuditLogs());
      if (onDataSync) onDataSync();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteProduct = productId => {
    if (window.confirm(`Delete product ${productId}?`)) {
      try {
        const next = deleteProduct(productId, actor);
        setProducts(next);
        setAuditLogs(getAuditLogs());
        if (onDataSync) onDataSync();
        showToast(`Product ${productId} removed from catalog.`);
      } catch (err) {
        showError(err.message);
      }
    }
  };

  const handleToggleProduct = productId => {
    try {
      const next = toggleProductActive(productId, actor);
      setProducts(next);
      if (onDataSync) onDataSync();
      showToast(`Product visibility updated.`);
    } catch (err) {
      showError(err.message);
    }
  };

  // Dynamic Size & Price Management Handlers
  const openSizeManager = product => {
    setSizeModalProduct({
      ...product,
      sizeOptions: Array.isArray(product.sizeOptions) ? [...product.sizeOptions] : []
    });
    setNewSizeLabel(STANDARD_SIZES[0].label);
    setNewSizeCm(STANDARD_SIZES[0].sizeCm);
    setNewSizeCustomLabel('');
    setNewSizePrice(String(product.price || ''));
  };

  const handleAddSizeOption = e => {
    e.preventDefault();
    const label = newSizeLabel === '__custom__' ? newSizeCustomLabel.trim() : newSizeLabel;
    const price = Number(newSizePrice);
    if (!label) return showError('Enter a size label.');
    if (!Number.isFinite(price) || price <= 0) return showError('Enter a valid positive price.');

    const existing = sizeModalProduct.sizeOptions || [];
    if (existing.some(s => s.label === label)) {
      return showError(`Size "${label}" already exists for this product. Edit it below.`);
    }

    const nextOptions = [
      ...existing,
      { label, sizeCm: newSizeCm.trim() || convertInchesToCm(label), price, enabled: true }
    ];
    const updatedProd = { ...sizeModalProduct, sizeOptions: nextOptions };
    const nextList = updateProduct(updatedProd, actor);
    setProducts(nextList);
    setSizeModalProduct(updatedProd);
    if (onDataSync) onDataSync();
    showToast(`Added size ${label} at ${money(price)}`);
  };

  const handleUpdateSizeOption = (index, changes) => {
    const nextOptions = sizeModalProduct.sizeOptions.map((opt, idx) =>
      idx === index ? { ...opt, ...changes } : opt
    );
    const updatedProd = { ...sizeModalProduct, sizeOptions: nextOptions };
    const nextList = updateProduct(updatedProd, actor);
    setProducts(nextList);
    setSizeModalProduct(updatedProd);
    if (onDataSync) onDataSync();
  };

  const handleRemoveSizeOption = index => {
    const nextOptions = sizeModalProduct.sizeOptions.filter((_, idx) => idx !== index);
    const updatedProd = { ...sizeModalProduct, sizeOptions: nextOptions };
    const nextList = updateProduct(updatedProd, actor);
    setProducts(nextList);
    setSizeModalProduct(updatedProd);
    if (onDataSync) onDataSync();
    showToast('Size option removed.');
  };

  // Customer Handlers
  const handleSaveCustomer = async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = fd.get('name').trim();
    const email = fd.get('email').trim().toLowerCase();
    const phone = fd.get('phone').trim();
    const address = fd.get('address').trim();
    const city = fd.get('city').trim();
    const status = fd.get('status');
    const password = fd.get('password');

    try {
      const updated = await updateAccount(email, { name, phone, address, city, status, ...(password ? { password } : {}) }, actor);
      setAccounts(updated);
      setCustomerModal(null);
      setAuditLogs(getAuditLogs());
      showToast(`Customer account ${email} updated.`);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteCustomer = email => {
    if (window.confirm(`Delete customer ${email}? Historical orders will be preserved.`)) {
      try {
        const updated = deleteAccount(email, actor);
        setAccounts(updated);
        setAuditLogs(getAuditLogs());
        showToast(`Customer ${email} deleted.`);
      } catch (err) {
        showError(err.message);
      }
    }
  };

  // Settings & Backup Handlers
  const handleSaveSettings = e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const updated = {
      ...settings,
      storeName: fd.get('storeName').trim(),
      tagline: fd.get('tagline').trim(),
      phone: fd.get('phone').trim(),
      whatsappNumber: fd.get('whatsappNumber').replace(/\D/g, ''),
      instagramHandle: fd.get('instagramHandle').trim(),
      instagramUrl: fd.get('instagramUrl').trim(),
      email: fd.get('email').trim(),
      gstin: fd.get('gstin').trim(),
      upiId: fd.get('upiId').trim(),
      address: fd.get('address').trim(),
      announcement: fd.get('announcement').trim()
    };
    saveSettings(updated, actor);
    setSettings(updated);
    if (onDataSync) onDataSync();
    showToast('Store settings saved successfully.');
  };

  const handleDownloadBackup = () => {
    const backupJson = exportDatabaseBackup();
    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `om-prints-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Database backup downloaded.');
  };

  const handleRestoreBackup = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        importDatabaseBackup(evt.target.result, actor);
        refreshAll();
        showToast('Database restored successfully from backup.');
      } catch (err) {
        showError(err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filtered Views
  const visibleOrders = useMemo(() => {
    return orders.filter(o => {
      const matchSearch = `${o.id} ${o.customer} ${o.email} ${o.phone} ${o.city}`.toLowerCase().includes(orderSearch.toLowerCase());
      const matchStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const visibleProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = `${p.id} ${p.name} ${p.cat}`.toLowerCase().includes(productSearch.toLowerCase());
      const matchCat = productCatFilter === 'All Products' || p.cat === productCatFilter;
      return matchSearch && matchCat;
    });
  }, [products, productSearch, productCatFilter]);

  const visibleCustomers = useMemo(() => {
    return accounts.filter(a => {
      if (a.role === 'admin') return false;
      return `${a.name} ${a.email} ${a.phone}`.toLowerCase().includes(customerSearch.toLowerCase());
    });
  }, [accounts, customerSearch]);

  const visibleSamples = useMemo(() => {
    return samples.filter(s =>
      `${s.orderId} ${s.customerName} ${s.customerEmail} ${s.productName} ${s.dimensions}`.toLowerCase().includes(sampleSearch.toLowerCase())
    );
  }, [samples, sampleSearch]);

  return (
    <div className="admin-shell">
      {toast && <div className="toast-notice"><CheckCircle2 size={18} color="#22d3ee" /> {toast}</div>}
      {errorToast && <div className="toast-notice" style={{ background: '#b91c1c' }}><AlertCircle size={18} color="#ffffff" /> {errorToast}</div>}

      {/* Admin Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <BrandLogo variant="mark" size={44} />
          <div>
            <b style={{ fontSize: '18px', letterSpacing: '0.5px', color: '#0f172a' }}>OM PRINTS</b>
            <small style={{ display: 'block', fontSize: '12px', color: '#4f46e5', letterSpacing: '1px', fontWeight: '700' }}>ADMIN CONTROL</small>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
          {[
            ['Overview', LayoutDashboard],
            ['Orders', ShoppingBag, pendingOrders],
            ['Production & QC', Printer, inProductionOrders],
            ['Samples', ImageIcon, samples.length],
            ['Custom Sizes', Ruler, customSizeReqs.filter(r => r.status === 'Pending Review').length],
            ['Products', Boxes],
            ['Inventory', PackageCheck],
            ['Machines', Cpu],
            ['Customers', Users],
            ['Invoices', FileText, invoices.length],
            ['WhatsApp Enquiries', MessageCircle, waEnquiries.length],
            ['Payments', Wallet],
            ['Finance & Coupons', TrendingUp],
            ['Analytics', BarChart3],
            ['Audit Log', Activity],
            ['Settings', Settings]
          ].map(([name, Icon, countBadge]) => (
            <button
              key={name}
              className={`admin-nav-item ${tab === name ? 'active' : ''}`}
              onClick={() => { setTab(name); setOrderModal(null); setProductModal(null); }}
            >
              <Icon size={18} />
              <span>{name}</span>
              {countBadge > 0 && <i>{countBadge}</i>}
            </button>
          ))}
        </nav>

        <div style={{ paddingTop: '16px', borderTop: '1.5px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button className="admin-nav-item" onClick={() => go('home')}>
            <Eye size={18} />
            <span>Storefront</span>
          </button>
          <button className="admin-nav-item" onClick={onSignOut} style={{ color: '#dc2626' }}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Admin Main Body */}
      <main className="admin-body">
        <div className="admin-header-bar">
          <div>
            <span style={{ fontSize: '13px', fontWeight: '800', color: '#6366f1', textTransform: 'uppercase', letterSpacing: '1.5px' }}>MANAGEMENT WORKSPACE</span>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a' }}>{tab}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button className="btn btn-sm btn-outline" onClick={refreshAll} title="Refresh Data">
              <RefreshCw size={15} /> Refresh Data
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#ffffff', padding: '8px 16px', borderRadius: '24px', border: '1.5px solid #cbd5e1' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
              <b style={{ fontSize: '14px' }}>Master Admin</b>
            </div>
          </div>
        </div>

        {/* ================= TAB: OVERVIEW ================= */}
        {tab === 'Overview' && (
          <>
            <div className="admin-stat-cards">
              <div className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Gross Order Value</span>
                  <Wallet size={20} color="#4f46e5" />
                </div>
                <h3>{money(totalRevenue)}</h3>
                <small style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13.5px', marginTop: '8px', fontWeight: '600' }}>
                  <ArrowUpRight size={16} /> Authoritative order totals
                </small>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Pending Approval</span>
                  <ShoppingBag size={20} color="#f59e0b" />
                </div>
                <h3>{pendingOrders}</h3>
                <small style={{ color: '#475569', fontSize: '13.5px', marginTop: '8px', fontWeight: '600' }}>
                  Out of {totalOrders} total order(s)
                </small>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Submitted Samples</span>
                  <ImageIcon size={20} color="#8b5cf6" />
                </div>
                <h3>{samples.length}</h3>
                <small style={{ color: '#8b5cf6', fontSize: '13.5px', marginTop: '8px', fontWeight: '600' }}>
                  {inProductionOrders} in production/confirmed
                </small>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Total Customers</span>
                  <Users size={20} color="#ec4899" />
                </div>
                <h3>{totalCustomers}</h3>
                <small style={{ color: '#10b981', fontSize: '13.5px', marginTop: '8px', fontWeight: '600' }}>Registered accounts</small>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '24px', marginBottom: '32px' }}>
              <div className="admin-panel" style={{ margin: 0 }}>
                <div style={{ marginBottom: '16px' }}>
                  <b style={{ fontSize: '17px' }}>Weekly Revenue Trend</b>
                  <p style={{ fontSize: '14px', color: '#64748b' }}>Actual recorded daily gross order values</p>
                </div>
                <div style={{ height: '240px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weeklyTrendData}>
                      <defs>
                        <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                      <Tooltip formatter={val => [money(val), 'Revenue']} />
                      <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fill="url(#revenueGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="admin-panel" style={{ margin: 0 }}>
                <b style={{ fontSize: '17px', display: 'block', marginBottom: '6px' }}>Orders by Status</b>
                <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '16px' }}>Current distribution in pipeline</p>
                <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {statusPieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4}>
                          {statusPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <span style={{ color: '#94a3b8', fontSize: '15px' }}>No orders recorded yet</span>
                  )}
                </div>
              </div>
            </div>

            <div className="admin-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <b style={{ fontSize: '18px' }}>Recent Order Submissions</b>
                <button className="btn btn-sm btn-outline" onClick={() => setTab('Orders')}>
                  View All Orders <ArrowUpRight size={14} />
                </button>
              </div>
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 6).map(order => (
                      <tr key={order.id}>
                        <td><b>{order.id}</b><br /><small style={{ color: '#64748b' }}>{new Date(order.date).toLocaleDateString('en-IN')}</small></td>
                        <td><b>{order.customer}</b><br /><small style={{ color: '#64748b' }}>{order.phone || order.email}</small></td>
                        <td>{order.items?.reduce((s, i) => s + (i.qty || 1), 0)} items</td>
                        <td><b>{money(order.total)}</b></td>
                        <td>
                          <span className={`status-pill status-${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {order.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {order.status === 'Pending' && (
                              <button
                                className="btn btn-sm"
                                style={{ background: '#10b981', color: '#ffffff' }}
                                onClick={() => handleApproveOrder(order.id)}
                              >
                                <Check size={14} /> Approve Order
                              </button>
                            )}
                            <button className="btn btn-sm btn-outline" onClick={() => setOrderModal(order)}>
                              Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                          No orders placed yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ================= TAB: ORDERS ================= */}
        {tab === 'Orders' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
                <div className="search-input-wrap" style={{ flex: 1 }}>
                  <Search size={16} />
                  <input
                    placeholder="Search by Order ID, Customer, Phone, City..."
                    value={orderSearch}
                    onChange={e => setOrderSearch(e.target.value)}
                  />
                </div>
                <select
                  className="premium-select"
                  style={{ width: 'auto', minWidth: '210px' }}
                  value={orderStatusFilter}
                  onChange={e => setOrderStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses ({orders.length})</option>
                  {ORDER_STATUSES.map(st => (
                    <option key={st} value={st}>{st} ({orders.filter(o => o.status === st).length})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order Ref</th>
                    <th>Customer &amp; Contact</th>
                    <th>Items &amp; Dimensions</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Update Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders.map(order => (
                    <tr key={order.id}>
                      <td>
                        <b style={{ color: '#4f46e5' }}>{order.id}</b><br />
                        <small style={{ color: '#64748b' }}>{new Date(order.date).toLocaleDateString('en-IN')}</small>
                      </td>
                      <td>
                        <b>{order.customer}</b><br />
                        <small style={{ color: '#475569' }}><Phone size={11} style={{ display: 'inline', marginRight: '4px' }} />{order.phone || 'N/A'}</small><br />
                        <small style={{ color: '#64748b' }}>{order.email}</small>
                      </td>
                      <td>
                        {order.items?.map((it, idx) => (
                          <div key={idx} style={{ fontSize: '12.5px', marginBottom: '4px' }}>
                            <b>{it.name}</b> × {it.qty} · <span style={{ color: '#4338ca' }}>{formatDimensionsDisplay(it.selectedSize || it.size, it.selectedSizeCm || it.sizeCm)}</span>
                          </div>
                        ))}
                      </td>
                      <td><b>{money(order.total)}</b></td>
                      <td>
                        <span className={`status-pill status-${order.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <select
                          className="premium-select"
                          style={{ padding: '8px 12px', fontSize: '13.5px', minWidth: '155px' }}
                          value={order.status}
                          onChange={e => handleStatusChange(order.id, e.target.value)}
                        >
                          {ORDER_STATUSES.map(st => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {order.status === 'Pending' && (
                            <button
                              className="btn btn-sm"
                              style={{ background: '#10b981', color: '#ffffff' }}
                              onClick={() => handleApproveOrder(order.id)}
                              title="Approve Order & Notify Customer"
                            >
                              <Check size={14} /> Approve
                            </button>
                          )}
                          <button className="btn btn-sm btn-outline" onClick={() => setOrderModal(order)} title="View Order Details">
                            <Eye size={14} />
                          </button>
                          <button className="btn btn-sm btn-outline" style={{ color: '#ef4444' }} onClick={() => handleDeleteOrder(order.id)} title="Delete Order">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visibleOrders.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                        No orders matching current filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: SAMPLES ================= */}
        {tab === 'Samples' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <b style={{ fontSize: '18px' }}>Customer Submitted Samples &amp; Originals</b>
                <p style={{ fontSize: '13.5px', color: '#64748b' }}>
                  Inspect frame composites, verify sample dimensions in inches &amp; cm, and download full-resolution original print files.
                </p>
              </div>
              <div className="search-input-wrap" style={{ maxWidth: '340px' }}>
                <Search size={16} />
                <input
                  placeholder="Search by Order ID, Customer, Product..."
                  value={sampleSearch}
                  onChange={e => setSampleSearch(e.target.value)}
                />
              </div>
            </div>

            {visibleSamples.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 20px', border: '1.5px dashed #cbd5e1', borderRadius: '12px', color: '#64748b' }}>
                <ImageIcon size={40} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                <b>No customer samples uploaded yet</b>
                <p style={{ fontSize: '13px', marginTop: '4px' }}>When customers attach photos to orders, their previews, dimensions, and original print files appear here.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '20px' }}>
                {visibleSamples.map(sample => {
                  const prod = products.find(p => p.id === sample.productId) || { id: sample.productId, name: sample.productName, image: '/products/wl-01.webp' };
                  return (
                    <div key={sample.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '18px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <b style={{ color: '#4f46e5', fontSize: '14px' }}>{sample.orderId}</b>
                          <h4 style={{ fontSize: '16px', fontWeight: '800', marginTop: '2px' }}>{sample.productName}</h4>
                          <small style={{ color: '#475569' }}>{sample.customerName} ({sample.customerEmail})</small>
                        </div>
                        <span className={`status-pill status-${(sample.status || 'Pending').toLowerCase().replace(/\s+/g, '-')}`}>
                          {sample.status || 'Pending'}
                        </span>
                      </div>

                      <div style={{ padding: '8px 12px', background: '#eef2ff', borderRadius: '8px', fontSize: '13px', fontWeight: '700', color: '#3730a3', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Ruler size={15} /> Dimensions: {formatDimensionsDisplay(sample.dimensions, sample.dimensionsCm)}
                      </div>

                      <div style={{ background: '#ffffff', padding: '10px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                        <Preview product={prod} photos={sample.photos || []} />
                      </div>

                      {sample.personalName && (
                        <div style={{ fontSize: '13px', color: '#334155' }}>
                          <b>Inscription:</b> "{sample.personalName}"
                        </div>
                      )}
                      {sample.message && (
                        <div style={{ fontSize: '13px', color: '#475569' }}>
                          <b>Notes:</b> {sample.message}
                        </div>
                      )}

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 'auto' }}>
                        {(sample.photos || []).map((ph, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => downloadOriginalMedia(ph, actor)}
                          >
                            <Download size={14} /> Original #{idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: CUSTOM SIZES ================= */}
        {tab === 'Custom Sizes' && (
          <div className="admin-panel">
            <div style={{ marginBottom: '20px' }}>
              <b style={{ fontSize: '18px' }}>MDF &amp; Acrylic Custom Size Requests</b>
              <p style={{ fontSize: '13.5px', color: '#64748b' }}>
                Manage customer-requested custom frame dimensions submitted during checkout.
              </p>
            </div>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Order ID</th>
                    <th>Product</th>
                    <th>Customer</th>
                    <th>Requested Dimensions</th>
                    <th>Quoted Price (₹)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {customSizeReqs.map(req => (
                    <tr key={req.id}>
                      <td><b>{req.id}</b></td>
                      <td><b style={{ color: '#4f46e5' }}>{req.orderId}</b></td>
                      <td>{req.productName} ({req.productId})</td>
                      <td>
                        <b>{req.customerName}</b><br />
                        <small>{req.customerPhone || req.customerEmail}</small>
                      </td>
                      <td><b style={{ color: '#3730a3' }}>{req.requestedDimensions}</b></td>
                      <td>
                        <input
                          type="number"
                          className="form-control"
                          style={{ width: '110px', padding: '6px 10px' }}
                          defaultValue={req.quotedPrice || ''}
                          placeholder="Quote ₹"
                          onBlur={e => {
                            const val = Number(e.target.value);
                            if (val > 0) {
                              const next = updateCustomSizeRequest(req.id, { quotedPrice: val, status: 'Quoted' }, actor);
                              setCustomSizeReqs(next);
                              showToast(`Quoted ${money(val)} for ${req.id}`);
                            }
                          }}
                        />
                      </td>
                      <td>
                        <select
                          className="premium-select"
                          style={{ padding: '6px 10px', minWidth: '140px' }}
                          value={req.status || 'Pending Review'}
                          onChange={e => {
                            const next = updateCustomSizeRequest(req.id, { status: e.target.value }, actor);
                            setCustomSizeReqs(next);
                            showToast(`Custom size request ${req.id} updated.`);
                          }}
                        >
                          <option value="Pending Review">Pending Review</option>
                          <option value="Quoted">Quoted</option>
                          <option value="Approved">Approved</option>
                          <option value="Declined">Declined</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {customSizeReqs.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                        No custom size requests yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: PRODUCTS ================= */}
        {tab === 'Products' && (
          <div className="admin-panel">
            <div style={{ marginBottom: '16px', padding: '12px 16px', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: '10px', fontSize: '13px', color: '#3730a3' }}>
              <b>Business Cards Note:</b> Currently only confirmed design <b>BIZ-01</b> is listed under Business Cards. Once the owner confirms the second business card design, add it using <b>+ Add Product</b>.
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
                <div className="search-input-wrap" style={{ flex: 1 }}>
                  <Search size={16} />
                  <input
                    placeholder="Search by Product Name, Code, Category..."
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                  />
                </div>
                <select
                  className="premium-select"
                  style={{ width: 'auto', minWidth: '200px' }}
                  value={productCatFilter}
                  onChange={e => setProductCatFilter(e.target.value)}
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <button
                className="btn btn-primary"
                onClick={() => {
                  setProductImageDraft('/products/wl-01.webp');
                  setProductGalleryDraft([]);
                  setProductModal({ isEdit: false, item: null });
                }}
              >
                <Plus size={16} /> Add Product
              </button>
            </div>

            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Visual</th>
                    <th>Code</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Default Size</th>
                    <th>Base Price</th>
                    <th>Sizes Configured</th>
                    <th>Visibility</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map(p => (
                    <tr key={p.id}>
                      <td style={{ width: '64px' }}>
                        <img
                          src={p.image}
                          alt={p.name}
                          style={{ width: '48px', height: '48px', objectFit: 'contain', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                        />
                      </td>
                      <td><b style={{ color: '#4f46e5', fontSize: '14.5px' }}>{p.id}</b></td>
                      <td>
                        <b style={{ fontSize: '15px' }}>{p.name}</b>
                        {p.tag && <span style={{ marginLeft: '8px', fontSize: '11.5px', background: '#e0e7ff', color: '#4338ca', padding: '2px 7px', borderRadius: '4px', fontWeight: '700' }}>{p.tag}</span>}
                        <small style={{ display: 'block', color: '#475569', fontSize: '12.5px', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.desc}</small>
                      </td>
                      <td><span style={{ fontSize: '13.5px', color: '#334155' }}>{p.cat}</span></td>
                      <td><span style={{ fontSize: '13px', color: '#475569' }}>{formatDimensionsDisplay(p.size, p.sizeCm)}</span></td>
                      <td><b style={{ fontSize: '15.5px' }}>{money(p.price)}</b></td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => openSizeManager(p)}
                          title="Add, edit, enable/disable sizes and prices"
                        >
                          <Ruler size={14} /> {(p.sizeOptions || []).filter(s => s.enabled !== false).length || 0} Sizes
                        </button>
                      </td>
                      <td>
                        <button
                          className={`status-pill ${p.active !== false ? 'status-delivered' : 'status-cancelled'}`}
                          onClick={() => handleToggleProduct(p.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          {p.active !== false ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              setProductImageDraft(p.image || '');
                              setProductGalleryDraft(Array.isArray(p.gallery) && p.gallery.length ? p.gallery : (p.image ? [p.image] : []));
                              setProductModal({ isEdit: true, item: p });
                            }}
                            title="Edit Product"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button className="btn btn-sm btn-outline" style={{ color: '#ef4444' }} onClick={() => handleDeleteProduct(p.id)} title="Delete Product">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: CUSTOMERS ================= */}
        {tab === 'Customers' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div className="search-input-wrap" style={{ maxWidth: '360px' }}>
                <Search size={16} />
                <input
                  placeholder="Search customers by name, email, phone..."
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Email Address</th>
                    <th>Phone</th>
                    <th>Registered Location</th>
                    <th>Total Orders</th>
                    <th>Total Spent</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCustomers.map(acc => {
                    const customerOrders = orders.filter(o => o.email?.toLowerCase() === acc.email?.toLowerCase());
                    const spent = customerOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
                    return (
                      <tr key={acc.email}>
                        <td><b>{acc.name}</b></td>
                        <td>{acc.email}</td>
                        <td>{acc.phone || '—'}</td>
                        <td>{acc.city ? `${acc.city}, PIN ${acc.pincode || ''}` : '—'}</td>
                        <td><b>{customerOrders.length}</b> orders</td>
                        <td><b>{money(spent)}</b></td>
                        <td>
                          <span className={`status-pill ${acc.status !== 'Suspended' ? 'status-delivered' : 'status-cancelled'}`}>
                            {acc.status || 'Active'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button className="btn btn-sm btn-outline" onClick={() => setCustomerModal(acc)}>
                              <Edit3 size={14} /> Edit
                            </button>
                            <button className="btn btn-sm btn-outline" style={{ color: '#ef4444' }} onClick={() => handleDeleteCustomer(acc.email)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleCustomers.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                        No customer accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: PAYMENTS ================= */}
        {tab === 'Payments' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <b style={{ fontSize: '16px' }}>Manual Payment Register &amp; Verification</b>
                <p style={{ fontSize: '13px', color: '#64748b' }}>Record verified NEFT/IMPS, UPI reference IDs, and counter cash receipts.</p>
              </div>
              <button className="btn btn-primary" disabled={orders.length === 0} onClick={() => setPaymentModal({ isEdit: false, item: null })}>
                <Plus size={16} /> Add Payment Entry
              </button>
            </div>

            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Payment Ref</th>
                    <th>Linked Order</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Reference Code / UTR</th>
                    <th>Date Recorded</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(pay => (
                    <tr key={pay.id}>
                      <td><b>{pay.id}</b></td>
                      <td><b style={{ color: '#4f46e5' }}>{pay.orderId}</b></td>
                      <td><b>{money(pay.amount)}</b></td>
                      <td>{pay.method}</td>
                      <td><code>{pay.reference || '—'}</code></td>
                      <td>{new Date(pay.date).toLocaleDateString('en-IN')}</td>
                      <td><span className="status-pill status-delivered">{pay.status || 'Verified'}</span></td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline"
                          style={{ color: '#ef4444' }}
                          onClick={() => {
                            if (window.confirm('Delete this payment record?')) {
                              const next = payments.filter(p => p.id !== pay.id);
                              savePayments(next, actor);
                              setPayments(next);
                              showToast('Payment record removed.');
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                        No manual payment entries recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: ANALYTICS ================= */}
        {tab === 'Analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="admin-stat-cards">
              <div className="admin-stat-card">
                <span>Average Order Value (AOV)</span>
                <h3>{money(orders.length ? Math.round(totalRevenue / orders.length) : 0)}</h3>
              </div>
              <div className="admin-stat-card">
                <span>Total Items Sold</span>
                <h3>{orders.reduce((sum, o) => sum + (o.items?.reduce((s, i) => s + (i.qty || 1), 0) || 0), 0)}</h3>
              </div>
              <div className="admin-stat-card">
                <span>Fulfillment Rate</span>
                <h3>{orders.length ? Math.round((completedOrders / orders.length) * 100) : 0}%</h3>
              </div>
              <div className="admin-stat-card">
                <span>Cancellation Rate</span>
                <h3>{orders.length ? Math.round((cancelledOrders / orders.length) * 100) : 0}%</h3>
              </div>
            </div>

            <div className="admin-panel">
              <b style={{ fontSize: '16px', display: 'block', marginBottom: '8px' }}>Category Popularity Breakdown</b>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>Ordered units across categories</p>
              <div style={{ height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={CATEGORIES.slice(1).map(c => ({
                    cat: c,
                    units: orders.reduce((s, o) => s + (o.items?.filter(i => i.cat === c).reduce((is, item) => is + (item.qty || 1), 0) || 0), 0)
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="cat" interval={0} angle={-25} textAnchor="end" height={80} tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="units" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: INVOICES ================= */}
        {tab === 'Invoices' && (
          <div className="admin-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <b style={{ fontSize: '16px', display: 'block' }}>Invoice History &amp; Tax Billing</b>
                <p style={{ fontSize: '13px', color: '#64748b' }}>View, print, or download PDF GST/Tax invoices linked to customer orders.</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <div className="search-input-wrap" style={{ minWidth: '260px' }}>
                  <Search size={16} color="#64748b" />
                  <input
                    placeholder="Search invoice #, order ID, customer..."
                    value={invoiceSearch}
                    onChange={e => setInvoiceSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Taxable / GST</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices
                    .filter(inv => `${inv.invoiceNumber} ${inv.orderId} ${inv.customerName} ${inv.customerEmail}`.toLowerCase().includes(invoiceSearch.toLowerCase()))
                    .map(inv => {
                      const matchedOrder = orders.find(o => o.id === inv.orderId);
                      return (
                        <tr key={inv.invoiceNumber}>
                          <td><b>{inv.invoiceNumber}</b></td>
                          <td><code>{inv.orderId}</code></td>
                          <td><small>{inv.issuedAt ? new Date(inv.issuedAt).toLocaleDateString('en-IN') : '-'}</small></td>
                          <td>
                            <b>{inv.customerName || 'Customer'}</b>
                            <br />
                            <small style={{ color: '#64748b' }}>{inv.customerEmail}</small>
                          </td>
                          <td>
                            <small>
                              {money(inv.taxableAmount)} + {money(inv.gstAmount)} ({inv.gstRate}% GST)
                            </small>
                          </td>
                          <td><b>{money(inv.finalAmount)}</b></td>
                          <td><span className="status-pill status-confirmed">{inv.paymentStatus}</span></td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => {
                                if (matchedOrder) {
                                  createOrGetInvoiceForOrder(matchedOrder, actor);
                                  markInvoiceDownloaded(inv.invoiceNumber, actor);
                                  setInvoices(getInvoices());
                                  setInvoiceModal({ order: matchedOrder, item: null });
                                }
                              }}
                              disabled={!matchedOrder}
                            >
                              <FileText size={13} /> View / Print PDF
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No invoices generated yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: WHATSAPP ENQUIRIES ================= */}
        {tab === 'WhatsApp Enquiries' && (
          <div className="admin-panel">
            <b style={{ fontSize: '16px', display: 'block', marginBottom: '6px' }}>WhatsApp Bulk &amp; Custom Size Enquiries</b>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
              Tracked customer enquiries initiated from Photo Frames, Mugs Bulk Orders, and Custom Print pages.
            </p>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Product</th>
                    <th>Customer</th>
                    <th>Qty / Size</th>
                    <th>Message</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {waEnquiries.map(enq => (
                    <tr key={enq.id}>
                      <td><small>{new Date(enq.timestamp).toLocaleString('en-IN')}</small></td>
                      <td><span className="status-pill status-confirmed">{enq.enquiryType}</span></td>
                      <td><b>{enq.productName || '-'}</b> <small style={{ color: '#64748b' }}>({enq.productId || 'General'})</small></td>
                      <td><small>{enq.customerEmail || 'Guest'}</small></td>
                      <td><small>{enq.qty ? `${enq.qty} units` : ''} {enq.customDimensions || ''}</small></td>
                      <td><small>{enq.message}</small></td>
                      <td>
                        <a
                          href={`https://wa.me/${settings.whatsappNumber || '919686999333'}?text=${encodeURIComponent(`Follow-up on ${enq.enquiryType}: ${enq.productName}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-outline"
                          style={{ borderColor: '#16a34a', color: '#15803d', textDecoration: 'none' }}
                        >
                          <MessageCircle size={13} /> Open WhatsApp
                        </a>
                      </td>
                    </tr>
                  ))}
                  {waEnquiries.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No WhatsApp enquiries logged yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: AUDIT LOG ================= */}
        {tab === 'Audit Log' && (
          <div className="admin-panel">
            <b style={{ fontSize: '16px', display: 'block', marginBottom: '6px' }}>System Security &amp; Activity Log</b>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>Audit trail of orders, approvals, product/price updates, and authentication events.</p>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Role</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td><small>{new Date(log.timestamp).toLocaleString('en-IN')}</small></td>
                      <td><b style={{ color: '#4f46e5' }}>{log.action}</b></td>
                      <td>{log.actor}</td>
                      <td><span className="status-pill status-confirmed">{log.actorRole}</span></td>
                      <td><small><code>{JSON.stringify(log.details)}</code></small></td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No audit records yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB: SETTINGS & BACKUP ================= */}
        {tab === 'Settings' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
            <div className="admin-panel">
              <b style={{ fontSize: '16px', display: 'block', marginBottom: '16px' }}>Business, Social &amp; Store Configuration</b>
              <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label>Store Business Name</label>
                  <input className="form-control" name="storeName" defaultValue={settings.storeName} required />
                </div>
                <div className="form-group">
                  <label>Tagline / Headline</label>
                  <input className="form-control" name="tagline" defaultValue={settings.tagline} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Official Phone</label>
                    <input className="form-control" name="phone" defaultValue={settings.phone} required />
                  </div>
                  <div className="form-group">
                    <label>WhatsApp Number (with Country Code)</label>
                    <input className="form-control" name="whatsappNumber" defaultValue={settings.whatsappNumber || '919686999333'} placeholder="e.g. 919686999333" required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Instagram Handle</label>
                    <input className="form-control" name="instagramHandle" defaultValue={settings.instagramHandle || '@omprints24'} />
                  </div>
                  <div className="form-group">
                    <label>Instagram Profile URL</label>
                    <input className="form-control" name="instagramUrl" defaultValue={settings.instagramUrl || 'https://www.instagram.com/omprints24?cnvx=MXB3cmdiN202OWtldA=='} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Official Email</label>
                    <input className="form-control" name="email" defaultValue={settings.email} required type="email" />
                  </div>
                  <div className="form-group">
                    <label>GSTIN Tax Registration</label>
                    <input className="form-control" name="gstin" defaultValue={settings.gstin} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Store UPI ID</label>
                  <input className="form-control" name="upiId" defaultValue={settings.upiId} />
                </div>
                <div className="form-group">
                  <label>Workshop / Store Physical Address</label>
                  <textarea className="form-control" name="address" defaultValue={settings.address} rows="3" />
                </div>
                <div className="form-group">
                  <label>Announcement Bar Notification</label>
                  <input className="form-control" name="announcement" defaultValue={settings.announcement} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                  Save Store Settings
                </button>
              </form>
            </div>

            <div className="admin-panel">
              <b style={{ fontSize: '16px', display: 'block', marginBottom: '8px' }}>Database Backup &amp; Disaster Recovery</b>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
                Export your full store dataset (catalogue, sizes/prices, customers, orders, samples, notifications, and audit log) as a JSON backup.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <button className="btn btn-outline btn-full" onClick={handleDownloadBackup}>
                  <Download size={16} /> Download Full Database Backup (.JSON)
                </button>
                <div style={{ padding: '16px', border: '1.5px dashed #cbd5e1', borderRadius: '10px', textAlign: 'center' }}>
                  <Upload size={24} color="#6366f1" style={{ margin: '0 auto 8px' }} />
                  <b style={{ fontSize: '14px', display: 'block', marginBottom: '4px' }}>Restore Database from Backup</b>
                  <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>Upload a valid OM PRINTS .json backup file.</p>
                  <label className="btn btn-sm btn-primary" style={{ cursor: 'pointer' }}>
                    Select File to Restore
                    <input type="file" accept=".json" onChange={handleRestoreBackup} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= NEW SUPER ADMIN OPERATIONAL TABS ================= */}
        {tab === 'Production & QC' && (
          <ProductionQCView orders={orders} actor={actor} onRefresh={refreshAll} showToast={showToast} showError={showError} />
        )}
        {tab === 'Inventory' && (
          <InventorySuppliersView actor={actor} showToast={showToast} showError={showError} />
        )}
        {tab === 'Machines' && (
          <MachinesView actor={actor} showToast={showToast} />
        )}
        {tab === 'Finance & Coupons' && (
          <FinanceOpsView orders={orders} actor={actor} showToast={showToast} showError={showError} />
        )}
      </main>

      {/* ================= MODAL: ORDER DETAILS & APPROVAL ================= */}
      {orderModal && (
        <div className="modal-overlay" onClick={() => setOrderModal(null)}>
          <div className="modal-content wide" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setOrderModal(null)}><X size={18} /></button>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px', paddingRight: '36px' }}>
              <div>
                <span style={{ fontSize: '12px', color: '#6366f1', fontWeight: '800' }}>ORDER SPECIFICATIONS</span>
                <h2 style={{ fontSize: '22px', fontWeight: '800' }}>{orderModal.id}</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className={`status-pill status-${orderModal.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {orderModal.status}
                </span>
                {orderModal.status === 'Pending' && (
                  <button
                    className="btn btn-sm"
                    style={{ background: '#10b981', color: '#ffffff' }}
                    onClick={() => handleApproveOrder(orderModal.id)}
                  >
                    <Check size={15} /> Approve Order &amp; Notify Customer
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', padding: '16px', background: '#f8fafc', borderRadius: '10px', marginBottom: '20px' }}>
              <div>
                <b style={{ fontSize: '14px' }}>Customer Information</b>
                <p style={{ fontSize: '13.5px', marginTop: '4px' }}>Name: <b>{orderModal.customer}</b></p>
                <p style={{ fontSize: '13.5px' }}>Email: {orderModal.email}</p>
                <p style={{ fontSize: '13.5px' }}>Phone: <b>{orderModal.phone}</b></p>
              </div>
              <div>
                <b style={{ fontSize: '14px' }}>Delivery Address</b>
                <p style={{ fontSize: '13.5px', marginTop: '4px' }}>{orderModal.address}</p>
                <p style={{ fontSize: '13.5px' }}>City: {orderModal.city} | PIN: {orderModal.pin || '560100'}</p>
                <p style={{ fontSize: '13.5px' }}>Payment Preference: <b>{orderModal.method}</b></p>
              </div>
            </div>

            <b style={{ fontSize: '15px', display: 'block', marginBottom: '12px' }}>Ordered Items &amp; Samples ({orderModal.items?.length})</b>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              {orderModal.items?.map((item, idx) => (
                <div key={item.uid || idx} style={{ border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '14px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <img src={item.image} alt={item.name} style={{ width: '68px', height: '68px', objectFit: 'contain', background: '#f1f5f9', borderRadius: '8px' }} />
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <b style={{ fontSize: '15px' }}>{item.name} × {item.qty}</b>
                    <div style={{ fontSize: '13px', color: '#3730a3', fontWeight: '700', marginTop: '3px' }}>
                      Code: {item.id} · Size: {formatDimensionsDisplay(item.selectedSize || item.size, item.selectedSizeCm || item.sizeCm)}
                    </div>
                    {item.isCustomSizeRequest && (
                      <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '12px', background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                        Custom Size Request: {item.customDimensions}
                      </span>
                    )}
                    {item.selectedConfig && (
                      <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                        {[
                          item.orientation,
                          item.selectedConfig.thickness && `Thickness: ${item.selectedConfig.thickness}`,
                          item.selectedConfig.material && `Material: ${item.selectedConfig.material}`,
                          item.selectedConfig.printingSides,
                          item.selectedConfig.lamination && item.selectedConfig.lamination !== 'None' && item.selectedConfig.lamination,
                          item.selectedConfig.premiumFinishing && item.selectedConfig.premiumFinishing !== 'None' && `Premium: ${item.selectedConfig.premiumFinishing}`,
                          item.selectedConfig.corners,
                          item.selectedConfig.folds
                        ].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {item.personalName && <p style={{ fontSize: '13px', color: '#4338ca', marginTop: '6px' }}>Inscription: <b>"{item.personalName}"</b></p>}
                    {item.message && <p style={{ fontSize: '13px', color: '#475569' }}>Notes: {item.message}</p>}
                    {item.photos?.length > 0 && <SavedPhotos item={item} requester={actor} />}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ marginTop: '8px' }}
                      onClick={() => setInvoiceModal({ order: orderModal, item })}
                    >
                      <FileText size={13} /> Product-Wise Invoice
                    </button>
                  </div>
                  <b style={{ fontSize: '16px' }}>{money(item.price * item.qty)}</b>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <span style={{ fontSize: '14px', color: '#64748b' }}>Total Order Value:</span>
                <b style={{ fontSize: '22px', marginLeft: '8px', color: '#0f172a' }}>{money(orderModal.total)}</b>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => setInvoiceModal({ order: orderModal, item: null })}
                >
                  <FileText size={14} /> Full Order Invoice
                </button>
                <select
                  className="premium-select"
                  value={orderModal.status}
                  onChange={e => {
                    handleStatusChange(orderModal.id, e.target.value);
                    setOrderModal({ ...orderModal, status: e.target.value });
                  }}
                >
                  {ORDER_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
                <button className="btn btn-outline" onClick={() => setOrderModal(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DYNAMIC SIZE & PRICE MANAGEMENT ================= */}
      {sizeModalProduct && (
        <div className="modal-overlay" onClick={() => setSizeModalProduct(null)}>
          <div className="modal-content wide" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSizeModalProduct(null)}><X size={18} /></button>
            <span className="section-tag">DYNAMIC SIZE &amp; PRICING MANAGER</span>
            <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '4px' }}>
              {sizeModalProduct.name} ({sizeModalProduct.id})
            </h2>
            <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '18px' }}>
              Configure which sizes are available for this product, enable/disable individual sizes, and set authoritative pricing.
            </p>

            {/* Add New Size Form */}
            <form onSubmit={handleAddSizeOption} style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
              <b style={{ fontSize: '14px', display: 'block', marginBottom: '12px' }}>+ Add Size Variant</b>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr auto', gap: '10px', alignItems: 'end' }}>
                <div className="form-group">
                  <label>Select Standard Size</label>
                  <select
                    className="premium-select"
                    value={newSizeLabel}
                    onChange={e => {
                      const val = e.target.value;
                      setNewSizeLabel(val);
                      const std = STANDARD_SIZES.find(s => s.label === val);
                      if (std) setNewSizeCm(std.sizeCm);
                    }}
                  >
                    {STANDARD_SIZES.map(s => (
                      <option key={s.label} value={s.label}>{s.label} ({s.sizeCm})</option>
                    ))}
                    <option value="__custom__">Other Custom Size...</option>
                  </select>
                </div>

                {newSizeLabel === '__custom__' ? (
                  <div className="form-group">
                    <label>Custom Label</label>
                    <input
                      className="form-control"
                      placeholder="e.g. 24 × 36 in"
                      value={newSizeCustomLabel}
                      onChange={e => setNewSizeCustomLabel(e.target.value)}
                      required
                    />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Centimetres (cm)</label>
                    <input
                      className="form-control"
                      value={newSizeCm}
                      onChange={e => setNewSizeCm(e.target.value)}
                      placeholder="e.g. 50.8 × 61.0 cm"
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Price (₹)</label>
                  <input
                    className="form-control"
                    type="number"
                    min="1"
                    step="1"
                    value={newSizePrice}
                    onChange={e => setNewSizePrice(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ height: '48px' }}>
                  <Plus size={16} /> Add
                </button>
              </div>
            </form>

            {/* Existing Configured Sizes Table */}
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Size Label</th>
                    <th>Dimensions (cm)</th>
                    <th>Price (₹)</th>
                    <th>Status</th>
                    <th>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {(sizeModalProduct.sizeOptions || []).map((opt, idx) => (
                    <tr key={opt.label}>
                      <td><b>{opt.label}</b></td>
                      <td>
                        <input
                          className="form-control"
                          style={{ padding: '6px 10px', width: '190px' }}
                          value={opt.sizeCm || ''}
                          onChange={e => handleUpdateSizeOption(idx, { sizeCm: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          className="form-control"
                          style={{ padding: '6px 10px', width: '110px' }}
                          value={opt.price}
                          onChange={e => {
                            const val = Number(e.target.value);
                            if (val > 0) handleUpdateSizeOption(idx, { price: val });
                          }}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`status-pill ${opt.enabled !== false ? 'status-delivered' : 'status-cancelled'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleUpdateSizeOption(idx, { enabled: opt.enabled === false })}
                        >
                          {opt.enabled !== false ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          style={{ color: '#ef4444' }}
                          onClick={() => handleRemoveSizeOption(idx)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(!sizeModalProduct.sizeOptions || sizeModalProduct.sizeOptions.length === 0) && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                        No size variants configured yet. Uses base product price ({money(sizeModalProduct.price)}).
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
              <button className="btn btn-primary" onClick={() => setSizeModalProduct(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT PRODUCT ================= */}
      {productModal && (
        <div className="modal-overlay" onClick={() => setProductModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setProductModal(null)}><X size={18} /></button>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '16px' }}>
              {productModal.isEdit ? `Edit Product: ${productModal.item?.id}` : 'Create New Product'}
            </h2>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Product Code / ID</label>
                  <input
                    className="form-control"
                    name="id"
                    defaultValue={productModal.item?.id || ''}
                    readOnly={productModal.isEdit}
                    placeholder="e.g. BIZ-02, WL 50"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select className="premium-select" name="cat" defaultValue={productModal.item?.cat || 'Wall Frames'}>
                    {CATEGORIES.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Product Name</label>
                <input
                  className="form-control"
                  name="name"
                  defaultValue={productModal.item?.name || ''}
                  placeholder="e.g. Premium Gold Foil Business Cards"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Base Price (₹)</label>
                  <input
                    className="form-control"
                    type="number"
                    step="1"
                    min="1"
                    name="price"
                    defaultValue={productModal.item?.price || 499}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Default Size</label>
                  <input
                    className="form-control"
                    name="size"
                    defaultValue={productModal.item?.size || '12 × 18 in'}
                  />
                </div>
                <div className="form-group">
                  <label>Size (cm)</label>
                  <input
                    className="form-control"
                    name="sizeCm"
                    defaultValue={productModal.item?.sizeCm || ''}
                    placeholder="30.5 × 45.7 cm"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Badge Tag (optional)</label>
                  <input
                    className="form-control"
                    name="tag"
                    defaultValue={productModal.item?.tag || ''}
                    placeholder="Bestseller, Popular, Premium"
                  />
                </div>
                <div className="form-group">
                  <label>Image Asset Path</label>
                  <input
                    className="form-control"
                    name="image"
                    value={productImageDraft || productModal.item?.image || '/products/wl-01.webp'}
                    onChange={e => setProductImageDraft(e.target.value)}
                  />
                </div>
              </div>

              {/* Super Admin Product Image Upload, Replacement & Gallery Manager */}
              <div style={{ padding: '12px', background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <b style={{ fontSize: '13.5px', color: '#0f172a' }}>Product Image &amp; Gallery Manager</b>
                  <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer' }}>
                    <Upload size={13} /> Upload / Replace Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      style={{ display: 'none' }}
                      onChange={e => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (!file.type.startsWith('image/')) return showError('Please select a valid image file (JPG, PNG, WEBP, SVG).');
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = String(reader.result || '');
                          if (!productImageDraft) setProductImageDraft(dataUrl);
                          setProductGalleryDraft(prev => [...prev, dataUrl]);
                          showToast('Image uploaded to product gallery.');
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {(productGalleryDraft.length > 0 ? productGalleryDraft : (productModal.item?.gallery || [productModal.item?.image]).filter(Boolean)).map((imgUrl, idx) => (
                    <div key={idx} style={{ position: 'relative', width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', border: (productImageDraft || productModal.item?.image) === imgUrl ? '2px solid #4f46e5' : '1px solid #cbd5e1', background: '#ffffff' }}>
                      <img src={imgUrl} alt={`Gallery ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'contain', cursor: 'pointer' }} onClick={() => setProductImageDraft(imgUrl)} title="Click to set as primary image" />
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Remove this image from the product gallery?')) {
                            setProductGalleryDraft(prev => prev.filter((_, i) => i !== idx));
                          }
                        }}
                        style={{ position: 'absolute', top: '2px', right: '2px', background: '#dc2626', color: '#fff', width: '16px', height: '16px', borderRadius: '50%', fontSize: '11px', lineHeight: '16px' }}
                        title="Remove image"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', padding: '6px 0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: '600' }}>
                  <input type="checkbox" name="customizable" defaultChecked={productModal.item?.customizable !== false} style={{ width: '16px', height: '16px' }} />
                  Supports Photo Upload &amp; Sample Preview
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: '600' }}>
                  <input type="checkbox" name="supportsCustomSize" defaultChecked={Boolean(productModal.item?.supportsCustomSize)} style={{ width: '16px', height: '16px' }} />
                  Allow Custom Size Requests
                </label>
              </div>

              <div className="form-group">
                <label>Product Description</label>
                <textarea className="form-control" name="desc" defaultValue={productModal.item?.desc || ''} rows="2" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Materials / GSM Options (comma-separated, optional)</label>
                  <input
                    className="form-control"
                    name="configMaterials"
                    defaultValue={productModal.item?.configOptions?.materials?.map(m => m.label).join(', ') || ''}
                    placeholder="e.g. 90 GSM, 130 GSM, Glass Matte"
                  />
                </div>
                <div className="form-group">
                  <label>Lamination / Finishings (comma-separated, optional)</label>
                  <input
                    className="form-control"
                    name="configLaminations"
                    defaultValue={productModal.item?.configOptions?.laminations?.map(l => l.label).join(', ') || ''}
                    placeholder="e.g. Matte Lamination, Glossy Lamination"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Specifications (One per line)</label>
                <textarea className="form-control" name="specifications" defaultValue={productModal.item?.specifications?.join('\n') || ''} rows="3" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setProductModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT CUSTOMER ================= */}
      {customerModal && (
        <div className="modal-overlay" onClick={() => setCustomerModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setCustomerModal(null)}><X size={18} /></button>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '16px' }}>Manage Customer Account</h2>
            <form onSubmit={handleSaveCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label>Customer Name</label>
                <input className="form-control" name="name" defaultValue={customerModal.name} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input className="form-control" name="email" defaultValue={customerModal.email} readOnly />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input className="form-control" name="phone" defaultValue={customerModal.phone || ''} />
                </div>
                <div className="form-group">
                  <label>Account Status</label>
                  <select className="premium-select" name="status" defaultValue={customerModal.status || 'Active'}>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Address</label>
                <input className="form-control" name="address" defaultValue={customerModal.address || ''} />
              </div>
              <div className="form-group">
                <label>City</label>
                <input className="form-control" name="city" defaultValue={customerModal.city || ''} />
              </div>
              <div className="form-group">
                <label>Reset Password (leave blank to keep current)</label>
                <input className="form-control" name="password" type="password" placeholder="New secure password" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setCustomerModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD MANUAL PAYMENT ================= */}
      {paymentModal && (
        <div className="modal-overlay" onClick={() => setPaymentModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setPaymentModal(null)}><X size={18} /></button>
            <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '16px' }}>Add Payment Entry</h2>
            <form
              onSubmit={e => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const orderId = fd.get('orderId');
                const amount = Number(fd.get('amount'));
                const method = fd.get('method');
                const reference = fd.get('reference').trim();

                const newPay = {
                  id: 'PAY-' + Date.now().toString().slice(-6),
                  orderId,
                  amount,
                  method,
                  reference,
                  date: new Date().toISOString(),
                  status: 'Verified'
                };
                const next = [newPay, ...payments];
                savePayments(next, actor);
                setPayments(next);
                setPaymentModal(null);
                showToast(`Payment of ${money(amount)} recorded for ${orderId}.`);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div className="form-group">
                <label>Select Linked Order</label>
                <select className="premium-select" name="orderId" required>
                  {orders.map(o => (
                    <option key={o.id} value={o.id}>{o.id} - {o.customer} ({money(o.total)})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Received Amount (₹)</label>
                <input className="form-control" type="number" step="0.01" name="amount" defaultValue={orders[0]?.total || 500} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Payment Method</label>
                  <select className="premium-select" name="method">
                    <option>UPI / QR Scan</option>
                    <option>NEFT / IMPS Bank Transfer</option>
                    <option>Cash Receipt</option>
                    <option>Cheque Deposit</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Transaction / UTR Reference</label>
                  <input className="form-control" name="reference" placeholder="e.g. 432109876543" />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setPaymentModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: FULL ORDER OR PRODUCT-WISE INVOICE ================= */}
      {invoiceModal && (
        <div className="modal-overlay" onClick={() => setInvoiceModal(null)}>
          <div className="modal-content wide" style={{ maxWidth: '780px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setInvoiceModal(null)}><X size={18} /></button>
            {(() => {
              const ord = invoiceModal.order;
              const singleItem = invoiceModal.item;
              const lineItems = singleItem ? [singleItem] : (ord.items || []);
              const gstRate = Number(ord.pricingSnapshot?.gstRate ?? settings.gstRate ?? 18);
              const invTotal = singleItem ? Number(singleItem.price) * Number(singleItem.qty) : Number(ord.total || 0);
              const taxable = Number((invTotal / (1 + gstRate / 100)).toFixed(2));
              const gstAmt = Number((invTotal - taxable).toFixed(2));

              return (
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: '14px', paddingRight: '36px' }}>
                    <div>
                      <b style={{ fontSize: '20px', color: '#0f172a' }}>{settings.storeName || 'OM PRINTS'}</b>
                      <div style={{ fontSize: '12.5px', color: '#475569', maxWidth: '340px' }}>{settings.address}</div>
                      {settings.gstin && <div style={{ fontSize: '12.5px', fontWeight: '700' }}>GSTIN: {settings.gstin}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="section-tag">{singleItem ? 'PRODUCT-WISE INVOICE' : 'TAX INVOICE'}</span>
                      <div style={{ fontSize: '15px', fontWeight: '800', marginTop: '4px' }}>
                        {ord.invoiceNumber || `INV-${ord.id}`}{singleItem ? `-${singleItem.id}` : ''}
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#64748b' }}>Date: {new Date(ord.date).toLocaleDateString('en-IN')}</div>
                      <div style={{ fontSize: '12.5px', color: '#64748b' }}>Order ID: {ord.id}</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', background: '#f8fafc', padding: '12px', borderRadius: '10px', fontSize: '13px' }}>
                    <div>
                      <b>Billed To:</b>
                      <div>{ord.customer}</div>
                      <div>{ord.email} · {ord.phone}</div>
                      {ord.gstin && <div><b>Customer GSTIN:</b> {ord.gstin}</div>}
                    </div>
                    <div>
                      <b>Shipping Address:</b>
                      <div>{ord.address}</div>
                      <div>{ord.city} — {ord.pin || '560100'}</div>
                      <div>Payment: <b>{ord.paymentStatus || ord.method}</b></div>
                    </div>
                  </div>

                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product &amp; Specifications</th>
                        <th>Qty</th>
                        <th>Unit Price</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((it, i) => (
                        <tr key={it.uid || i}>
                          <td>
                            <b>{it.name}</b> ({it.id})
                            <div style={{ fontSize: '12px', color: '#3730a3' }}>
                              Size: {formatDimensionsDisplay(it.selectedSize || it.size, it.selectedSizeCm || it.sizeCm)}
                            </div>
                            {it.selectedConfig && (
                              <div style={{ fontSize: '11.5px', color: '#475569' }}>
                                {[
                                  it.orientation,
                                  it.selectedConfig.thickness && `Thickness: ${it.selectedConfig.thickness}`,
                                  it.selectedConfig.material && `Material: ${it.selectedConfig.material}`,
                                  it.selectedConfig.printingSides,
                                  it.selectedConfig.lamination && it.selectedConfig.lamination !== 'None' && it.selectedConfig.lamination,
                                  it.selectedConfig.premiumFinishing && it.selectedConfig.premiumFinishing !== 'None' && `Premium: ${it.selectedConfig.premiumFinishing}`
                                ].filter(Boolean).join(' · ')}
                              </div>
                            )}
                            {it.personalName && <div style={{ fontSize: '11.5px', color: '#4338ca' }}>Inscription: "{it.personalName}"</div>}
                          </td>
                          <td>{it.qty}</td>
                          <td>{money(it.price)}</td>
                          <td><b>{money(it.price * it.qty)}</b></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1.5px solid #e2e8f0', paddingTop: '14px', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ fontSize: '12.5px', color: '#475569' }}>
                      <div>Taxable Value: <b>{money(taxable)}</b></div>
                      <div>GST ({gstRate}%): <b>{money(gstAmt)}</b></div>
                      {!singleItem && ord.pricingSnapshot?.couponDiscount > 0 && (
                        <div>Coupon Discount ({ord.pricingSnapshot.couponCode}): <b>-{money(ord.pricingSnapshot.couponDiscount)}</b></div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '13px', color: '#64748b' }}>Final Payable Amount</div>
                      <b style={{ fontSize: '24px', color: '#0f172a' }}>{money(invTotal)}</b>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setInvoiceModal(null)}>Close</button>
                    <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                      <Download size={15} /> Print / Download PDF
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
