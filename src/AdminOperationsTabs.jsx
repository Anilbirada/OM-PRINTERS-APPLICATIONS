import React, { useState } from 'react';
import {
  CheckCircle2, AlertTriangle, Printer, Cpu, Package, Plus, Trash2,
  ClipboardCheck, FileText, Tag, TrendingUp, Send, ArrowRight
} from 'lucide-react';
import {
  PRODUCTION_STAGES, QC_CHECKLIST_ITEMS, EXPENSE_CATEGORIES,
  submitDesignProof, updateOrderProductionStage, recordQualityCheck,
  getInventory, saveInventoryItem, recordStockTransaction, getStockTransactions,
  getSuppliers, saveSupplier,
  getMachines, saveMachine, recordMachineMaintenance,
  getQuotations, prepareQuotation, convertQuotationToOrder,
  getExpenses, addExpense, deleteExpense, computeOrderProfitability, computeBusinessProfitability,
  getCoupons, saveCoupon, deleteCoupon,
  getCategories, addCategory, deleteCategory
} from './db.js';

const money = v => '₹' + Number(v || 0).toLocaleString('en-IN');

export function ProductionQCView({ orders, actor, onRefresh, showToast, showError }) {
  const [selectedOrderId, setSelectedOrderId] = useState(() => orders[0]?.id || '');
  const activeOrder = orders.find(o => o.id === selectedOrderId) || orders[0] || null;
  const machines = getMachines();

  const [stage, setStage] = useState(activeOrder?.productionStage || 'New Order');
  const [machineId, setMachineId] = useState(activeOrder?.assignedMachineId || '');
  const [trackingNumber, setTrackingNumber] = useState(activeOrder?.trackingNumber || '');
  const [expectedDate, setExpectedDate] = useState(activeOrder?.expectedDeliveryDate || '');
  const [note, setNote] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const [proofNote, setProofNote] = useState('');
  const [qcChecks, setQcChecks] = useState(() => {
    const map = {};
    QC_CHECKLIST_ITEMS.forEach(item => { map[item] = true; });
    return map;
  });
  const [qcRemarks, setQcRemarks] = useState('');

  const handleSelectOrder = id => {
    setSelectedOrderId(id);
    const o = orders.find(x => x.id === id);
    if (o) {
      setStage(o.productionStage || 'New Order');
      setMachineId(o.assignedMachineId || '');
      setTrackingNumber(o.trackingNumber || '');
      setExpectedDate(o.expectedDeliveryDate || '');
    }
  };

  const handleUpdateStage = e => {
    e.preventDefault();
    if (!activeOrder) return;
    try {
      updateOrderProductionStage(
        activeOrder.id,
        stage,
        { note, isInternal, machineId, trackingNumber, expectedDeliveryDate: expectedDate },
        actor
      );
      setNote('');
      showToast(`Order ${activeOrder.id} updated (${stage})`);
      onRefresh();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSendProof = () => {
    if (!activeOrder) return;
    try {
      submitDesignProof(activeOrder.id, { versionNote: proofNote || 'Digital proof ready for review' }, actor);
      setProofNote('');
      showToast(`Digital proof sent to ${activeOrder.customer}`);
      onRefresh();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleQCSubmit = passed => {
    if (!activeOrder) return;
    try {
      recordQualityCheck(
        activeOrder.id,
        { checklist: qcChecks, passed, reworkRequired: !passed, remarks: qcRemarks },
        actor
      );
      setQcRemarks('');
      showToast(passed ? `QC Passed for ${activeOrder.id}` : `Rework flagged for ${activeOrder.id}`);
      onRefresh();
    } catch (err) {
      showError(err.message);
    }
  };

  if (!activeOrder) {
    return (
      <div className="admin-panel" style={{ textAlign: 'center', padding: '48px' }}>
        <p style={{ color: '#64748b', margin: 0 }}>No orders available for production management yet.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="admin-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
        <div>
          <b style={{ fontSize: '15px', color: '#0f172a' }}>Select Production Order</b>
          <div style={{ fontSize: '12.5px', color: '#475569' }}>
            Current Stage: <b style={{ color: '#4f46e5' }}>{activeOrder.productionStage || activeOrder.status}</b> · Proof Status: <b>{activeOrder.designApprovalStatus || 'Not Required'}</b>
          </div>
        </div>
        <select className="premium-select" style={{ width: 'auto', minWidth: '300px' }} value={activeOrder.id} onChange={e => handleSelectOrder(e.target.value)}>
          {orders.map(o => (
            <option key={o.id} value={o.id}>
              {o.id} — {o.customer} ({o.productionStage || o.status})
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* 19-Stage Pipeline & Machine Assignment */}
        <form className="admin-panel" onSubmit={handleUpdateStage} style={{ display: 'grid', gap: '12px' }}>
          <h3 style={{ fontSize: '17px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Printer size={18} color="#4f46e5" /> Production Stage &amp; Dispatch
          </h3>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Production Stage (19-Stage Workflow)</label>
            <select className="premium-select" value={stage} onChange={e => setStage(e.target.value)}>
              {PRODUCTION_STAGES.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Assign Machine</label>
            <select className="premium-select" value={machineId} onChange={e => setMachineId(e.target.value)}>
              <option value="">-- Unassigned --</option>
              {machines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.status})</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Tracking Number</label>
              <input className="form-control" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} placeholder="e.g. BLUEDART-88321" />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Expected Delivery Date</label>
              <input className="form-control" type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)} />
            </div>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Stage Remark / Note</label>
            <input className="form-control" value={note} onChange={e => setNote(e.target.value)} placeholder="Add customer update or private workshop note..." />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '700', color: '#475569' }}>
            <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} />
            Private Internal Remark Only (hidden from Customer Tracking)
          </label>
          <button type="submit" className="btn btn-primary">Save Production Update</button>
        </form>

        {/* Digital Proof & Quality Check */}
        <div style={{ display: 'grid', gap: '20px' }}>
          <div className="admin-panel" style={{ display: 'grid', gap: '10px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '800', margin: 0 }}>Digital Proof &amp; Customer Approval</h3>
            <p style={{ fontSize: '13px', color: '#475569', margin: 0 }}>
              Proofs sent: <b>{activeOrder.designProofs?.length || 0}</b> · Current Decision: <b>{activeOrder.designApprovalStatus || 'Not Required'}</b>
            </p>
            <input className="form-control" value={proofNote} onChange={e => setProofNote(e.target.value)} placeholder="Proof version note (e.g. Bleed & crop adjusted)" />
            <button type="button" className="btn btn-outline" onClick={handleSendProof}>
              <Send size={15} /> Send Digital Proof to Customer
            </button>
          </div>

          <div className="admin-panel" style={{ display: 'grid', gap: '10px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ClipboardCheck size={18} color="#10b981" /> Pre-Dispatch Quality Control
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '12.5px' }}>
              {QC_CHECKLIST_ITEMS.map(item => (
                <label key={item} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(qcChecks[item])}
                    onChange={e => setQcChecks(prev => ({ ...prev, [item]: e.target.checked }))}
                  />
                  {item}
                </label>
              ))}
            </div>
            <input className="form-control" value={qcRemarks} onChange={e => setQcRemarks(e.target.value)} placeholder="QC inspection notes..." />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn btn-sm btn-primary" style={{ background: '#16a34a' }} onClick={() => handleQCSubmit(true)}>
                <CheckCircle2 size={14} /> Approve QC
              </button>
              <button type="button" className="btn btn-sm btn-outline" style={{ color: '#dc2626', borderColor: '#fca5a5' }} onClick={() => handleQCSubmit(false)}>
                <AlertTriangle size={14} /> Reject / Request Rework
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InventorySuppliersView({ actor, showToast, showError }) {
  const [inventory, setInventory] = useState(getInventory);
  const [transactions, setTransactions] = useState(getStockTransactions);
  const [suppliers, setSuppliers] = useState(getSuppliers);
  const [txItem, setTxItem] = useState(inventory[0]?.id || '');
  const [txType, setTxType] = useState('IN');
  const [txQty, setTxQty] = useState('10');
  const [txNote, setTxNote] = useState('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] = useState('Paper');
  const [newItemStock, setNewItemStock] = useState('50');
  const [newItemMin, setNewItemMin] = useState('15');
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');

  const reload = () => {
    setInventory(getInventory());
    setTransactions(getStockTransactions());
    setSuppliers(getSuppliers());
  };

  const handleTx = e => {
    e.preventDefault();
    try {
      recordStockTransaction({ itemId: txItem, type: txType, qty: Number(txQty), note: txNote }, actor);
      setTxNote('');
      reload();
      showToast(`Stock ${txType} recorded`);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleAddItem = e => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    saveInventoryItem({ name: newItemName.trim(), category: newItemCat, unit: 'units', stock: Number(newItemStock), minLevel: Number(newItemMin), unitCost: 0 }, actor);
    setNewItemName('');
    reload();
    showToast('Inventory item saved');
  };

  const handleAddSupplier = e => {
    e.preventDefault();
    if (!supName.trim()) return;
    saveSupplier({ name: supName.trim(), contact: supContact.trim(), city: 'Bengaluru', materials: 'Print Supplies' }, actor);
    setSupName('');
    setSupContact('');
    reload();
    showToast('Supplier added');
  };

  const lowStock = inventory.filter(i => i.stock <= i.minLevel);

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      {lowStock.length > 0 && (
        <div style={{ padding: '12px 16px', background: '#fef3c7', border: '1.5px solid #fcd34d', borderRadius: '12px', color: '#92400e', fontSize: '13.5px', fontWeight: '700' }}>
          Low Stock Alert ({lowStock.length}): {lowStock.map(i => `${i.name} (${i.stock} ${i.unit})`).join(', ')}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '20px' }}>
        <div className="admin-panel">
          <h3 style={{ fontSize: '17px', fontWeight: '800', marginBottom: '12px' }}>Material Inventory ({inventory.length})</h3>
          <table className="admin-table">
            <thead>
              <tr><th>Material</th><th>Category</th><th>Stock</th><th>Alert</th></tr>
            </thead>
            <tbody>
              {inventory.map(item => (
                <tr key={item.id}>
                  <td><b>{item.name}</b></td>
                  <td>{item.category}</td>
                  <td><b>{item.stock}</b> {item.unit}</td>
                  <td>
                    <span className="status-badge" style={{ background: item.stock <= item.minLevel ? '#fee2e2' : '#dcfce7', color: item.stock <= item.minLevel ? '#b91c1c' : '#15803d' }}>
                      {item.stock <= item.minLevel ? 'Low Stock' : 'Healthy'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          <form className="admin-panel" onSubmit={handleTx} style={{ display: 'grid', gap: '10px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0 }}>Record Stock Movement</h3>
            <select className="premium-select" value={txItem} onChange={e => setTxItem(e.target.value)}>
              {inventory.map(i => <option key={i.id} value={i.id}>{i.name} ({i.stock} {i.unit})</option>)}
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select className="premium-select" value={txType} onChange={e => setTxType(e.target.value)}>
                <option value="IN">Stock IN (Purchase)</option>
                <option value="OUT">Stock OUT (Consume)</option>
              </select>
              <input className="form-control" type="number" min="1" value={txQty} onChange={e => setTxQty(e.target.value)} />
            </div>
            <input className="form-control" value={txNote} onChange={e => setTxNote(e.target.value)} placeholder="Order # or supplier invoice..." />
            <button type="submit" className="btn btn-primary btn-sm">Apply Stock Transaction</button>
          </form>

          <form className="admin-panel" onSubmit={handleAddItem} style={{ display: 'grid', gap: '8px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0 }}>Add Inventory Item</h3>
            <input className="form-control" placeholder="Material name" value={newItemName} onChange={e => setNewItemName(e.target.value)} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              <select className="premium-select" value={newItemCat} onChange={e => setNewItemCat(e.target.value)}>
                {['Paper', 'Ink', 'Vinyl', 'Sticker Materials', 'Lamination Materials', 'Packaging Materials', 'Other Printing Supplies'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input className="form-control" type="number" value={newItemStock} onChange={e => setNewItemStock(e.target.value)} placeholder="Qty" />
              <input className="form-control" type="number" value={newItemMin} onChange={e => setNewItemMin(e.target.value)} placeholder="Min" />
            </div>
            <button type="submit" className="btn btn-outline btn-sm"><Plus size={14} /> Add Material</button>
          </form>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="admin-panel">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '10px' }}>Recent Stock Ledger ({transactions.length})</h3>
          {transactions.slice(0, 6).map(t => (
            <div key={t.id} style={{ fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
              <span><b>{t.type}</b> · {t.itemName} ({t.qty})</span>
              <span style={{ color: '#64748b' }}>Bal: {t.resultingStock}</span>
            </div>
          ))}
          {transactions.length === 0 && <p style={{ fontSize: '13px', color: '#64748b' }}>No stock movements logged yet.</p>}
        </div>

        <form className="admin-panel" onSubmit={handleAddSupplier} style={{ display: 'grid', gap: '8px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0 }}>Suppliers ({suppliers.length})</h3>
          {suppliers.map(s => (
            <div key={s.id} style={{ fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
              <b>{s.name}</b> — {s.contact} ({s.city})
            </div>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
            <input className="form-control" placeholder="New supplier name" value={supName} onChange={e => setSupName(e.target.value)} />
            <input className="form-control" placeholder="Phone" value={supContact} onChange={e => setSupContact(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-outline btn-sm"><Plus size={14} /> Add Supplier</button>
        </form>
      </div>
    </div>
  );
}

export function MachinesView({ actor, showToast }) {
  const [machines, setMachines] = useState(getMachines);
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Large-Format Printer');
  const [cap, setCap] = useState('100 units/day');

  const handleAdd = e => {
    e.preventDefault();
    if (!name.trim()) return;
    setMachines(saveMachine({ name: name.trim(), category: cat, status: 'Available', capacityPerDay: cap }, actor));
    setName('');
    showToast('Machine registered');
  };

  const handleMaintain = (id, nextStatus) => {
    setMachines(recordMachineMaintenance(id, { type: nextStatus === 'Maintenance' ? 'Scheduled Service' : 'Returned to Service', nextStatus }, actor));
    showToast(`Machine status updated to ${nextStatus}`);
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="admin-panel">
        <h3 style={{ fontSize: '17px', fontWeight: '800', marginBottom: '12px' }}>Production Machines ({machines.length})</h3>
        <table className="admin-table">
          <thead><tr><th>Machine</th><th>Category</th><th>Capacity</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {machines.map(m => (
              <tr key={m.id}>
                <td><b>{m.name}</b><br /><small style={{ color: '#64748b' }}>Last Service: {m.lastMaintenance || 'N/A'}</small></td>
                <td>{m.category}</td>
                <td>{m.capacityPerDay}</td>
                <td>
                  <span className="status-badge" style={{ background: m.status === 'Available' ? '#dcfce7' : '#fef3c7', color: m.status === 'Available' ? '#15803d' : '#b45309' }}>
                    {m.status}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => handleMaintain(m.id, m.status === 'Available' ? 'Maintenance' : 'Available')}
                  >
                    <Cpu size={14} /> {m.status === 'Available' ? 'Log Maintenance' : 'Mark Available'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="admin-panel" onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '10px', alignItems: 'end' }}>
        <div className="form-group" style={{ margin: 0 }}>
          <label>Machine Name</label>
          <input className="form-control" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Mimaki Vinyl Plotter" />
        </div>
        <div className="form-group" style={{ margin: 0 }}>
          <label>Category</label>
          <input className="form-control" value={cat} onChange={e => setCat(e.target.value)} />
        </div>
        <div className="form-group" style={{ margin: 0 }}>
          <label>Daily Capacity</label>
          <input className="form-control" value={cap} onChange={e => setCap(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Machine</button>
      </form>
    </div>
  );
}

export function QuotationsView({ actor, onRefresh, showToast, showError }) {
  const [quotes, setQuotes] = useState(() => getQuotations(actor));
  const [activeId, setActiveId] = useState(() => quotes[0]?.id || '');
  const [matCost, setMatCost] = useState('1200');
  const [prodCost, setProdCost] = useState('800');
  const [discount, setDiscount] = useState('0');
  const [delivery, setDelivery] = useState('0');
  const [remarks, setRemarks] = useState('');

  const reload = () => setQuotes(getQuotations(actor));
  const activeQuote = quotes.find(q => q.id === activeId) || quotes[0] || null;

  const handleSendQuote = e => {
    e.preventDefault();
    if (!activeQuote) return;
    try {
      prepareQuotation(activeQuote.id, {
        materialCost: Number(matCost),
        productionCost: Number(prodCost),
        discount: Number(discount),
        deliveryCharge: Number(delivery),
        gstRate: 18,
        adminRemarks: remarks
      }, actor);
      reload();
      showToast(`Quotation ${activeQuote.id} sent to customer`);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleConvert = id => {
    try {
      const order = convertQuotationToOrder(id, actor);
      reload();
      onRefresh();
      showToast(`Converted to Order ${order.id}`);
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="admin-panel">
        <h3 style={{ fontSize: '17px', fontWeight: '800', marginBottom: '12px' }}>Custom Quotations ({quotes.length})</h3>
        {quotes.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '13.5px' }}>No customer quotation requests submitted yet.</p>
        ) : (
          <table className="admin-table">
            <thead><tr><th>Quote ID</th><th>Customer</th><th>Product &amp; Qty</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q.id}>
                  <td><b>{q.id}</b></td>
                  <td>{q.customerName}<br /><small style={{ color: '#64748b' }}>{q.customerEmail}</small></td>
                  <td>{q.productName} × {q.quantity}<br /><small style={{ color: '#64748b' }}>{q.specifications}</small></td>
                  <td><b>{q.quotedTotal ? money(q.quotedTotal) : 'Pending'}</b></td>
                  <td><span className="status-badge status-confirmed">{q.status}</span></td>
                  <td style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => setActiveId(q.id)}>Price Quote</button>
                    {q.status === 'Accepted' && !q.convertedOrderId && (
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => handleConvert(q.id)}>
                        Convert to Order <ArrowRight size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {activeQuote && (
        <form className="admin-panel" onSubmit={handleSendQuote} style={{ display: 'grid', gap: '12px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0 }}>
            <FileText size={16} style={{ display: 'inline', marginRight: '6px' }} />
            Prepare Quotation for {activeQuote.id} ({activeQuote.productName})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
            <div className="form-group" style={{ margin: 0 }}><label>Material Cost (₹)</label><input className="form-control" type="number" value={matCost} onChange={e => setMatCost(e.target.value)} /></div>
            <div className="form-group" style={{ margin: 0 }}><label>Production Cost (₹)</label><input className="form-control" type="number" value={prodCost} onChange={e => setProdCost(e.target.value)} /></div>
            <div className="form-group" style={{ margin: 0 }}><label>Discount (₹)</label><input className="form-control" type="number" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
            <div className="form-group" style={{ margin: 0 }}><label>Delivery (₹)</label><input className="form-control" type="number" value={delivery} onChange={e => setDelivery(e.target.value)} /></div>
          </div>
          <input className="form-control" value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Specification & turnaround remarks for customer..." />
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" className="btn btn-primary btn-sm">Send Official Quote (18% GST)</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>Print / Save PDF</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function FinanceOpsView({ orders, actor, showToast, showError }) {
  const [expenses, setExpenses] = useState(getExpenses);
  const [coupons, setCoupons] = useState(getCoupons);
  const [categories, setCategories] = useState(getCategories);

  const [expCat, setExpCat] = useState(EXPENSE_CATEGORIES[0]);
  const [expAmt, setExpAmt] = useState('');
  const [expOrder, setExpOrder] = useState('');
  const [expNote, setExpNote] = useState('');

  const [cpCode, setCpCode] = useState('');
  const [cpType, setCpType] = useState('percent');
  const [cpVal, setCpVal] = useState('10');
  const [cpMin, setCpMin] = useState('499');
  const [newCat, setNewCat] = useState('');

  const summary = computeBusinessProfitability();

  const handleAddExp = e => {
    e.preventDefault();
    if (!expAmt) return;
    setExpenses(addExpense({ category: expCat, amount: Number(expAmt), orderId: expOrder, note: expNote }, actor));
    setExpAmt('');
    setExpOrder('');
    setExpNote('');
    showToast('Expense recorded');
  };

  const handleSaveCoupon = e => {
    e.preventDefault();
    try {
      setCoupons(saveCoupon({ code: cpCode, type: cpType, value: Number(cpVal), minOrder: Number(cpMin), maxDiscount: 1000 }, actor));
      setCpCode('');
      showToast('Coupon saved');
    } catch (err) {
      showError(err.message);
    }
  };

  const handleAddCategory = e => {
    e.preventDefault();
    try {
      setCategories(addCategory(newCat, actor));
      setNewCat('');
      showToast('Category added');
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="kpi-grid">
        <div className="kpi-card"><span>Business Revenue</span><b>{money(summary.totalRevenue)}</b></div>
        <div className="kpi-card"><span>Recorded Expenses</span><b style={{ color: '#dc2626' }}>{money(summary.totalExpenses)}</b></div>
        <div className="kpi-card"><span>Net Profit (Actual)</span><b style={{ color: summary.netProfit >= 0 ? '#16a34a' : '#dc2626' }}>{money(summary.netProfit)}</b></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="admin-panel">
          <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TrendingUp size={16} color="#4f46e5" /> Expense Ledger &amp; Order Profitability
          </h3>
          <form onSubmit={handleAddExp} style={{ display: 'grid', gap: '8px', marginBottom: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '8px' }}>
              <select className="premium-select" value={expCat} onChange={e => setExpCat(e.target.value)}>
                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input className="form-control" type="number" placeholder="₹ Amount" value={expAmt} onChange={e => setExpAmt(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="form-control" placeholder="Order ID (optional)" value={expOrder} onChange={e => setExpOrder(e.target.value)} />
              <input className="form-control" placeholder="Reference / note" value={expNote} onChange={e => setExpNote(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Add Business Expense</button>
          </form>

          {expenses.slice(0, 6).map(ex => (
            <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>
              <span><b>{ex.category}</b> {ex.orderId ? `(${ex.orderId})` : ''} · {ex.date}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <b>{money(ex.amount)}</b>
                <button type="button" onClick={() => setExpenses(deleteExpense(ex.id, actor))} style={{ color: '#dc2626' }}><Trash2 size={13} /></button>
              </span>
            </div>
          ))}

          {orders.slice(0, 4).map(o => {
            const p = computeOrderProfitability(o.id);
            return p ? (
              <div key={o.id} style={{ fontSize: '12px', color: '#475569', marginTop: '6px' }}>
                Order <b>{o.id}</b>: Rev {money(p.revenue)} · Profit {money(p.netProfit)} ({p.costBasis})
              </div>
            ) : null;
          })}
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="admin-panel">
            <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Tag size={16} color="#4f46e5" /> Coupon Codes ({coupons.length})
            </h3>
            <form onSubmit={handleSaveCoupon} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 80px 80px auto', gap: '6px', marginBottom: '10px' }}>
              <input className="form-control" placeholder="CODE" value={cpCode} onChange={e => setCpCode(e.target.value)} required />
              <select className="premium-select" value={cpType} onChange={e => setCpType(e.target.value)}>
                <option value="percent">%</option>
                <option value="flat">₹</option>
              </select>
              <input className="form-control" type="number" value={cpVal} onChange={e => setCpVal(e.target.value)} title="Value" />
              <input className="form-control" type="number" value={cpMin} onChange={e => setCpMin(e.target.value)} title="Min Order" />
              <button type="submit" className="btn btn-primary btn-sm">Save</button>
            </form>
            {coupons.map(c => (
              <div key={c.code} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span><b>{c.code}</b> — {c.type === 'percent' ? `${c.value}% off` : `${money(c.value)} off`} (Min {money(c.minOrder)})</span>
                <button type="button" onClick={() => setCoupons(deleteCoupon(c.code, actor))} style={{ color: '#dc2626' }}><Trash2 size={13} /></button>
              </div>
            ))}
          </div>

          <div className="admin-panel">
            <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '8px' }}>Dynamic Categories ({categories.length})</h3>
            <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input className="form-control" placeholder="New Category (e.g. T-Shirts)" value={newCat} onChange={e => setNewCat(e.target.value)} />
              <button type="submit" className="btn btn-outline btn-sm"><Plus size={14} /> Add</button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {categories.map(c => (
                <span key={c} style={{ fontSize: '12px', fontWeight: '700', padding: '4px 10px', background: '#eef2ff', color: '#3730a3', borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  {c}
                  {c !== 'All Products' && (
                    <button type="button" onClick={() => setCategories(deleteCategory(c, actor))} style={{ color: '#dc2626', fontWeight: '800' }}>×</button>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
