import React, { useEffect, useRef, useState } from 'react';
import {
  Upload, Plus, Minus, ArrowRight, X, Ruler, MessageCircle,
  AlertCircle, Maximize2, Download, Sparkles, RotateCw, RefreshCw,
  ZoomIn, ZoomOut, Move
} from 'lucide-react';
import { processUploadFile, downloadOriginalMedia, evaluateDesignQuality } from './mediaStore.js';
import {
  formatDimensionsDisplay, convertInchesToCm,
  getProductConfigOptions, resolveAuthoritativeItemPrice,
  getCustomizationDraft, saveCustomizationDraft, saveCustomDesign,
  logWhatsAppEnquiry
} from './db.js';

// Coordinates correspond to the visible photo openings in the catalogue images.
const layouts = {
  'WL 01': [[17.1, 0.5, 23.8, 18.5], [59.1, 5.2, 23.4, 18.3], [37.9, 31.3, 23, 18.5], [17.1, 61.3, 23.8, 18.5], [69.7, 55, 15.6, 28.1]],
  'WL 02': [[9.5, 16.9, 17.2, 17.5, 'heart'], [29.3, 21, 17.2, 17.5, 'heart'], [48.8, 26.4, 17.2, 17.5, 'heart'], [68.1, 32, 17.2, 17.5, 'heart'], [9.5, 40.3, 16.8, 23], [29.1, 46.9, 16.8, 23], [48.6, 53.7, 16.8, 23], [68.1, 59.4, 16.8, 23]],
  'WL 03': [[6.7, 20.7, 25.1, 47.7, 'rounded'], [34.5, 42.8, 21.3, 37.6, 'rounded'], [59.2, 20.7, 24.7, 47.7, 'rounded']],
  'WL 04': [[32.2, 5.2, 41.3, 58.8, 'circle']],
  'WL 05': [[49.7, 7, 7.6, 11.2, 'circle'], [58.3, 13, 7.6, 11.2, 'circle'], [64.8, 22.9, 7.6, 11.2, 'circle'], [15.1, 55.8, 10.1, 20.6], [28.7, 63.5, 10.1, 20.6], [42.1, 55.8, 10.1, 20.6], [55.5, 63.5, 10.1, 20.6], [69, 55.8, 10.1, 20.6]],
  'WL 06': [[3.2, 19.9, 21.4, 20.7], [27.6, 18.5, 35, 40.3, 'heart'], [65.3, 19.9, 22.1, 20.7], [5.4, 53.8, 26.3, 18.5, 'rotate-right'], [34.3, 62.4, 21.7, 19.6], [58.1, 53.8, 26.3, 18.5, 'rotate-left']],
  'WL 07': [[10, 18, 24, 58, 'rounded'], [38, 18, 24, 58, 'rounded'], [66, 18, 24, 58, 'rounded']],
  'WL 08': [[17, 17, 20, 27], [40, 17, 20, 27], [63, 17, 20, 27], [25, 49, 22, 28], [53, 49, 22, 28]],
  'WL 09': [[18, 20, 28, 56, 'heart'], [54, 20, 28, 56, 'heart']],
  'WL 10': [[18, 15, 64, 70]],
  'WL 11': [[12, 14, 24, 34], [38, 14, 24, 34], [64, 14, 24, 34], [12, 52, 24, 34], [38, 52, 24, 34], [64, 52, 24, 34]],
  'WL 12': [[16, 20, 30, 56, 'rounded'], [54, 20, 30, 56, 'rounded']],
  'WL 13': [[15.2, 9.5, 13.5, 30], [63, 9, 20, 20], [36, 27.5, 19.8, 23], [15.3, 42, 19, 26, 'hexagon'], [57, 31.7, 31.5, 37, 'hexagon'], [90, 27, 10, 23], [15.3, 71, 20, 20], [37.9, 57, 22.7, 33, 'circle'], [63, 71.8, 20, 19], [86, 57, 14, 33]],
  'WL 16': [[24.4, 26.2, 25.8, 29.7], [51.8, 26.2, 25.8, 29.7], [19, 58.4, 20.4, 23.2], [40.9, 58.4, 20.4, 23.2], [62.9, 58.4, 20.4, 23.2]],
  'WL 37': [[24.7, 18.6, 7, 10.6], [36.5, 16.9, 7.2, 10.5], [48.7, 16, 7.5, 10], [61.8, 17.2, 7.5, 10], [73.8, 19.9, 7.5, 10], [24.7, 36.5, 7.2, 10], [37.2, 37.6, 7.2, 10], [49.3, 35.2, 7.2, 10], [61.2, 37.6, 7.2, 10], [73.8, 36.5, 7.2, 10], [48.9, 54.4, 7.2, 10], [38.7, 69.8, 7.2, 9.8], [59.3, 69.8, 7.2, 9.8]],
  'TL 01': [[16.4, 18, 17.3, 32.7], [35.8, 18, 30.1, 32.7, 'circle'], [68.5, 18, 17.3, 32.7]],
  'TL 04': [[40.5, 2, 52.3, 75.5, 'heart']],
  'TL 08': [[11.7, 25, 38.3, 48, 'heart'], [53.8, 25, 38.3, 48, 'heart']],
  'TL 17': [[17.5, 3, 30, 13.6], [17.5, 17, 11, 12], [36.6, 17, 10.5, 7], [30.5, 25, 15, 20, 'diagonal'], [17.5, 47.8, 30, 15]],
  'LED-01': [[18, 0, 61, 81]],
  'CUSTOM-BLK-FRAME': [[31, 18, 38, 64]],
  'ACR-01': [[35, 5, 48, 70, 'rounded']],
  'SUN-01': [[35.5, 42.5, 29, 29, 'circle']],
  'CL 01': [[38.5, 26.4, 28.2, 40.3, 'circle']],
  'CL 02': [[39, 18, 28, 39.5, 'circle']],
  'CL 04': [[45.3, 30.2, 14.2, 23, 'circle'], [44, 1, 17, 22, 'diamond'], [36.8, 18, 10.7, 16, 'circle'], [57.4, 18, 10.7, 16, 'circle'], [23.8, 30, 15.2, 22, 'diamond'], [65, 30, 15.2, 22, 'diamond'], [36.8, 48.5, 10.7, 16, 'circle'], [57.4, 48.5, 10.7, 16, 'circle'], [44, 60, 17, 22, 'diamond']]
};

