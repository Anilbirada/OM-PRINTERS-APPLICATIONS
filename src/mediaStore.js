// High-Resolution Media Store for OM PRINTS
// Preserves original print-quality images in IndexedDB while generating compressed previews and thumbnails
// for fast UI rendering and safe localStorage persistence.

const DB_NAME = 'om_prints_media_v1';
const STORE_NAME = 'originals';
const MAX_ORIGINAL_SIZE = 25 * 1024 * 1024; // 25 MB per high-res print image
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Session-level deduplication cache keyed by file fingerprint
const sessionUploadCache = new Map();

function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB unavailable'));
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'mediaId' });
        store.createIndex('fingerprint', 'fingerprint', { unique: false });
        store.createIndex('ownerEmail', 'ownerEmail', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open media store'));
  });
}

async function saveOriginalToDB(record) {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Failed to save original media'));
    });
  } catch (err) {
    console.warn('MediaDB save fallback:', err.message);
    return false;
  }
}

export async function getOriginalMedia(mediaId, requester = null) {
  if (!mediaId) return null;
  try {
    const db = await openMediaDB();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(mediaId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (!record) return null;

    // Security check: only admin or the owning customer (or guest before sign-in) can access original file
    if (
      requester &&
      requester.role !== 'admin' &&
      record.ownerEmail &&
      record.ownerEmail !== 'guest' &&
      record.ownerEmail.toLowerCase() !== (requester.email || '').toLowerCase()
    ) {
      throw new Error('Access denied: you do not have permission to access this sample.');
    }

    return record;
  } catch (err) {
    if (err.message.startsWith('Access denied')) throw err;
    console.warn('MediaDB read failed:', err.message);
    return null;
  }
}

export async function downloadOriginalMedia(photo, requester = null) {
  if (photo?.mediaId) {
    const record = await getOriginalMedia(photo.mediaId, requester);
    if (record?.originalBlob) {
      const url = URL.createObjectURL(record.originalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = record.name || photo.name || 'om-prints-original.jpg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return true;
    }
  }
  const fallbackSrc = photo?.previewData || photo?.data;
  if (fallbackSrc) {
    const a = document.createElement('a');
    a.href = fallbackSrc;
    a.download = photo?.name || 'om-prints-sample.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }
  return false;
}

function readFileAsDataUrl(file, onProgress) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = event => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.round((event.loaded / event.total) * 35);
        onProgress(Math.max(10, pct), 'Reading high-resolution file...');
      }
    };
    reader.onerror = () => reject(new Error(`${file.name}: could not read file.`));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src, fileName) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error(`${fileName}: unsupported or corrupted image format.`));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

