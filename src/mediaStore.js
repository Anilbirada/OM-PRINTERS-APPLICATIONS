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

/**
 * Processes an uploaded File:
 * 1. Validates type and max size (25 MB)
 * 2. Deduplicates against previously uploaded identical files in session
 * 3. Stores untouched original high-res Blob in IndexedDB
 * 4. Produces compressed previewData (<=900px) and thumbData (<=180px)
 */
export async function processUploadFile(file, ownerEmail = 'guest', onProgress = null) {
  if (!file || !file.type || (!ALLOWED_TYPES.includes(file.type) && !file.type.startsWith('image/'))) {
    throw new Error(`${file?.name || 'File'}: please upload a valid JPG, PNG, or WEBP image.`);
  }
  if (file.size > MAX_ORIGINAL_SIZE) {
    throw new Error(`${file.name}: image exceeds maximum 25 MB size limit.`);
  }

  const fingerprint = `${file.name}::${file.size}::${file.lastModified}`;
  if (sessionUploadCache.has(fingerprint)) {
    if (onProgress) onProgress(100, 'Reused previously uploaded image');
    return { ...sessionUploadCache.get(fingerprint), reused: true };
  }

  if (onProgress) onProgress(10, 'Validating image...');
  const dataUrl = await readFileAsDataUrl(file, onProgress);

  if (onProgress) onProgress(45, 'Analyzing dimensions...');
  const image = await loadImageElement(dataUrl, file.name);
  const originalWidth = image.naturalWidth || image.width;
  const originalHeight = image.naturalHeight || image.height;

  if (onProgress) onProgress(65, 'Generating preview & thumbnail...');
  const previewData = renderResized(image, 900, 0.78);
  const thumbData = renderResized(image, 180, 0.70);

  if (onProgress) onProgress(85, 'Archiving original print-quality file...');
  const mediaId = 'MED-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);

  await saveOriginalToDB({
    mediaId,
    fingerprint,
    name: file.name,
    mimeType: file.type,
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
    mimeType: file.type,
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
