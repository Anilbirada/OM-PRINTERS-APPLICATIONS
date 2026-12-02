import React, { useEffect, useRef, useState } from 'react';
import {
  X, Type, Square, Circle, Image as ImageIcon, Undo2, Redo2,
  Save, CheckCircle2, Palette, RotateCw, Trash2, Sparkles
} from 'lucide-react';
import { getSavedDesigns, saveCustomDesign } from './db.js';

const STUDIO_TEMPLATES = [
  {
    id: 'tpl-biz',
    name: 'Corporate Business Card',
    category: 'Business Cards',
    bg: '#0f172a',
    elements: [
      { id: 'e1', type: 'rect', x: 0, y: 0, w: 540, h: 12, color: '#4f46e5', rotation: 0 },
      { id: 'e2', type: 'text', text: 'OM PRINTS STUDIO', x: 36, y: 82, size: 28, color: '#ffffff', bold: true, rotation: 0 },
      { id: 'e3', type: 'text', text: 'Creative Print & Branding', x: 36, y: 118, size: 15, color: '#38bdf8', bold: false, rotation: 0 },
      { id: 'e4', type: 'text', text: '+91 96869 99333  •  contact@omprints.in', x: 36, y: 245, size: 14, color: '#cbd5e1', bold: false, rotation: 0 }
    ]
  },
  {
    id: 'tpl-flyer',
    name: 'Modern Promo Flyer',
    category: 'Brochures & Flyers',
    bg: '#ffffff',
    elements: [
      { id: 'f1', type: 'rect', x: 0, y: 0, w: 540, h: 110, color: '#4f46e5', rotation: 0 },
      { id: 'f2', type: 'text', text: 'GRAND LAUNCH OFFER', x: 36, y: 68, size: 28, color: '#ffffff', bold: true, rotation: 0 },
      { id: 'f3', type: 'circle', x: 420, y: 180, r: 58, color: '#ec4899', rotation: 0 },
      { id: 'f4', type: 'text', text: 'FLAT 20% OFF', x: 374, y: 186, size: 14, color: '#ffffff', bold: true, rotation: 0 },
      { id: 'f5', type: 'text', text: 'Premium Custom Printing & Framing', x: 36, y: 175, size: 20, color: '#0f172a', bold: true, rotation: 0 },
      { id: 'f6', type: 'text', text: 'Visit our Electronic City Workshop or Order Online', x: 36, y: 215, size: 14, color: '#475569', bold: false, rotation: 0 }
    ]
  },
  {
    id: 'tpl-frame',
    name: 'Celebration Photo Card',
    category: 'Wall Frames',
    bg: '#fdf2f8',
    elements: [
      { id: 'c1', type: 'rect', x: 20, y: 20, w: 500, h: 280, color: '#ffffff', rotation: 0 },
      { id: 'c2', type: 'text', text: 'HAPPY ANNIVERSARY', x: 110, y: 86, size: 30, color: '#be185d', bold: true, rotation: 0 },
      { id: 'c3', type: 'text', text: 'Memories Cherished Forever', x: 155, y: 126, size: 16, color: '#475569', bold: false, rotation: 0 }
    ]
  }
];