function renderResized(image, maxDim, quality) {
  const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize canvas on this device.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

const PRINT_ALLOWED_EXTS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'];

export function evaluateDesignQuality(fileMeta, selectedSizeLabel = '') {
  const name = String(fileMeta?.name || '').toLowerCase();
  const isPdf = fileMeta?.mimeType === 'application/pdf' || name.endsWith('.pdf');
  const isSvg = fileMeta?.mimeType === 'image/svg+xml' || name.endsWith('.svg');
  const w = Number(fileMeta?.width || 0);
  const h = Number(fileMeta?.height || 0);

  if (isPdf) {
    return {
      level: 'YELLOW',
      label: 'YELLOW – Manual Pre-Press Review Required',
      issues: [
        'PDF document preserved at original quality.',
        'Font embedding, bleed area (3mm), and CMYK color profile require manual pre-press verification before printing.'
      ]
    };
  }

  if (isSvg) {
    return {
      level: 'GREEN',
      label: 'GREEN – Vector Artwork Ready (Manual Bleed Check Recommended)',
      issues: ['Scalable vector SVG preserves crisp edges at any print dimension.']
    };
  }

  if (!w || !h) {
    return {
      level: 'RED',
      label: 'RED – Unable to Read Image Dimensions',
      issues: ['Image pixel dimensions could not be verified. Please re-upload a valid high-resolution file.']
    };
  }

  const inchMatch = String(selectedSizeLabel || '').match(/(\d+(?:\.\d+)?)\s*[×xX]\s*(\d+(?:\.\d+)?)\s*in/i);
  const targetW = inchMatch ? parseFloat(inchMatch[1]) : 8;
  const targetH = inchMatch ? parseFloat(inchMatch[2]) : 10;
  const estDpiW = Math.round(w / Math.max(1, targetW));
  const estDpiH = Math.round(h / Math.max(1, targetH));
  const minDpi = Math.min(estDpiW, estDpiH);

  if (w < 400 || h < 400 || minDpi < 75) {
    return {
      level: 'RED',
      label: 'RED – Low Resolution (Correction Required)',
      issues: [`Low resolution (${w}×${h}px, ~${minDpi} DPI for ${selectedSizeLabel || 'selected size'}). Recommended ≥150 DPI.`]
    };
  }

  if (minDpi < 150) {
    return {
      level: 'YELLOW',
      label: 'YELLOW – Potential Quality Issue (Review Recommended)',
      issues: [
        `Moderate resolution (${w}×${h}px, ~${minDpi} DPI). Minor softening may occur on large prints.`,
        'Bleed & safe margin clipping cannot be auto-detected on raster photos; keep faces/text away from edges.'
      ]
    };
  }

  return {
    level: 'GREEN',
    label: 'GREEN – Ready for Printing',
    issues: [`High resolution (${w}×${h}px, ~${minDpi}+ DPI) verified for crisp print output.`]
  };
}

/**
 * Processes an uploaded File:
 * 1. Validates type (PDF, SVG, JPG, PNG, WEBP) and max size (25 MB)
 * 2. Deduplicates against previously uploaded identical files in session
 * 3. Stores untouched original high-res Blob in IndexedDB
 * 4. Produces compressed previewData (<=900px) and thumbData (<=180px)
 */
export async function processUploadFile(file, ownerEmail = 'guest', onProgress = null) {
  const lowerName = String(file?.name || '').toLowerCase();
  const isAllowedExt = PRINT_ALLOWED_EXTS.some(ext => lowerName.endsWith(ext));
  const isPdf = file?.type === 'application/pdf' || lowerName.endsWith('.pdf');
  if (!file || (!isAllowedExt && !ALLOWED_TYPES.includes(file.type) && !file.type?.startsWith('image/'))) {
    throw new Error(`${file?.name || 'File'}: please upload a valid PDF, SVG, JPG, PNG, or WEBP file.`);
  }
  if (file.size > MAX_ORIGINAL_SIZE) {
    throw new Error(`${file.name}: file exceeds maximum 25 MB size limit.`);
  }

  const fingerprint = `${file.name}::${file.size}::${file.lastModified}`;
  if (sessionUploadCache.has(fingerprint)) {
    if (onProgress) onProgress(100, 'Reused previously uploaded file');
    return { ...sessionUploadCache.get(fingerprint), reused: true };
  }

  if (onProgress) onProgress(10, 'Validating file...');
  const dataUrl = await readFileAsDataUrl(file, onProgress);

  let originalWidth = null;
  let originalHeight = null;
  let previewData = '';
  let thumbData = '';

  if (isPdf) {
    if (onProgress) onProgress(65, 'Preparing PDF print preview...');
    const pdfBadgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" rx="16" fill="#eef2ff"/><rect x="96" y="40" width="128" height="140" rx="12" fill="#4f46e5"/><text x="160" y="118" font-family="sans-serif" font-size="32" font-weight="800" fill="#ffffff" text-anchor="middle">PDF</text><text x="160" y="206" font-family="sans-serif" font-size="13" font-weight="700" fill="#3730a3" text-anchor="middle">Print-Ready File Stored</text></svg>`;
    previewData = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pdfBadgeSvg);
    thumbData = previewData;
  } else {
    if (onProgress) onProgress(45, 'Analyzing dimensions...');
    const image = await loadImageElement(dataUrl, file.name);
    originalWidth = image.naturalWidth || image.width;
    originalHeight = image.naturalHeight || image.height;
    if (onProgress) onProgress(65, 'Generating preview & thumbnail...');
    previewData = renderResized(image, 900, 0.78);
    thumbData = renderResized(image, 180, 0.70);
  }

  if (onProgress) onProgress(85, 'Archiving original print-quality file...');
  const mediaId = 'MED-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);

  await saveOriginalToDB({
    mediaId,
    fingerprint,
    name: file.name,
    mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
    fileSize: file.size,
    width: originalWidth,
    height: originalHeight,
    ownerEmail: (ownerEmail || 'guest').toLowerCase(),
    originalBlob: file,
    createdAt: new Date().toISOString()
  });

  if (onProgress) onProgress(100, 'Ready');

  const result = {
    mediaId,
    fingerprint,
    name: file.name,
    mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
    fileSize: file.size,
    width: originalWidth,
    height: originalHeight,
    previewData,
    thumbData,
    // Keep `data` alias pointing to compressed preview for existing UI consumers
    data: previewData
  };

  sessionUploadCache.set(fingerprint, result);
  return result;
}
