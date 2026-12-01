import React, { useRef, useState } from 'react';
import { Upload, Plus, Minus, Check, ArrowRight, ShieldCheck, Sparkles, X, Image as ImageIcon } from 'lucide-react';

// Coordinates correspond to the visible photo openings in the catalogue images.
const layouts = {
  'WL 01': [[17.1, 0.5, 23.8, 18.5], [59.1, 5.2, 23.4, 18.3], [37.9, 31.3, 23, 18.5], [17.1, 61.3, 23.8, 18.5], [69.7, 55, 15.6, 28.1]],
  'WL 02': [[9.5, 16.9, 17.2, 17.5, 'heart'], [29.3, 21, 17.2, 17.5, 'heart'], [48.8, 26.4, 17.2, 17.5, 'heart'], [68.1, 32, 17.2, 17.5, 'heart'], [9.5, 40.3, 16.8, 23], [29.1, 46.9, 16.8, 23], [48.6, 53.7, 16.8, 23], [68.1, 59.4, 16.8, 23]],
  'WL 03': [[6.7, 20.7, 25.1, 47.7, 'rounded'], [34.5, 42.8, 21.3, 37.6, 'rounded'], [59.2, 20.7, 24.7, 47.7, 'rounded']],
  'WL 04': [[32.2, 5.2, 41.3, 58.8, 'circle']],
  'WL 05': [[49.7, 7, 7.6, 11.2, 'circle'], [58.3, 13, 7.6, 11.2, 'circle'], [64.8, 22.9, 7.6, 11.2, 'circle'], [15.1, 55.8, 10.1, 20.6], [28.7, 63.5, 10.1, 20.6], [42.1, 55.8, 10.1, 20.6], [55.5, 63.5, 10.1, 20.6], [69, 55.8, 10.1, 20.6]],
  'WL 06': [[3.2, 19.9, 21.4, 20.7], [27.6, 18.5, 35, 40.3, 'heart'], [65.3, 19.9, 22.1, 20.7], [5.4, 53.8, 26.3, 18.5, 'rotate-right'], [34.3, 62.4, 21.7, 19.6], [58.1, 53.8, 26.3, 18.5, 'rotate-left']],
  'WL 13': [[15.2, 9.5, 13.5, 30], [63, 9, 20, 20], [36, 27.5, 19.8, 23], [15.3, 42, 19, 26, 'hexagon'], [57, 31.7, 31.5, 37, 'hexagon'], [90, 27, 10, 23], [15.3, 71, 20, 20], [37.9, 57, 22.7, 33, 'circle'], [63, 71.8, 20, 19], [86, 57, 14, 33]],
  'WL 16': [[24.4, 26.2, 25.8, 29.7], [51.8, 26.2, 25.8, 29.7], [19, 58.4, 20.4, 23.2], [40.9, 58.4, 20.4, 23.2], [62.9, 58.4, 20.4, 23.2]],
  'WL 37': [[24.7, 18.6, 7, 10.6], [36.5, 16.9, 7.2, 10.5], [48.7, 16, 7.5, 10], [61.8, 17.2, 7.5, 10], [73.8, 19.9, 7.5, 10], [24.7, 36.5, 7.2, 10], [37.2, 37.6, 7.2, 10], [49.3, 35.2, 7.2, 10], [61.2, 37.6, 7.2, 10], [73.8, 36.5, 7.2, 10], [48.9, 54.4, 7.2, 10], [38.7, 69.8, 7.2, 9.8], [59.3, 69.8, 7.2, 9.8]],
  'TL 01': [[16.4, 18, 17.3, 32.7], [35.8, 18, 30.1, 32.7, 'circle'], [68.5, 18, 17.3, 32.7]],
  'TL 04': [[40.5, 2, 52.3, 75.5, 'heart']],
  'TL 08': [[11.7, 25, 38.3, 48, 'heart'], [53.8, 25, 38.3, 48, 'heart']],
  'TL 17': [[17.5, 3, 30, 13.6], [17.5, 17, 11, 12], [36.6, 17, 10.5, 7], [30.5, 25, 15, 20, 'diagonal'], [17.5, 47.8, 30, 15]],
  'LED-01': [[18, 0, 61, 81]],
  'CL 01': [[38.5, 26.4, 28.2, 40.3, 'circle']],
  'CL 02': [[39, 18, 28, 39.5, 'circle']],
  'CL 04': [[45.3, 30.2, 14.2, 23, 'circle'], [44, 1, 17, 22, 'diamond'], [36.8, 18, 10.7, 16, 'circle'], [57.4, 18, 10.7, 16, 'circle'], [23.8, 30, 15.2, 22, 'diamond'], [65, 30, 15.2, 22, 'diamond'], [36.8, 48.5, 10.7, 16, 'circle'], [57.4, 48.5, 10.7, 16, 'circle'], [44, 60, 17, 22, 'diamond']],
};