const prints = {
  'MUG-MAGIC': [63, 18, 21, 33],
  'BOT-SIP': [37.2, 19, 29, 65, 'tilt'],
  'BOT-SPORT': [46.3, 19, 14, 46]
};

const keychains = {
  'KEY-MDF': { crop: 'keychain-mdf', slot: [25.9, 51.8, 49.2, 35.4] },
  'KEY-METAL': { crop: 'keychain-metal', slot: [29.4, 51.7, 50, 34] }
};

const catalogueWarnings = {
  'WL 05': 'The catalogue image shows a birthday design, which may not match this listing.',
  'WL 13': 'The catalogue image is cropped, so only the visible parts can be previewed.',
  'WL 37': 'The catalogue image is labelled WL 36 and may not match this listing.',
  'TL 17': 'The catalogue image is cropped; the preview covers only some visible photo areas.',
  'MUG-MAGIC': 'The photo is shown on the revealed side of the magic mug.',
  'KEY-MDF': 'Illustrative example from a catalogue photograph; actual shape and print will be confirmed by the store.',
  'KEY-METAL': 'Illustrative example from a catalogue photograph; confirm actual shape with the store.'
};

const MAX_PHOTOS = 12;
const heart = 'polygon(50% 100%, 8% 60%, 2% 40%, 3% 22%, 12% 9%, 25% 5%, 38% 8%, 50% 20%, 62% 8%, 75% 5%, 88% 9%, 97% 22%, 98% 40%, 92% 60%)';
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

function getPhotoStyle(photo) {
  if (!photo) return {};
  const zoom = Number(photo.zoom ?? 1);
  const panX = Number(photo.panX ?? 0);
  const panY = Number(photo.panY ?? 0);
  const rotate = Number(photo.rotate ?? 0);
  return {
    width: '100%',
    height: '100%',
    objectFit: photo.fitMode || 'cover',
    transform: `translate(${panX}%, ${panY}%) scale(${zoom}) rotate(${rotate}deg)`,
    transition: 'transform 0.12s ease-out'
  };
}

