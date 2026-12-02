import React, { useState } from 'react';
import { Bot, Send, X, Sparkles, ArrowRight } from 'lucide-react';
import { getProducts, getOrders, getSettings, calculateOrderPricing } from './db.js';

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

export function answerAssistantQuery(question, user = null) {
  const q = String(question || '').trim().toLowerCase();
  const products = getProducts().filter(p => p.active !== false);
  const settings = getSettings();

  if (!q) {
    return {
      text: 'Ask me about OM PRINTS products, pricing, minimum quantities, paper/material options, design uploads, proofs, or your order status!'
    };
  }

  // Order status check (strictly scoped to signed-in user)
  if (q.includes('order') || q.includes('track') || q.includes('delivery status') || q.includes('where is')) {
    if (!user || !user.email) {
      return {
        text: 'Please sign in to your OM PRINTS account first so I can safely check your personal order status and delivery progress.'
      };
    }
    const orders = getOrders().filter(o => (o.email || '').toLowerCase() === user.email.toLowerCase());
    if (orders.length === 0) {
      return { text: `You have no placed orders under ${user.email} yet.` };
    }
    const idMatch = q.match(/om-[\w-]+/i);
    const target = idMatch ? orders.find(o => o.id.toLowerCase() === idMatch[0].toLowerCase()) : orders[0];
    if (!target) {
      return { text: `No order matching "${idMatch[0]}" was found in your account (${user.email}).` };
    }
    return {
      text: `Order #${target.id}: Status is "${target.status}" (Stage: ${target.productionStage || target.status}), Payment: ${target.paymentStatus}. Total: ${money(target.total)}.${target.trackingNumber ? ` Tracking #: ${target.trackingNumber}.` : ''}`
    };
  }

  // Business cards / bulk pricing / specific product query
  if (q.includes('business card') || q.includes('biz-01') || q.includes('paper')) {
    const biz = products.find(p => p.id === 'BIZ-01');
    if (biz) {
      const qtyMatch = q.match(/\b(\d+)\b/);
      const reqUnits = qtyMatch ? Number(qtyMatch[1]) : 100;
      const packs = Math.max(1, Math.round(reqUnits / (biz.minQty || 100)));
      const pricing = calculateOrderPricing({ items: [{ ...biz, qty: packs }] }, products, settings);
      return {
        text: `${biz.name} (${biz.id}): Starts at ${money(biz.price)} per pack of ${biz.minQty || 100} cards on 450 GSM Velvet Art Card. Estimated total for ${packs} pack(s) (~${packs * (biz.minQty || 100)} cards): ${money(pricing.finalTotal)} (including any bulk tier discount).`
      };
    }
  }

  if (q.includes('upload') || q.includes('design') || q.includes('proof') || q.includes('approve')) {
    return {
      text: 'Click any product -> upload JPG, PNG, WEBP, SVG, or print-ready PDF (up to 25 MB) or click "Design in Studio". You will see an instant Print Quality Report (GREEN/YELLOW/RED). Once ordered, Super Admin sends a Digital Proof to "My Orders" where you can Approve or Request Revision before printing starts.'
    };
  }

  if (q.includes('quote') || q.includes('quotation') || q.includes('bulk') || q.includes('custom size')) {
    return {
      text: 'You can request a custom quotation directly from your Customer Account ("Request Custom Quotation") or enter custom dimensions inside any MDF/Acrylic frame product. Bulk orders of 5+ units get 5% off and 10+ units get 10% off automatically!'
    };
  }

  // Generic product search against live DB
  const matched = products.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.cat.toLowerCase().includes(q) ||
    p.id.toLowerCase().includes(q)
  );
  if (matched.length > 0) {
    const top = matched.slice(0, 3).map(p => `${p.name} (${p.id}) from ${money(p.price)} [Min.Qty: ${p.minQty || 1}]`).join(' • ');
    return { text: `Matching live catalogue items: ${top}.` };
  }

  if (q.includes('product') || q.includes('available') || q.includes('sell') || q.includes('catalog')) {
    const cats = [...new Set(products.map(p => p.cat))];
    return {
      text: `We currently offer ${products.length} active products across ${cats.length} categories including ${cats.slice(0, 6).join(', ')}, and more! Use the catalog search or horizontal shelves to explore.`
    };
  }

  return {
    text: `I could not match that to a specific database record. You can browse our ${products.length} live products, request a custom quotation, or reach OM PRINTS support directly at ${settings.phone} (${settings.email}).`
  };
}

