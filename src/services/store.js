// Data layer for shops, orders and groups.
//
// Two backends, same interface:
//  - Firebase configured  -> Firestore collections (shared, real backend)
//  - Not configured       -> browser localStorage ("local mode", labelled in
//                            the UI; data stays on this device only)
import {
  addDoc, collection, doc, getDocs, updateDoc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from './firebase.js';

export const backendMode = isFirebaseConfigured ? 'firebase' : 'local';

const LOCAL_KEY = 'instprint-local-data-v1';

const sampleShop = {
  id: 'sample-shop',
  name: 'Sample Campus Print Shop (local mode)',
  location: 'Near main gate',
  phone: '',
  open: true,
  opensAt: 8,
  closesAt: 20,
  pin: '1234',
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

const newId = () => Math.random().toString(36).slice(2, 10);

export async function listItems(kind) {
  let items;
  if (backendMode === 'firebase') {
    const snap = await getDocs(collection(db, kind));
    items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    items = readLocal()[kind] || [];
  }
  return (Array.isArray(items) ? items : []).map((item) => normalize(kind, item)).filter(Boolean);
}

export async function addItem(kind, item) {
  const record = { ...item, createdAt: Date.now() };
  if (backendMode === 'firebase') {
    const refDoc = await addDoc(collection(db, kind), record);
    return { id: refDoc.id, ...record };
  }
  const data = readLocal();
  const saved = { id: newId(), ...record };
  data[kind] = [saved, ...(data[kind] || [])];
  writeLocal(data);
  return saved;
}

export async function updateItem(kind, id, changes) {
  if (backendMode === 'firebase') {
    await updateDoc(doc(db, kind, id), changes);
    return;
  }
  const data = readLocal();
  data[kind] = (data[kind] || []).map((x) => (x.id === id ? { ...x, ...changes } : x));
  writeLocal(data);
}

// Upload the student's document. In local mode there is nowhere to upload to,
// so we keep only the file name and say so in the UI.
export async function uploadDocument(file, orderCode) {
  if (backendMode !== 'firebase' || !file) return null;
  const path = `orders/${orderCode}/${file.name}`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}