export default function DesignStudioModal({ product, ownerEmail, onAttachDesign, onClose }) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const [side, setSide] = useState('front');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [elements, setElements] = useState(STUDIO_TEMPLATES[0].elements);
  const [backElements, setBackElements] = useState([
    { id: 'b1', type: 'text', text: 'Thank you for choosing OM PRINTS', x: 95, y: 165, size: 20, color: '#0f172a', bold: true, rotation: 0 }
  ]);
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [designTitle, setDesignTitle] = useState(`${product?.name || 'Custom'} Design`);
  const [savedList, setSavedList] = useState(() => getSavedDesigns({ email: ownerEmail, role: 'customer' }));
  const [statusMsg, setStatusMsg] = useState('');

  const activeElements = side === 'front' ? elements : backElements;
  const setActiveElements = next => {
    setHistory(prev => [...prev.slice(-19), { side, bgColor, elements, backElements }]);
    setRedoStack([]);
    if (side === 'front') setElements(next);
    else setBackElements(next);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle safe-margin print guide
    ctx.save();
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.25)';
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.restore();

    activeElements.forEach(el => {
      ctx.save();
      if (el.type === 'rect') {
        ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
        ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
        ctx.fillStyle = el.color || '#4f46e5';
        ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
      } else if (el.type === 'circle') {
        ctx.fillStyle = el.color || '#ec4899';
        ctx.beginPath();
        ctx.arc(el.x, el.y, el.r || 40, 0, Math.PI * 2);
        ctx.fill();
      } else if (el.type === 'text') {
        ctx.translate(el.x, el.y);
        ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
        ctx.fillStyle = el.color || '#0f172a';
        ctx.font = `${el.bold ? '800' : '600'} ${el.size || 20}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(el.text || '', 0, 0);
      } else if (el.type === 'image' && el._imgObj) {
        ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
        ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
        ctx.drawImage(el._imgObj, -el.w / 2, -el.h / 2, el.w, el.h);
      }
      ctx.restore();
    });
  }, [activeElements, bgColor, side]);

  const applyTemplate = tpl => {
    setHistory(prev => [...prev.slice(-19), { side, bgColor, elements, backElements }]);
    setRedoStack([]);
    setBgColor(tpl.bg);
    setElements(tpl.elements.map(e => ({ ...e })));
    setSide('front');
    setSelectedId(null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack(r => [...r, { side, bgColor, elements, backElements }]);
    setHistory(h => h.slice(0, -1));
    setSide(prev.side);
    setBgColor(prev.bgColor);
    setElements(prev.elements);
    setBackElements(prev.backElements);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(h => [...h, { side, bgColor, elements, backElements }]);
    setRedoStack(r => r.slice(0, -1));
    setSide(next.side);
    setBgColor(next.bgColor);
    setElements(next.elements);
    setBackElements(next.backElements);
  };

  const addText = () => {
    const id = 'txt-' + Date.now();
    setActiveElements([...activeElements, { id, type: 'text', text: 'Your Custom Text', x: 60, y: 160, size: 22, color: '#0f172a', bold: true, rotation: 0 }]);
    setSelectedId(id);
  };

  const addShape = shapeType => {
    const id = 'shp-' + Date.now();
    const el =
      shapeType === 'circle'
        ? { id, type: 'circle', x: 270, y: 160, r: 42, color: '#06b6d4', rotation: 0 }
        : { id, type: 'rect', x: 180, y: 110, w: 160, h: 70, color: '#4f46e5', rotation: 0 };
    setActiveElements([...activeElements, el]);
    setSelectedId(id);
  };

  const handleUploadAsset = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const id = 'img-' + Date.now();
        const ratio = img.width / Math.max(1, img.height);
        const w = 150;
        const h = Math.round(w / ratio);
        setActiveElements([...activeElements, { id, type: 'image', src: reader.result, _imgObj: img, x: 180, y: 90, w, h, rotation: 0 }]);
        setSelectedId(id);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const selectedEl = activeElements.find(el => el.id === selectedId) || null;
  const updateSelected = patch => {
    if (!selectedId) return;
    setActiveElements(activeElements.map(el => (el.id === selectedId ? { ...el, ...patch } : el)));
  };

  const handleSaveDesign = () => {
    const canvas = canvasRef.current;
    const previewData = canvas ? canvas.toDataURL('image/png') : '';
    const serialize = arr => arr.map(({ _imgObj, ...rest }) => rest);
    const saved = saveCustomDesign(
      {
        title: designTitle,
        productId: product?.id || 'CUSTOM',
        bgColor,
        frontElements: serialize(elements),
        backElements: serialize(backElements),
        previewData
      },
      { email: ownerEmail, role: 'customer' }
    );
    setSavedList(getSavedDesigns({ email: ownerEmail, role: 'customer' }));
    setStatusMsg(`Saved "${saved.title}" to your account`);
    return saved;
  };

  const handleAttachToOrder = () => {
    const saved = handleSaveDesign();
    if (onAttachDesign && saved.previewData) {
      onAttachDesign({
        designId: saved.id,
        name: `${designTitle}.png`,
        width: 540,
        height: 320,
        thumbData: saved.previewData,
        previewData: saved.previewData,
        data: saved.previewData,
        qualityStatus: 'GREEN'
      });
    }
    onClose();
  };

  const loadSavedDesign = d => {
    setDesignTitle(d.title);
    setBgColor(d.bgColor || '#ffffff');
    setElements(d.frontElements || []);
    setBackElements(d.backElements || []);
    setSide('front');
    setStatusMsg(`Loaded "${d.title}"`);
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 130 }} onClick={onClose}>
      <div className="modal-content wide" style={{ maxWidth: '1040px' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close studio"><X size={18} /></button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingRight: '40px', marginBottom: '14px' }}>
          <div>
            <span className="section-tag"><Sparkles size={12} /> ONLINE DESIGN STUDIO</span>
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '2px 0 0', color: '#0f172a' }}>{designTitle}</h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm btn-outline" onClick={handleUndo} disabled={history.length === 0}><Undo2 size={14} /> Undo</button>
            <button type="button" className="btn btn-sm btn-outline" onClick={handleRedo} disabled={redoStack.length === 0}><Redo2 size={14} /> Redo</button>
            <button type="button" className="btn btn-sm btn-outline" onClick={handleSaveDesign}><Save size={14} /> Save Design</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleAttachToOrder}><CheckCircle2 size={14} /> Attach to Order</button>
          </div>
        </div>

        {statusMsg && (
          <div style={{ padding: '8px 12px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: '8px', fontSize: '13px', fontWeight: '700', marginBottom: '12px' }}>
            {statusMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '20px', alignItems: 'start' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className={`btn btn-sm ${side === 'front' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setSide('front'); setSelectedId(null); }}>Front Side</button>
                <button type="button" className={`btn btn-sm ${side === 'back' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setSide('back'); setSelectedId(null); }}>Back Side</button>
              </div>
              <span style={{ fontSize: '12px', color: '#64748b' }}>Dashed border indicates print safe margin</span>
            </div>

            <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '14px', padding: '14px', display: 'grid', placeItems: 'center' }}>
              <canvas
                ref={canvasRef}
                width={540}
                height={320}
                style={{ width: '100%', maxWidth: '540px', height: 'auto', borderRadius: '8px', boxShadow: '0 8px 20px rgba(15,23,42,0.12)', background: '#ffffff' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button type="button" className="btn btn-sm btn-outline" onClick={addText}><Type size={14} /> Add Text</button>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => addShape('rect')}><Square size={14} /> Add Box</button>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => addShape('circle')}><Circle size={14} /> Add Circle</button>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => fileInputRef.current?.click()}><ImageIcon size={14} /> Upload Logo/Photo</button>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadAsset} />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 10px', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700' }}>
                <Palette size={14} /> Background
                <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} style={{ width: '24px', height: '20px', border: 'none', padding: 0 }} />
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Design Name</label>
              <input className="form-control" value={designTitle} onChange={e => setDesignTitle(e.target.value)} />
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: '800', display: 'block', marginBottom: '6px' }}>Starter Templates</label>
              <div style={{ display: 'grid', gap: '6px' }}>
                {STUDIO_TEMPLATES.map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    style={{ textAlign: 'left', padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: '8px', background: '#ffffff', fontSize: '13px', fontWeight: '700', color: '#0f172a' }}
                  >
                    {tpl.name} <span style={{ color: '#4f46e5', fontWeight: '600', fontSize: '12px' }}>({tpl.category})</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: '800', display: 'block', marginBottom: '6px' }}>Layers ({side})</label>
              <div style={{ display: 'grid', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                {activeElements.map(el => (
                  <div
                    key={el.id}
                    onClick={() => setSelectedId(el.id)}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px',
                      borderRadius: '8px', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700',
                      border: selectedId === el.id ? '1.5px solid #4f46e5' : '1px solid #e2e8f0',
                      background: selectedId === el.id ? '#eef2ff' : '#ffffff'
                    }}
                  >
                    <span>{el.type === 'text' ? `T: ${el.text}` : el.type === 'image' ? 'Image Layer' : `Shape (${el.type})`}</span>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setActiveElements(activeElements.filter(x => x.id !== el.id));
                        if (selectedId === el.id) setSelectedId(null);
                      }}
                      style={{ color: '#dc2626' }}
                      aria-label="Remove layer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {selectedEl && (
              <div style={{ padding: '12px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', display: 'grid', gap: '8px' }}>
                <b style={{ fontSize: '13px' }}>Edit Selected Layer</b>
                {selectedEl.type === 'text' && (
                  <input className="form-control" value={selectedEl.text} onChange={e => updateSelected({ text: e.target.value })} />
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700' }}>X</label>
                    <input className="form-control" type="number" value={selectedEl.x} onChange={e => updateSelected({ x: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700' }}>Y</label>
                    <input className="form-control" type="number" value={selectedEl.y} onChange={e => updateSelected({ y: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700' }}><RotateCw size={11} /> Deg</label>
                    <input className="form-control" type="number" value={selectedEl.rotation || 0} onChange={e => updateSelected({ rotation: Number(e.target.value) })} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {selectedEl.type !== 'image' && (
                    <input type="color" value={selectedEl.color || '#0f172a'} onChange={e => updateSelected({ color: e.target.value })} />
                  )}
                  {selectedEl.type === 'text' && (
                    <input className="form-control" type="number" min="10" max="64" value={selectedEl.size || 20} onChange={e => updateSelected({ size: Number(e.target.value) })} />
                  )}
                </div>
              </div>
            )}

            {savedList.length > 0 && (
              <div>
                <label style={{ fontSize: '13px', fontWeight: '800', display: 'block', marginBottom: '6px' }}>Saved Designs ({savedList.length})</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {savedList.slice(0, 4).map(d => (
                    <button key={d.id} type="button" className="btn btn-sm btn-outline" onClick={() => loadSavedDesign(d)}>
                      {d.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