const prints = {
  'MUG-MAGIC': [63, 18, 21, 33],
  'BOT-SIP': [37.2, 19, 29, 65, 'tilt'],
  'BOT-SPORT': [46.3, 19, 14, 46],
};

const keychains = {
  'KEY-MDF': { crop: 'keychain-mdf', slot: [25.9, 51.8, 49.2, 35.4] },
  'KEY-METAL': { crop: 'keychain-metal', slot: [29.4, 51.7, 50, 34] },
};

const catalogueWarnings = {
  'WL 05': 'The catalogue image shows a birthday design, which may not match this listing.',
  'WL 13': 'The catalogue image is cropped, so only the visible parts can be previewed.',
  'WL 37': 'The catalogue image is labelled WL 36 and may not match this listing.',
  'TL 17': 'The catalogue image is cropped; the preview covers only some visible photo areas.',
  'MUG-MAGIC': 'The photo is shown on the revealed side of the magic mug.',
  'KEY-MDF': 'Illustrative example from a catalogue photograph; actual shape and print will be confirmed by the store.',
  'KEY-METAL': 'Illustrative example from a catalogue photograph; confirm actual shape with the store.',
};

const MAX_PHOTOS = 12;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const heart = 'polygon(50% 100%, 8% 60%, 2% 40%, 3% 22%, 12% 9%, 25% 5%, 38% 8%, 50% 20%, 62% 8%, 75% 5%, 88% 9%, 97% 22%, 98% 40%, 92% 60%)';

function preparePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error(`${file.name}: select an image file.`));
    if (file.size > MAX_FILE_SIZE) return reject(new Error(`${file.name}: image must be 10 MB or less.`));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`${file.name}: could not read this image.`));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error(`${file.name}: this image format could not be opened.`));
      image.onload = () => {
        const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('Could not prepare your photo on this device.'));
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve({ name: file.name, data: canvas.toDataURL('image/jpeg', 0.85) });
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function Preview({ product, photos }) {
  if (product.id === 'MUG-11') {
    return (
      <div className="frame-preview">
        <img className="frame-reference" src={product.image} alt={`${product.name} mug preview`} />
        {photos[0] && (
          <div className="mug-print">
            <img src={photos[0].data} alt="Photo on mug" />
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
              transform: shape === 'tilt' ? 'rotate(35deg)' : undefined
            }}
          >
            <img src={photos[0].data} alt="Photo on product" />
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
            style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }}
          >
            <img src={photos[0].data} alt="Photo on keychain" />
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
            photos.map((photo, index) => <img key={index} src={photo.data} alt={`Photo ${index + 1}`} />)
          ) : (
            <div className="concept-empty">Your uploaded artwork / photos will preview here</div>
          )}
        </div>
        <p style={{ fontSize: '11px', color: '#64748b', marginTop: '8px', textAlign: 'center' }}>
          Interactive proof preview. Our prepress team verifies CMYK calibration &amp; resolution before production.
        </p>
      </div>
    );
  }
  return (
    <div className="frame-preview">
      <img className="frame-reference" src={product.image} alt={`${product.name} frame preview`} />
      {slots.map(([x, y, width, height, shape], index) => (
        <div
          className="frame-slot"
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
            <img src={photos[index].data} alt={`Photo ${index + 1} in frame`} />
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

export function PhotoCustomizer({ product, onAdd, onDone, sharedPhoto, onSharedPhotoChange }) {
  const [photos, setPhotos] = useState(() => (sharedPhoto ? [sharedPhoto] : []));
  const [personalName, setPersonalName] = useState('');
  const [message, setMessage] = useState('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const limit =
    product.id === 'MUG-11' || prints[product.id] || keychains[product.id]
      ? 1
      : layouts[product.id]?.length || MAX_PHOTOS;

  const updatePhotos = next => {
    setPhotos(next);
    onSharedPhotoChange(next[0] || null);
  };

  const upload = async event => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    if (photos.length + files.length > limit) {
      setError(`This layout accepts up to ${limit} photo${limit === 1 ? '' : 's'}. Remove a photo or choose fewer files.`);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const prepared = await Promise.all(files.map(preparePhoto));
      updatePhotos([...photos, ...prepared]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const move = (index, direction) => {
    const next = [...photos];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    updatePhotos(next);
  };

  const addToBag = () => {
    if (onAdd(product, { photos, personalName, message, qty })) {
      onDone();
    }
  };

  return (
    <div className="photo-customizer">
      <section className="photo-preview-panel">
        <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '12px', color: '#0f172a' }}>
          Interactive Proof Preview
        </h3>
        <Preview product={product} photos={photos} />
        {layouts[product.id] && (
          <p className="photo-hint" style={{ fontSize: '11px', color: '#64748b', marginTop: '8px' }}>
            Numbered spots indicate photo positions. Final crop is fine-tuned to perfection by OM PRINTS designers.
          </p>
        )}
        {catalogueWarnings[product.id] && (
          <p className="photo-hint" style={{ fontSize: '11px', color: '#b45309', marginTop: '6px' }}>
            ⚠️ {catalogueWarnings[product.id]}
          </p>
        )}
      </section>

      <section className="photo-controls">
        <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '8px', color: '#0f172a' }}>
          Personalise Your Item
        </h3>
        <p style={{ fontSize: '12px', color: '#64748b' }}>
          {limit === 1
            ? 'Upload your photo / high-res artwork to preview on this product.'
            : `Upload up to ${limit} photos. Use arrows to re-order frame placements.`}
        </p>

        <input
          ref={inputRef}
          className="photo-input"
          type="file"
          accept="image/*"
          multiple
          onChange={upload}
          disabled={loading}
          style={{ display: 'none' }}
        />

        <div style={{ margin: '12px 0' }}>
          <button
            type="button"
            className="btn btn-outline btn-full"
            onClick={() => inputRef.current?.click()}
            disabled={loading || photos.length >= limit}
          >
            <Upload size={16} />
            {loading ? 'Processing Images...' : photos.length >= limit ? `Maximum ${limit} Photos Reached` : 'Upload Photos / Artwork'}
          </button>
          <small style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', marginTop: '6px' }}>
            Supports JPG, PNG, WEBP up to 10 MB each. High-DPI canvas calibrated.
          </small>
        </div>

        {error && <p className="photo-error" style={{ color: '#ef4444', fontSize: '12px', fontWeight: '600' }}>{error}</p>}

        {photos.length > 0 && (
          <div className="photo-list" style={{ maxHeight: '180px', overflowY: 'auto', marginBottom: '14px' }}>
            {photos.map((photo, index) => (
              <div className="photo-list-item" key={`${photo.name}-${index}`}>
                <img src={photo.data} alt={`Uploaded ${index + 1}`} />
                <span>
                  <b>Slot #{index + 1}</b>
                  <small>{photo.name}</small>
                </span>
                <div className="photo-actions">
                  <button type="button" onClick={() => move(index, -1)} disabled={loading || index === 0} title="Move earlier">↑</button>
                  <button type="button" onClick={() => move(index, 1)} disabled={loading || index === photos.length - 1} title="Move later">↓</button>
                  <button type="button" onClick={() => updatePhotos(photos.filter((_, i) => i !== index))} disabled={loading} title="Remove">×</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="form-group" style={{ marginBottom: '10px' }}>
          <label style={{ fontSize: '12px', fontWeight: '700' }}>Custom Inscription or Name (optional)</label>
          <input
            className="form-control"
            value={personalName}
            onChange={event => setPersonalName(event.target.value)}
            placeholder="e.g. The Sharma Family, Happy 25th Anniversary"
          />
        </div>

        <div className="form-group" style={{ marginBottom: '14px' }}>
          <label style={{ fontSize: '12px', fontWeight: '700' }}>Special Printing Instructions (optional)</label>
          <textarea
            className="form-control"
            value={message}
            onChange={event => setMessage(event.target.value)}
            placeholder="Any specific crop preferences, font choices, or delivery requirements..."
            rows="2"
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: '700' }}>Quantity:</span>
          <div className="cart-qty-ctrl">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={14} /></button>
            <b>{qty}</b>
            <button type="button" onClick={() => setQty(qty + 1)}><Plus size={14} /></button>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={addToBag}
          disabled={loading}
        >
          {photos.length ? `Add ${qty} Personalised Item(s) to Bag` : `Add ${qty} to Bag Without Photos`}
          <ArrowRight size={16} />
        </button>
      </section>
    </div>
  );
}

export function SavedPhotos({ item }) {
  if (!item.photos || item.photos.length === 0) return null;
  return (
    <div className="saved-photos" style={{ marginTop: '8px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {item.photos.map((photo, index) => (
          <div key={index} style={{ position: 'relative' }}>
            <img
              src={photo.data}
              alt={`Attached ${index + 1}`}
              style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
            <a
              href={photo.data}
              download={photo.name || `photo-${index + 1}.jpg`}
              style={{ display: 'block', fontSize: '10px', color: '#4f46e5', textAlign: 'center', marginTop: '2px' }}
            >
              Download
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
