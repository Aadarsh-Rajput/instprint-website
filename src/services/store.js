// Data layer for shops, orders and groups.
//
// Two backends, same interface:
//  - Firebase configured  -> Firestore collections (shared, real backend)
//  - Not configured       -> browser localStorage ("local mode", labelled in
//                            the UI; data stays on this device only)
import { isFirebaseConfigured, loadFirebase } from './firebase.js';
import { isSafeDownloadUrl, sanitizeFileName, validateUploadFile } from '../utils/security.js';

export const backendMode = isFirebaseConfigured ? 'firebase' : 'local';

const LOCAL_KEY = 'instprint-local-data-v1';

const sampleShop = {
  id: 'sample-shop',
  name: 'Campus Print Shop (preview shop)',
  location: 'Near main gate',
  phone: '',
  open: true,
  opensAt: 8,
  closesAt: 20,
  // Preview-shop PIN is 1234; only its salted hash is kept in code/data.
  pinHash: 'b94db31575fc269811b7e225c30d84f24e25b390375fe75476b9baaf7a035a8e',
  pinSalt: '696e73747072696e742d707265766965772d73686f702d7631',
  rates: { bw: 2, colour: 10, binding: 40, lamination: 30, staple: 5 },
  createdAt: Date.now(),
};

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Never trust the saved shape: a half-written or older record must
      // not crash a page. Missing collections become empty lists.
      if (parsed && typeof parsed === 'object') {
        return {
          shops: Array.isArray(parsed.shops) ? parsed.shops : [sampleShop],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          groups: Array.isArray(parsed.groups) ? parsed.groups : [],
        };
      }
    }
  } catch { /* fall through to seed */ }
  return { shops: [sampleShop], orders: [], groups: [] };
}

// Fill in safe defaults so pages can render any saved/remote record
// without checking every field (missing rates used to blank pages).
function normalize(kind, item) {
  if (!item || typeof item !== 'object') return null;
  if (kind === 'shops') {
    const rates = item.rates && typeof item.rates === 'object' ? item.rates : {};
    return {
      ...item,
      name: item.name || 'Unnamed shop',
      location: item.location || '',
      rates: {
        bw: Number(rates.bw) || 0,
        colour: Number(rates.colour) || 0,
        binding: Number(rates.binding) || 0,
        lamination: Number(rates.lamination) || 0,
        staple: Number(rates.staple) || 0,
      },
    };
  }
  if (kind === 'orders') {
    return { ...item, code: String(item.code || ''), phone: String(item.phone || '') };
  }
  if (kind === 'groups') {
    return { ...item, code: String(item.code || ''), members: Array.isArray(item.members) ? item.members : [] };
  }
  return item;
}

function writeLocal(data) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
}

const newId = () => {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

export async function listItems(kind) {
  let items;
  if (backendMode === 'firebase') {
    const { db, firestore } = await loadFirebase();
    const snap = await firestore.getDocs(firestore.collection(db, kind));
    items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    items = readLocal()[kind] || [];
  }
  return (Array.isArray(items) ? items : []).map((item) => normalize(kind, item)).filter(Boolean);
}

export async function addItem(kind, item) {
  const record = { ...item, createdAt: Date.now() };
  // Defence in depth: a plain shop PIN must never be persisted, even if a
  // future form accidentally sends one.
  if (kind === 'shops') delete record.pin;
  if (kind === 'orders') {
    record.fileName = sanitizeFileName(record.fileName);
    if (record.fileDataUrl && !isSafeDownloadUrl(record.fileDataUrl)) {
      record.fileDataUrl = null;
      record.fileStored = false;
    }
    if (record.fileUrl && !isSafeDownloadUrl(record.fileUrl)) record.fileUrl = null;
  }
  if (backendMode === 'firebase') {
    const { db, firestore } = await loadFirebase();
    const refDoc = await firestore.addDoc(firestore.collection(db, kind), record);
    return { id: refDoc.id, ...record };
  }
  const data = readLocal();
  let saved = { id: newId(), ...record };
  data[kind] = [saved, ...(data[kind] || [])];
  try {
    writeLocal(data);
  } catch {
    // Likely localStorage quota (a stored file data URL is large). Retry
    // without the file bytes so the order itself is never lost; the Shop
    // Desk then shows the honest "file not stored" note.
    if (!saved.fileDataUrl) throw new Error('browser storage is full');
    saved = { ...saved, fileDataUrl: null, fileStored: false };
    data[kind] = [saved, ...(data[kind] || []).slice(1)];
    writeLocal(data);
  }
  return saved;
}

export async function updateItem(kind, id, changes) {
  if (backendMode === 'firebase') {
    const { db, firestore } = await loadFirebase();
    await firestore.updateDoc(firestore.doc(db, kind, id), changes);
    return;
  }
  const data = readLocal();
  data[kind] = (data[kind] || []).map((x) => (x.id === id ? { ...x, ...changes } : x));
  writeLocal(data);
}

// Upload the student's document so the shop can download it from Shop Desk.
//  - Firebase free (Spark) mode: Cloud Storage needs the paid Blaze plan,
//    so small files (up to ~650 KB, safely inside Firestore's 1 MB document
//    limit once base64-encoded) are stored as a data URL inside the order
//    document in Firestore — shared across devices, still free. Larger
//    files are not stored; the Shop Desk says so honestly. If Storage is
//    enabled later, switch this back to a Storage upload.
//  - Local mode: keep files up to ~3 MB as a data URL inside the order in
//    localStorage (same browser only — labelled as local mode in the UI).
// Returns { fileUrl, fileDataUrl, fileStored }.
const LOCAL_FILE_MAX_BYTES = 3 * 1024 * 1024;
const FIRESTORE_FILE_MAX_BYTES = 650 * 1024;

export async function uploadDocument(file) {
  if (!file || !validateUploadFile(file).ok) {
    return { fileUrl: null, fileDataUrl: null, fileStored: false };
  }
  const maxBytes = backendMode === 'firebase' ? FIRESTORE_FILE_MAX_BYTES : LOCAL_FILE_MAX_BYTES;
  if (file.size > maxBytes) {
    return { fileUrl: null, fileDataUrl: null, fileStored: false };
  }
  try {
    const fileDataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    return { fileUrl: null, fileDataUrl, fileStored: true };
  } catch {
    return { fileUrl: null, fileDataUrl: null, fileStored: false };
  }
}