export function Preview({ product, photos }) {
  if (product.id === 'MUG-11') {
    return (
      <div className="frame-preview">
        <img className="frame-reference" src={product.image} alt={`${product.name} mug preview`} />
        {photos[0] && (
          <div className="mug-print" style={{ overflow: 'hidden' }}>
            <img src={photos[0].previewData || photos[0].data} alt="Photo on mug" style={getPhotoStyle(photos[0])} />
          </div>
        )}
      </div>
    );
  }
  if (prints[product.id]) {
    const [x, y, width, height, shape] = prints[product.id];
    return (
      <div className="frame-preview">
        <img className="frame-reference" src={product.image} alt={`${product.name} product preview`} />
        {photos[0] && (
          <div
            className="product-print"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `${width}%`,
              height: `${height}%`,
              overflow: 'hidden',
              transform: shape === 'tilt' ? 'rotate(35deg)' : undefined
            }}
          >
            <img src={photos[0].previewData || photos[0].data} alt="Photo on product" style={getPhotoStyle(photos[0])} />
          </div>
        )}
      </div>
    );
  }
  if (keychains[product.id]) {
    const { crop, slot: [x, y, width, height] } = keychains[product.id];
    return (
      <div className={`keychain-preview ${crop}`}>
        <img className="keychain-reference" src={product.image} alt={`${product.name} illustrative preview`} />
        {photos[0] && (
          <div
            className="keychain-print"
            style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`, overflow: 'hidden' }}
          >
            <img src={photos[0].previewData || photos[0].data} alt="Photo on keychain" style={getPhotoStyle(photos[0])} />
          </div>
        )}
      </div>
    );
  }
  const slots = layouts[product.id];
  if (!slots) {
    return (
      <div className="photo-concept">
        <img className="photo-reference" src={product.image} alt={`${product.name} catalogue reference`} />
        <div className="concept-grid">
          {photos.length ? (
            photos.map((photo, index) => (
              <div key={index} style={{ overflow: 'hidden', borderRadius: '6px', aspectRatio: '4/3' }}>
                <img src={photo.previewData || photo.data} alt={`Photo ${index + 1}`} style={getPhotoStyle(photo)} />
              </div>
            ))
          ) : (
            <div className="concept-empty">Your uploaded artwork / photos will appear here</div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="frame-preview">
      <img className="frame-reference" src={product.image} alt={`${product.name} frame preview`} />
      {slots.map(([x, y, width, height, shape], index) => (
        <div
          className={`frame-slot ${photos[index] ? 'filled' : 'empty'}`}
          key={index}
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `${width}%`,
            height: `${height}%`,
            borderRadius: shape === 'circle' ? '50%' : shape === 'rounded' ? '8%' : undefined,
            clipPath:
              shape === 'heart'
                ? heart
                : shape === 'hexagon'
                ? 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)'
                : shape === 'diamond'
                ? 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)'
                : shape === 'diagonal'
                ? 'polygon(60% 0, 100% 0, 40% 100%, 0 100%)'
                : undefined,
            transform:
              shape === 'rotate-right'
                ? 'rotate(48deg)'
                : shape === 'rotate-left'
                ? 'rotate(-48deg)'
                : undefined
          }}
        >
          {photos[index] ? (
            <img src={photos[index].previewData || photos[index].data} alt={`Photo ${index + 1} in frame`} style={getPhotoStyle(photos[index])} />
          ) : (
            <span>{index + 1}</span>
          )}
        </div>
      ))}
      {photos[0] && product.id === 'CL 01' && (
        <svg className="clock-overlay" viewBox="0 0 525 367" aria-hidden="true">
          <path d="M255 157 L275 170 L305 149" fill="none" stroke="#171717" strokeWidth="3" />
          <circle cx="275" cy="170" r="4" fill="#171717" />
        </svg>
      )}
      {photos[0] && product.id === 'CL 02' && (
        <svg className="clock-overlay" viewBox="0 0 525 367" aria-hidden="true">
          <path d="M248 127 L276 137 L326 113 M276 137 L314 139" fill="none" stroke="#fff500" strokeWidth="3" />
          <circle cx="276" cy="137" r="5" fill="#fff500" />
        </svg>
      )}
      {photos[0] && product.id === 'CL 04' && (
        <svg className="clock-overlay" viewBox="0 0 525 367" aria-hidden="true">
          <g fill="#ffef3d" textAnchor="middle" fontSize="9" fontWeight="bold">
            <text x="275" y="120">12</text>
            <text x="310" y="153">3</text>
            <text x="275" y="190">6</text>
            <text x="240" y="153">9</text>
          </g>
          <path d="M257 139 L275 151 L302 142 M275 151 L288 171" fill="none" stroke="#171717" strokeWidth="2" />
          <circle cx="275" cy="151" r="3" fill="#171717" />
        </svg>
      )}
    </div>
  );
}

export function PhotoCustomizer({
  product,
  onAdd,
  onDone,
  ownerEmail = 'guest',
  whatsappNumber = '919686999333',
  initialState = null,
  submitLabel = null,
  readOnlySize = false
}) {
  const enabledSizes = (product.sizeOptions || []).filter(s => s.enabled !== false);
  const defaultSizeOpt =
    enabledSizes.find(s => s.label === (initialState?.selectedSize || product.size)) ||
    enabledSizes.find(s => s.isDefault) ||
    enabledSizes[0] ||
    null;

  const savedDraft = !initialState ? getCustomizationDraft(product.id, ownerEmail) : null;
  const seedState = initialState || savedDraft;
  const customizationIdRef = useRef(
    seedState?.customizationId || `CUST-${product.id}-${Date.now().toString(36).toUpperCase()}`
  );

  // Strict per-product image isolation: load only this product's draft (never leak across products)
  const [photos, setPhotos] = useState(() => (seedState?.photos ? [...seedState.photos] : []));
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState(
    seedState?.selectedSize || defaultSizeOpt?.label || product.size || 'Standard'
  );
  const [orientation, setOrientation] = useState(seedState?.orientation || 'Landscape');
  const configSchema = getProductConfigOptions(product);
  const [selectedConfig, setSelectedConfig] = useState(() => ({
    material: seedState?.selectedConfig?.material || configSchema.materials?.[0]?.label || '',
    thickness: seedState?.selectedConfig?.thickness || configSchema.thicknesses?.[0]?.label || '',
    printingSides: seedState?.selectedConfig?.printingSides || configSchema.printingSides?.[0]?.label || '',
    lamination: seedState?.selectedConfig?.lamination || configSchema.laminations?.[0]?.label || '',
    premiumFinishing: seedState?.selectedConfig?.premiumFinishing || 'None',
    corners: seedState?.selectedConfig?.corners || configSchema.corners?.[0]?.label || '',
    folds: seedState?.selectedConfig?.folds || configSchema.folds?.[0]?.label || ''
  }));
  const [showPremiumSection, setShowPremiumSection] = useState(
    Boolean(seedState?.selectedConfig?.premiumFinishing && seedState.selectedConfig.premiumFinishing !== 'None')
  );
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isCustomSizeRequest, setIsCustomSizeRequest] = useState(Boolean(seedState?.isCustomSizeRequest));
  const [customWidth, setCustomWidth] = useState(seedState?.customWidth || '');
  const [customHeight, setCustomHeight] = useState(seedState?.customHeight || '');
  const [customUnit, setCustomUnit] = useState(seedState?.customUnit || 'in');
  const [personalName, setPersonalName] = useState(seedState?.personalName || '');
  const [message, setMessage] = useState(seedState?.message || '');
  const [qty, setQty] = useState(seedState?.qty || 1);
  const [designSavedMsg, setDesignSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ pct: 0, text: '' });
  const inputRef = useRef(null);
  const replaceRef = useRef(null);
  const dragOriginRef = useRef(null);

  // Restore isolated product draft or reset cleanly whenever switching products
  useEffect(() => {
    const nextDraft = !initialState ? getCustomizationDraft(product.id, ownerEmail) : null;
    const src = initialState || nextDraft;
    customizationIdRef.current =
      src?.customizationId || `CUST-${product.id}-${Date.now().toString(36).toUpperCase()}`;
    setPhotos(src?.photos ? [...src.photos] : []);
    setActiveSlotIdx(0);
    setSelectedSize(src?.selectedSize || defaultSizeOpt?.label || product.size || 'Standard');
    setOrientation(src?.orientation || 'Landscape');
    setPersonalName(src?.personalName || '');
    setMessage(src?.message || '');
    setQty(src?.qty || 1);
    setIsCustomSizeRequest(Boolean(src?.isCustomSizeRequest));
    setCustomWidth(src?.customWidth || '');
    setCustomHeight(src?.customHeight || '');
  }, [product.id, ownerEmail]);

  // Persist per-product customization draft automatically so returning to Frame A restores Frame A
  useEffect(() => {
    if (initialState) return;
    saveCustomizationDraft(
      product.id,
      {
        customizationId: customizationIdRef.current,
        photos,
        selectedSize,
        selectedConfig,
        orientation,
        personalName,
        message,
        qty,
        isCustomSizeRequest,
        customWidth,
        customHeight,
        customUnit
      },
      ownerEmail
    );
  }, [
    product.id,
    ownerEmail,
    photos,
    selectedSize,
    selectedConfig,
    orientation,
    personalName,
    message,
    qty,
    isCustomSizeRequest,
    customWidth,
    customHeight,
    customUnit
  ]);

  // Adapt orientation automatically when user chooses a different size dimension
  useEffect(() => {
    const match = String(selectedSize || '').match(/(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)/);
    if (match) {
      const w = parseFloat(match[1]);
      const h = parseFloat(match[2]);
      if (Math.abs(w - h) < 0.01) setOrientation('Square');
      else if (w > h) setOrientation('Landscape');
      else setOrientation('Portrait');
    }
  }, [selectedSize]);

  const limit =
    product.id === 'MUG-11' || prints[product.id] || keychains[product.id]
      ? 1
      : layouts[product.id]?.length || MAX_PHOTOS;

  const activeSizeObj = enabledSizes.find(s => s.label === selectedSize);
  const resolvedPricing = resolveAuthoritativeItemPrice({
    ...product,
    selectedSize,
    selectedConfig,
    isCustomSizeRequest,
    customDimensions: customWidth && customHeight ? `${customWidth} × ${customHeight} ${customUnit}` : ''
  });
  const activeUnitPrice = resolvedPricing.unitPrice;
  const bulkDiscountRate = qty >= 10 ? 0.1 : qty >= 5 ? 0.05 : 0;
  const estimatedLineTotal = Math.round(activeUnitPrice * qty * (1 - bulkDiscountRate));

  const activeDimensionsDisplay = isCustomSizeRequest
    ? customWidth && customHeight
      ? `${customWidth} × ${customHeight} ${customUnit} (Custom Size Request)`
      : 'Custom Size (Enter width & height)'
    : formatDimensionsDisplay(selectedSize, activeSizeObj?.sizeCm || product.sizeCm);

  const activePhoto = photos[activeSlotIdx] || photos[0] || null;

  const updatePhotoAt = (idx, patch) => {
    setPhotos(prev => prev.map((ph, i) => (i === idx ? { ...ph, ...patch } : ph)));
  };

  const upload = async (event, replaceIdx = null) => {
    const files = Array.from(event.target.files || []);
    if (event.target) event.target.value = '';
    if (!files.length) return;
    if (replaceIdx === null && photos.length + files.length > limit) {
      setError(`This layout accepts up to ${limit} photo${limit === 1 ? '' : 's'}. Remove a photo or choose fewer files.`);
      return;
    }
    setError('');
    setLoading(true);
    setProgress({ pct: 5, text: 'Starting upload...' });

    try {
      const prepared = [];
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const processed = await processUploadFile(file, ownerEmail, (filePct, stage) => {
          const overall = Math.round(((idx + filePct / 100) / files.length) * 100);
          setProgress({ pct: overall, text: `${file.name}: ${stage}` });
        });
        prepared.push({ ...processed, zoom: 1, panX: 0, panY: 0, rotate: 0, fitMode: 'cover' });
      }
      if (replaceIdx !== null && prepared[0]) {
        setPhotos(prev => prev.map((p, i) => (i === replaceIdx ? prepared[0] : p)));
      } else {
        setPhotos(prev => [...prev, ...prepared]);
        setActiveSlotIdx(photos.length);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setTimeout(() => setProgress({ pct: 0, text: '' }), 900);
    }
  };

  const move = (index, direction) => {
    const next = [...photos];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    setPhotos(next);
  };

  const handleConfirmAdd = () => {
    if (isCustomSizeRequest && (!customWidth || !customHeight)) {
      setError('Please enter both Width and Height for your custom size request, or select a standard size.');
      return;
    }
    const customDimStr = isCustomSizeRequest ? `${customWidth} × ${customHeight} ${customUnit}` : '';
    const customDimCm =
      isCustomSizeRequest && customUnit === 'in'
        ? `${(parseFloat(customWidth) * 2.54).toFixed(1)} × ${(parseFloat(customHeight) * 2.54).toFixed(1)} cm`
        : isCustomSizeRequest && customUnit === 'cm'
        ? customDimStr
        : activeSizeObj?.sizeCm || product.sizeCm || convertInchesToCm(selectedSize);

    const payload = {
      customizationId: customizationIdRef.current,
      cartItemId: `CART-${product.id}-${Date.now().toString(36).toUpperCase()}`,
      photos,
      personalName,
      message,
      qty,
      selectedSize: isCustomSizeRequest ? `Custom: ${customDimStr}` : selectedSize,
      selectedSizeCm: customDimCm,
      size: isCustomSizeRequest ? `Custom: ${customDimStr}` : selectedSize,
      sizeCm: customDimCm,
      orientation,
      selectedConfig,
      price: activeUnitPrice,
      isCustomSizeRequest,
      customDimensions: customDimStr,
      customDimensionsCm: customDimCm,
      customWidth,
      customHeight,
      customUnit
    };

    if (onAdd(product, payload)) {
      if (onDone) onDone();
    }
  };

  const whatsappCustomHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello OM PRINTS! I need customization support for ${product.name} (${product.id}). ${
      customWidth && customHeight ? `Custom Dimensions: ${customWidth} × ${customHeight} ${customUnit}. ` : ''
    }Please confirm availability & pricing.`
  )}`;

  const whatsappMugBulkHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello OM PRINTS! I would like to inquire about a Bulk Order for ${product.name} (${product.id}). Quantity: ${qty}+ mugs.`
  )}`;

  const editorAspect =
    orientation === 'Portrait' ? '3 / 4' : orientation === 'Square' ? '1 / 1' : '4 / 3';

  return (
    <div className="photo-customizer">
      {/* Left: Live Frame Preview + Interactive Pan/Zoom/Rotate Editor */}
      <section className="photo-preview-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
            Live Frame Preview
          </h3>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {activePhoto && (
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setEditorModalOpen(true)}
                title="Open full-screen drag, zoom & rotate editor"
              >
                <Maximize2 size={14} /> Full-Screen Editor
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setSampleModalOpen(true)}
              title="Inspect full frame sample with dimensions"
            >
              View Sample
            </button>
          </div>
        </div>

        <Preview product={product} photos={photos} />

        {/* Interactive Image Controls (Zoom, Drag-Pan, Rotate, Auto-Fit, Reset, Replace) */}
        {activePhoto && (
          <div style={{ marginTop: '12px', padding: '12px', background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '12px', display: 'grid', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <b style={{ fontSize: '13px', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Move size={14} color="#4f46e5" /> Adjust Photo (Slot #{activeSlotIdx + 1})
              </b>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => updatePhotoAt(activeSlotIdx, { rotate: ((activePhoto.rotate || 0) + 90) % 360 })}
                  title="Rotate 90 degrees"
                >
                  <RotateCw size={13} /> Rotate
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => updatePhotoAt(activeSlotIdx, { fitMode: activePhoto.fitMode === 'contain' ? 'cover' : 'contain' })}
                >
                  {activePhoto.fitMode === 'contain' ? 'Auto-Fill' : 'Fit Whole Photo'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => updatePhotoAt(activeSlotIdx, { zoom: 1, panX: 0, panY: 0, rotate: 0, fitMode: 'cover' })}
                >
                  <RefreshCw size={13} /> Reset
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => replaceRef.current?.click()}
                >
                  Replace
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ZoomOut size={15} color="#475569" />
              <input
                type="range"
                min="0.6"
                max="2.5"
                step="0.05"
                value={activePhoto.zoom ?? 1}
                onChange={e => updatePhotoAt(activeSlotIdx, { zoom: parseFloat(e.target.value) })}
                style={{ flex: 1, accentColor: '#4f46e5' }}
                aria-label="Zoom image"
              />
              <ZoomIn size={15} color="#475569" />
              <span style={{ fontSize: '12px', fontWeight: '700', minWidth: '42px', textAlign: 'right' }}>
                {Math.round((activePhoto.zoom ?? 1) * 100)}%
              </span>
            </div>

            {/* Direct Drag-to-Reposition Touch/Mouse Pad */}
            <div
              onPointerDown={e => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragOriginRef.current = { x: e.clientX, y: e.clientY, panX: activePhoto.panX || 0, panY: activePhoto.panY || 0 };
              }}
              onPointerMove={e => {
                if (!dragOriginRef.current) return;
                const dx = ((e.clientX - dragOriginRef.current.x) / 140) * 35;
                const dy = ((e.clientY - dragOriginRef.current.y) / 140) * 35;
                updatePhotoAt(activeSlotIdx, {
                  panX: Math.max(-45, Math.min(45, Math.round(dragOriginRef.current.panX + dx))),
                  panY: Math.max(-45, Math.min(45, Math.round(dragOriginRef.current.panY + dy)))
                });
              }}
              onPointerUp={() => { dragOriginRef.current = null; }}
              style={{
                aspectRatio: editorAspect,
                maxHeight: '160px',
                margin: '0 auto',
                width: '100%',
                maxWidth: '240px',
                overflow: 'hidden',
                borderRadius: '10px',
                border: '1.5px dashed #a5b4fc',
                cursor: 'grab',
                position: 'relative',
                touchAction: 'none',
                background: '#f8fafc'
              }}
            >
              <img src={activePhoto.previewData || activePhoto.data} alt="Drag to position" style={getPhotoStyle(activePhoto)} />
              <span style={{ position: 'absolute', bottom: '6px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(15,23,42,0.72)', color: '#fff', fontSize: '10.5px', padding: '2px 8px', borderRadius: '999px', pointerEvents: 'none', whiteSpace: 'nowrap' }}>
                Drag to Reposition ({orientation})
              </span>
            </div>
          </div>
        )}

        <div style={{ marginTop: '12px', padding: '10px 12px', background: '#eef2ff', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#3730a3', fontWeight: '700' }}>
          <Ruler size={16} />
          <span>Dimensions: {activeDimensionsDisplay}</span>
        </div>

        {layouts[product.id] && (
          <p className="photo-hint" style={{ fontSize: '12.5px', color: '#475569', marginTop: '8px' }}>
            Numbered openings show where your photos sit inside the frame. High-resolution originals are preserved separately for crisp printing.
          </p>
        )}
        {catalogueWarnings[product.id] && (
          <p className="photo-hint" style={{ fontSize: '12.5px', color: '#b45309', marginTop: '6px' }}>
            {catalogueWarnings[product.id]}
          </p>
        )}
      </section>

      {/* Right: Size, Material, Thickness, Finishing, Upload & Add to Cart */}
      <section className="photo-controls">
        {!readOnlySize && (
          <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <b style={{ fontSize: '15px', color: '#0f172a' }}>Configure Specifications</b>
              <b style={{ fontSize: '20px', color: '#4f46e5' }}>{money(activeUnitPrice)}</b>
            </div>

            {enabledSizes.length > 0 && !isCustomSizeRequest && (
              <div className="form-group" style={{ marginBottom: '10px' }}>
                <label htmlFor="size-select">Available Sizes</label>
                <select
                  id="size-select"
                  className="premium-select"
                  value={selectedSize}
                  onChange={e => setSelectedSize(e.target.value)}
                >
                  {enabledSizes.map(opt => (
                    <option key={opt.label} value={opt.label}>
                      {opt.label}{opt.sizeCm ? ` (${opt.sizeCm})` : ''} — {money(opt.price)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label htmlFor="orientation-select">Orientation</label>
              <select
                id="orientation-select"
                className="premium-select"
                value={orientation}
                onChange={e => setOrientation(e.target.value)}
              >
                <option value="Landscape">Landscape</option>
                <option value="Portrait">Portrait</option>
                <option value="Square">Square</option>
              </select>
            </div>

            {[
              ['thicknesses', 'thickness', 'Thickness'],
              ['materials', 'material', 'Paper / Material'],
              ['printingSides', 'printingSides', 'Printing Sides'],
              ['laminations', 'lamination', 'Finishing / Lamination'],
              ['corners', 'corners', 'Corners'],
              ['folds', 'folds', 'Fold Type']
            ].map(([schemaKey, cfgKey, labelText]) => {
              const opts = configSchema[schemaKey];
              if (!Array.isArray(opts) || opts.length === 0) return null;
              return (
                <div className="form-group" key={schemaKey} style={{ marginBottom: '10px' }}>
                  <label>{labelText}</label>
                  <select
                    className="premium-select"
                    value={selectedConfig[cfgKey] || opts[0].label}
                    onChange={e => setSelectedConfig(prev => ({ ...prev, [cfgKey]: e.target.value }))}
                  >
                    {opts.map(opt => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label}{opt.delta ? ` (${opt.delta > 0 ? `+₹${opt.delta}` : `-₹${Math.abs(opt.delta)}`})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}

            {/* Clearly Visible Premium Finishing Toggle & Options */}
            {Array.isArray(configSchema.premiumFinishings) && configSchema.premiumFinishings.length > 0 && (
              <div style={{ marginTop: '8px', marginBottom: '10px', padding: '10px 12px', background: '#ffffff', borderRadius: '10px', border: '1.5px solid #c7d2fe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '800', color: '#3730a3', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Sparkles size={14} /> Premium Finishing
                  </span>
                  <button
                    type="button"
                    className={`btn btn-sm ${showPremiumSection ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => {
                      const nextOpen = !showPremiumSection;
                      setShowPremiumSection(nextOpen);
                      if (!nextOpen) {
                        setSelectedConfig(prev => ({ ...prev, premiumFinishing: 'None' }));
                      } else {
                        const firstPrem = configSchema.premiumFinishings.find(f => f.label !== 'None');
                        if (firstPrem) setSelectedConfig(prev => ({ ...prev, premiumFinishing: firstPrem.label }));
                      }
                    }}
                  >
                    {showPremiumSection ? 'Premium Enabled' : 'Select Premium'}
                  </button>
                </div>
                {showPremiumSection && (
                  <div style={{ marginTop: '8px' }}>
                    <select
                      className="premium-select"
                      value={selectedConfig.premiumFinishing || 'None'}
                      onChange={e => setSelectedConfig(prev => ({ ...prev, premiumFinishing: e.target.value }))}
                    >
                      {configSchema.premiumFinishings.map(opt => (
                        <option key={opt.label} value={opt.label}>
                          {opt.label}{opt.delta ? ` (+₹${opt.delta})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {product.supportsCustomSize && (
              <div style={{ marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: '700', color: '#3730a3' }}>
                  <input
                    type="checkbox"
                    checked={isCustomSizeRequest}
                    onChange={e => {
                      setIsCustomSizeRequest(e.target.checked);
                      setError('');
                    }}
                    style={{ width: '16px', height: '16px', accentColor: '#4f46e5' }}
                  />
                  Need a different / custom frame size?
                </label>

                {isCustomSizeRequest && (
                  <div style={{ marginTop: '12px', padding: '12px', background: '#ffffff', border: '1.5px solid #c7d2fe', borderRadius: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px', gap: '8px', marginBottom: '10px' }}>
                      <div>
                        <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Width</label>
                        <input className="form-control" type="number" min="1" step="0.5" placeholder="e.g. 24" value={customWidth} onChange={e => setCustomWidth(e.target.value)} />
                      </div>
                      <div>
                        <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Height</label>
                        <input className="form-control" type="number" min="1" step="0.5" placeholder="e.g. 36" value={customHeight} onChange={e => setCustomHeight(e.target.value)} />
                      </div>
                      <div>
                        <label style={{ fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Unit</label>
                        <select className="premium-select" value={customUnit} onChange={e => setCustomUnit(e.target.value)}>
                          <option value="in">in</option>
                          <option value="cm">cm</option>
                        </select>
                      </div>
                    </div>
                    <p style={{ fontSize: '12px', color: '#475569', marginBottom: '10px' }}>
                      Custom dimensions are saved with your order, or contact the owner directly via WhatsApp:
                    </p>
                    <a
                      href={whatsappCustomHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-full"
                      style={{ background: '#16a34a', color: '#ffffff', textDecoration: 'none' }}
                    >
                      <MessageCircle size={15} /> Contact Owner on WhatsApp (+{whatsappNumber})
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Product-Specific Photo & Artwork Upload */}
        <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '6px', color: '#0f172a' }}>
          Upload Your Design / Photos ({photos.length}/{limit})
        </h3>
        <p style={{ fontSize: '13.5px', color: '#475569', marginBottom: '10px' }}>
          {limit === 1
            ? 'Upload JPG, PNG, WEBP, SVG, or PDF, then drag, zoom, or rotate right in the preview.'
            : `Upload up to ${limit} files (JPG, PNG, WEBP, SVG, PDF) isolated to this product.`}
        </p>

        <input
          ref={inputRef}
          className="photo-input"
          type="file"
          accept=".pdf,.svg,image/jpeg,image/png,image/webp,image/gif,application/pdf,image/svg+xml"
          multiple={limit > 1}
          onChange={e => upload(e, null)}
          disabled={loading}
          style={{ display: 'none' }}
        />
        <input
          ref={replaceRef}
          type="file"
          accept=".pdf,.svg,image/jpeg,image/png,image/webp,image/gif,application/pdf,image/svg+xml"
          onChange={e => upload(e, activeSlotIdx)}
          disabled={loading}
          style={{ display: 'none' }}
        />

        <div
          onDragOver={e => { e.preventDefault(); setIsDraggingFile(true); }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={e => {
            e.preventDefault();
            setIsDraggingFile(false);
            if (e.dataTransfer?.files?.length) {
              upload({ target: { files: e.dataTransfer.files, value: '' } }, null);
            }
          }}
          style={{
            marginBottom: '12px',
            padding: '12px',
            borderRadius: '12px',
            border: isDraggingFile ? '2px dashed #4f46e5' : '1.5px dashed #cbd5e1',
            background: isDraggingFile ? '#eef2ff' : '#ffffff'
          }}
        >
          <button
            type="button"
            className="btn btn-outline btn-full"
            onClick={() => inputRef.current?.click()}
            disabled={loading || photos.length >= limit}
          >
            <Upload size={16} />
            {loading
              ? 'Optimizing Preview...'
              : photos.length >= limit
              ? `Maximum ${limit} File${limit === 1 ? '' : 's'} Uploaded`
              : 'Upload / Drop Image or Print File'}
          </button>
          <small style={{ display: 'block', fontSize: '11.5px', color: '#64748b', marginTop: '6px' }}>
            Original full-resolution files (up to 25 MB) are stored securely per product &amp; customer account.
          </small>
        </div>

        {(loading || progress.pct > 0) && (
          <div style={{ marginBottom: '14px', padding: '10px 12px', background: '#eef2ff', borderRadius: '8px', border: '1px solid #c7d2fe' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: '700', color: '#3730a3', marginBottom: '6px' }}>
              <span>{progress.text || 'Processing...'}</span>
              <span>{progress.pct}%</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: '#e0e7ff', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${progress.pct}%`, height: '100%', background: 'linear-gradient(90deg, #4f46e5, #06b6d4)', transition: 'width 0.2s ease' }} />
            </div>
          </div>
        )}

        {error && (
          <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', marginBottom: '12px' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {photos.length > 0 && (
          <div className="photo-list" style={{ maxHeight: '230px', overflowY: 'auto', marginBottom: '14px' }}>
            {photos.map((photo, index) => {
              const report = evaluateDesignQuality(photo, selectedSize);
              const badgeColor =
                report.level === 'GREEN'
                  ? { bg: '#dcfce7', fg: '#15803d' }
                  : report.level === 'YELLOW'
                  ? { bg: '#fef3c7', fg: '#b45309' }
                  : { bg: '#fee2e2', fg: '#b91c1c' };
              return (
                <div
                  className="photo-list-item"
                  key={`${photo.fingerprint || photo.name}-${index}`}
                  onClick={() => setActiveSlotIdx(index)}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: '6px',
                    cursor: 'pointer',
                    borderColor: activeSlotIdx === index ? '#4f46e5' : undefined
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={photo.thumbData || photo.previewData || photo.data} alt={`Uploaded ${index + 1}`} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <b>Slot #{index + 1}</b>
                      <small style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#64748b' }}>
                        {photo.name}
                        {photo.width && photo.height ? ` (${photo.width}×${photo.height}px)` : ''}
                      </small>
                    </span>
                    <div className="photo-actions">
                      <button type="button" onClick={e => { e.stopPropagation(); move(index, -1); }} disabled={loading || index === 0} title="Move earlier">↑</button>
                      <button type="button" onClick={e => { e.stopPropagation(); move(index, 1); }} disabled={loading || index === photos.length - 1} title="Move later">↓</button>
                      <button type="button" onClick={e => { e.stopPropagation(); setPhotos(photos.filter((_, i) => i !== index)); setActiveSlotIdx(0); }} disabled={loading} title="Remove">×</button>
                    </div>
                  </div>
                  <div style={{ padding: '6px 9px', borderRadius: '6px', background: badgeColor.bg, color: badgeColor.fg, fontSize: '11.5px', fontWeight: '700' }}>
                    <div>{report.label}</div>
                    {report.issues.map((iss, j) => (
                      <div key={j} style={{ fontWeight: '500', marginTop: '2px' }}>• {iss}</div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="form-group" style={{ marginBottom: '10px' }}>
          <label>Name or Dedication Note (optional)</label>
          <input
            className="form-control"
            value={personalName}
            onChange={event => setPersonalName(event.target.value)}
            placeholder="e.g. Happy Anniversary Mom & Dad"
          />
        </div>

        <div className="form-group" style={{ marginBottom: '14px' }}>
          <label>Design / Cropping Notes (optional)</label>
          <textarea
            className="form-control"
            value={message}
            onChange={event => setMessage(event.target.value)}
            placeholder="Any specific crop or layout preferences..."
            rows="2"
          />
        </div>

        {/* Pack Quantity Selector for Business Cards & Brochures OR Standard Counter */}
        {Array.isArray(product.qtyOptions) && product.qtyOptions.length > 0 ? (
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13.5px', fontWeight: '700', display: 'block', marginBottom: '6px' }}>
              Select Pack Quantity ({product.unit || 'units'}) — Total: {money(estimatedLineTotal)}
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {product.qtyOptions.map((units, idx) => {
                const packCount = idx + 1;
                return (
                  <button
                    key={units}
                    type="button"
                    className={`btn btn-sm ${qty === packCount ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setQty(packCount)}
                  >
                    {units} {product.unit || 'units'}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '14px', fontWeight: '700', display: 'block' }}>Quantity</span>
              <small style={{ fontSize: '12.5px', color: '#475569' }}>
                Line Total: <b style={{ color: '#0f172a' }}>{money(estimatedLineTotal)}</b>
                {bulkDiscountRate > 0 && (
                  <span style={{ marginLeft: '6px', color: '#15803d', fontWeight: '700' }}>
                    ({Math.round(bulkDiscountRate * 100)}% Bulk Discount!)
                  </span>
                )}
              </small>
            </div>
            <div className="cart-qty-ctrl">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><Minus size={15} /></button>
              <b>{qty}</b>
              <button type="button" onClick={() => setQty(qty + 1)} aria-label="Increase quantity"><Plus size={15} /></button>
            </div>
          </div>
        )}

        {/* Save Design + Add to Cart */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {photos.length > 0 && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                saveCustomDesign(
                  {
                    id: customizationIdRef.current,
                    productId: product.id,
                    productName: product.name,
                    title: `${product.name} (${selectedSize})`,
                    selectedSize,
                    selectedConfig,
                    orientation,
                    photosCount: photos.length,
                    previewImage: photos[0]?.thumbData || photos[0]?.previewData || product.image
                  },
                  { email: ownerEmail, role: 'customer' }
                );
                setDesignSavedMsg('Design saved to your account!');
                setTimeout(() => setDesignSavedMsg(''), 2500);
              }}
            >
              Save Design
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ flex: 1 }}
            onClick={handleConfirmAdd}
            disabled={loading}
          >
            {submitLabel
              ? submitLabel
              : photos.length
              ? `Add Custom Design to Cart — ${money(estimatedLineTotal)}`
              : `Add to Cart — ${money(estimatedLineTotal)}`}
            <ArrowRight size={18} />
          </button>
        </div>
        {designSavedMsg && (
          <p style={{ marginTop: '6px', fontSize: '12.5px', fontWeight: '700', color: '#15803d' }}>
            {designSavedMsg}
          </p>
        )}

        {/* Dedicated Mug Bulk Order & Custom Print Bulk Enquiry via WhatsApp */}
        {(product.cat === 'Mugs & Bottles' || product.cat === 'Business Cards' || product.cat === 'Brochures & Flyers' || product.supportsCustomSize) && (
          <a
            href={product.cat === 'Mugs & Bottles' ? whatsappMugBulkHref : whatsappCustomHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              logWhatsAppEnquiry({
                productId: product.id,
                productName: product.name,
                enquiryType: product.cat === 'Mugs & Bottles' ? 'Mug Bulk Order' : 'Custom / Bulk Print Enquiry',
                message: product.cat === 'Mugs & Bottles'
                  ? `Bulk Order for ${product.name} (${qty}+ mugs)`
                  : `Customization / Size inquiry for ${product.name} (${selectedSize})`,
                customerEmail: ownerEmail,
                qty,
                customDimensions: customWidth && customHeight ? `${customWidth} × ${customHeight} ${customUnit}` : ''
              })
            }
            className="btn btn-outline btn-full"
            style={{ marginTop: '10px', borderColor: '#16a34a', color: '#15803d', textDecoration: 'none' }}
          >
            <MessageCircle size={16} />{' '}
            {product.cat === 'Mugs & Bottles'
              ? 'Bulk Mug Orders: Enquire Qty & Pricing via WhatsApp'
              : 'Custom Size / Bulk Enquiry via WhatsApp'}
          </a>
        )}
      </section>

      {/* Full-Screen Interactive Photo Editor Modal */}
      {editorModalOpen && activePhoto && (
        <div className="modal-overlay" style={{ zIndex: 135 }} onClick={() => setEditorModalOpen(false)}>
          <div className="modal-content wide" style={{ maxWidth: '860px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEditorModalOpen(false)} aria-label="Close editor">
              <X size={18} />
            </button>
            <span className="section-tag">FULL-SCREEN IMAGE EDITOR</span>
            <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '4px 0 12px' }}>{product.name} — Slot #{activeSlotIdx + 1}</h3>

            <div
              onPointerDown={e => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragOriginRef.current = { x: e.clientX, y: e.clientY, panX: activePhoto.panX || 0, panY: activePhoto.panY || 0 };
              }}
              onPointerMove={e => {
                if (!dragOriginRef.current) return;
                const dx = ((e.clientX - dragOriginRef.current.x) / 260) * 40;
                const dy = ((e.clientY - dragOriginRef.current.y) / 260) * 40;
                updatePhotoAt(activeSlotIdx, {
                  panX: Math.max(-45, Math.min(45, Math.round(dragOriginRef.current.panX + dx))),
                  panY: Math.max(-45, Math.min(45, Math.round(dragOriginRef.current.panY + dy)))
                });
              }}
              onPointerUp={() => { dragOriginRef.current = null; }}
              style={{
                aspectRatio: editorAspect,
                maxHeight: '56vh',
                margin: '0 auto 16px',
                overflow: 'hidden',
                borderRadius: '14px',
                border: '2px solid #4f46e5',
                cursor: 'grab',
                touchAction: 'none',
                background: '#f8fafc'
              }}
            >
              <img src={activePhoto.previewData || activePhoto.data} alt="Full-screen crop editor" style={getPhotoStyle(activePhoto)} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => updatePhotoAt(activeSlotIdx, { zoom: Math.min(2.5, (activePhoto.zoom || 1) + 0.15) })}><ZoomIn size={14} /> Zoom In</button>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => updatePhotoAt(activeSlotIdx, { zoom: Math.max(0.6, (activePhoto.zoom || 1) - 0.15) })}><ZoomOut size={14} /> Zoom Out</button>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => updatePhotoAt(activeSlotIdx, { rotate: ((activePhoto.rotate || 0) + 90) % 360 })}><RotateCw size={14} /> Rotate 90°</button>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => updatePhotoAt(activeSlotIdx, { zoom: 1, panX: 0, panY: 0, rotate: 0, fitMode: 'cover' })}><RefreshCw size={14} /> Reset</button>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setEditorModalOpen(false)}>Apply &amp; Return</button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Frame Sample Preview Modal */}
      {sampleModalOpen && (
        <div className="modal-overlay" onClick={() => setSampleModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSampleModalOpen(false)} aria-label="Close sample preview">
              <X size={18} />
            </button>
            <span className="section-tag">FRAME SAMPLE PREVIEW</span>
            <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '6px' }}>{product.name}</h3>
            <p style={{ fontSize: '14px', color: '#475569', marginBottom: '16px' }}>
              Dimensions: <b>{activeDimensionsDisplay}</b> · Price: <b>{money(activeUnitPrice)}</b>
            </p>
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1.5px solid #cbd5e1', marginBottom: '16px' }}>
              <Preview product={product} photos={photos} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <span style={{ fontSize: '13px', color: '#475569' }}>
                {photos.length} file(s) placed · High-res original ready for print
              </span>
              <button type="button" className="btn btn-primary" onClick={() => setSampleModalOpen(false)}>
                Done Inspecting
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SavedPhotos({ item, requester = null }) {
  if (!item.photos || item.photos.length === 0) return null;
  const dimsText = formatDimensionsDisplay(item.selectedSize || item.size, item.selectedSizeCm || item.sizeCm);

  return (
    <div className="saved-photos" style={{ marginTop: '10px', padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
      <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#3730a3', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Ruler size={14} /> Sample Dimensions: {dimsText}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        {item.photos.map((photo, index) => (
          <div key={index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', width: '92px' }}>
            <img
              src={photo.thumbData || photo.previewData || photo.data}
              alt={photo.name || `Photo ${index + 1}`}
              style={{ width: '76px', height: '76px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            <span style={{ fontSize: '11px', color: '#475569', textAlign: 'center', wordBreak: 'break-all' }}>
              #{index + 1}
              {photo.rotate ? ` (${photo.rotate}°)` : ''}
            </span>
            <button
              type="button"
              onClick={() => downloadOriginalMedia(photo, requester)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '700',
                color: '#4f46e5',
                background: '#eef2ff',
                padding: '3px 8px',
                borderRadius: '6px'
              }}
              title="Download original high-resolution print file"
            >
              <Download size={11} /> Print File
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