export default function AiAssistantWidget({ user, onOpenQuote }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hi! I am the OM PRINTS Assistant connected to our live product catalogue, pricing calculator, and your order records. How can I help?'
    }
  ]);

  const sendQuestion = text => {
    const clean = (text || input).trim();
    if (!clean) return;
    const reply = answerAssistantQuery(clean, user);
    setMessages(prev => [...prev, { role: 'user', text: clean }, { role: 'bot', text: reply.text }]);
    setInput('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Open OM PRINTS AI Assistant"
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '24px',
          zIndex: 60,
          background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
          color: '#ffffff',
          padding: '12px 18px',
          borderRadius: '999px',
          fontSize: '14px',
          fontWeight: '800',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 10px 25px rgba(79, 70, 229, 0.35)'
        }}
      >
        <Bot size={19} />
        <span>Print Assistant</span>
      </button>

      {open && (
        <div
          style={{
            position: 'fixed',
            bottom: '82px',
            left: '24px',
            width: 'min(370px, calc(100vw - 32px))',
            maxHeight: '520px',
            background: '#ffffff',
            border: '1.5px solid #cbd5e1',
            borderRadius: '18px',
            boxShadow: '0 22px 45px rgba(15, 23, 42, 0.2)',
            zIndex: 75,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <div style={{ padding: '14px 16px', background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={17} />
              <div>
                <b style={{ fontSize: '14.5px', display: 'block' }}>OM PRINTS AI Assistant</b>
                <small style={{ fontSize: '11px', opacity: 0.9 }}>Live Catalogue &amp; Order Lookup</small>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} style={{ color: '#ffffff', padding: '4px' }} aria-label="Close assistant">
              <X size={18} />
            </button>
          </div>

          <div style={{ padding: '12px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', background: '#f8fafc' }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '86%',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  lineHeight: 1.45,
                  background: m.role === 'user' ? '#4f46e5' : '#ffffff',
                  color: m.role === 'user' ? '#ffffff' : '#0f172a',
                  border: m.role === 'user' ? 'none' : '1px solid #e2e8f0'
                }}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div style={{ padding: '8px 12px', borderTop: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['What products are available?', 'Business cards price?', 'My order status'].map(chip => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuestion(chip)}
                style={{ fontSize: '11px', fontWeight: '700', padding: '4px 9px', borderRadius: '999px', background: '#eef2ff', color: '#4338ca' }}
              >
                {chip}
              </button>
            ))}
            {onOpenQuote && (
              <button
                type="button"
                onClick={() => { setOpen(false); onOpenQuote(); }}
                style={{ fontSize: '11px', fontWeight: '700', padding: '4px 9px', borderRadius: '999px', background: '#ecfdf5', color: '#15803d', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
              >
                Request Bulk Quote <ArrowRight size={11} />
              </button>
            )}
          </div>

          <form
            onSubmit={e => { e.preventDefault(); sendQuestion(); }}
            style={{ display: 'flex', gap: '6px', padding: '10px 12px', borderTop: '1px solid #e2e8f0', background: '#ffffff' }}
          >
            <input
              className="form-control"
              placeholder="Ask about prices, papers, orders..."
              value={input}
              onChange={e => setInput(e.target.value)}
              style={{ fontSize: '13px', padding: '8px 10px' }}
            />
            <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
