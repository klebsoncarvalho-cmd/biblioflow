import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { createSeedData } from '../data/seedData';

const KEYS = {
  BOOKS: 'biblioflow_v3_books',
  COPIES: 'biblioflow_v3_copies',
  USERS: 'biblioflow_v3_users',
  LOANS: 'biblioflow_v3_loans',
  SESSION: 'biblioflow_v3_session',
};

const COL = 'biblioflow';
const mem = {};

const safe = {
  get(k) {
    try { const r = window.localStorage.getItem(k); return r ? JSON.parse(r) : null; }
    catch { return mem[k] || null; }
  },
  set(k, v) {
    mem[k] = v;
    try { window.localStorage.setItem(k, JSON.stringify(v)); } catch {}
  },
  remove(k) {
    delete mem[k];
    try { window.localStorage.removeItem(k); } catch {}
  },
};

const clean = (arr) => JSON.parse(JSON.stringify(arr || []));

const normUsers = (list) =>
  (list || []).map((u) => ({
    ...u,
    username: u.username || (u.email ? u.email.split('@')[0].toLowerCase() : (u.name || 'usuario').toLowerCase().replace(/\s+/g, '')),
  }));

const normCopies = (list) =>
  (list || []).map((c) => ({
    ...c,
    code: String(c.code || '').replace(/\D/g, '') || String(c.code || ''),
    copyNumber: c.copyNumber ?? '',
    volume: c.volume ?? '',
  }));

const writeCloud = async (name, items) => {
  try {
    await setDoc(doc(db, COL, name), { items: clean(items), updatedAt: new Date().toISOString() });
  } catch (err) {
    console.error(`Erro ao salvar ${name}:`, err);
  }
};

export const storageService = {
  init() {
    const existingBooks = safe.get(KEYS.BOOKS);
    if (!existingBooks) {
      const seed = createSeedData();
      safe.set(KEYS.USERS, seed.users);
      safe.set(KEYS.BOOKS, seed.books);
      safe.set(KEYS.COPIES, seed.copies);
      safe.set(KEYS.LOANS, seed.loans);
      return seed;
    }
    const users = normUsers(safe.get(KEYS.USERS) || []);
    const copies = normCopies(safe.get(KEYS.COPIES) || []);
    safe.set(KEYS.USERS, users);
    safe.set(KEYS.COPIES, copies);
    return { users, books: existingBooks, copies, loans: safe.get(KEYS.LOANS) || [] };
  },

  subscribeAll(onUpdate, onStatus) {
    let active = true;
    const unsubs = [];
    (async () => {
      try {
        if (onStatus) onStatus('connecting');
        const snap = await getDoc(doc(db, COL, 'users'));
        if (!active) return;
        if (!snap.exists()) {
          const seed = createSeedData();
          await Promise.all([
            writeCloud('users', seed.users),
            writeCloud('books', seed.books),
            writeCloud('copies', seed.copies),
            writeCloud('loans', seed.loans),
          ]);
        }
        if (!active) return;
        const map = [
          ['books', KEYS.BOOKS, (v) => v || []],
          ['copies', KEYS.COPIES, normCopies],
          ['users', KEYS.USERS, normUsers],
          ['loans', KEYS.LOANS, (v) => v || []],
        ];
        map.forEach(([name, key, norm]) => {
          const u = onSnapshot(
            doc(db, COL, name),
            (s) => {
              if (!active || !s.exists()) return;
              const items = norm(s.data().items);
              safe.set(key, items);
              onUpdate({ [name]: items });
              if (onStatus) onStatus('online');
            },
            () => { if (onStatus) onStatus('error'); }
          );
          unsubs.push(u);
        });
      } catch {
        if (onStatus) onStatus('error');
      }
    })();
    return () => { active = false; unsubs.forEach((u) => u()); };
  },

  resetAll() {
    const seed = createSeedData();
    safe.set(KEYS.USERS, seed.users);
    safe.set(KEYS.BOOKS, seed.books);
    safe.set(KEYS.COPIES, seed.copies);
    safe.set(KEYS.LOANS, seed.loans);
    writeCloud('users', seed.users);
    writeCloud('books', seed.books);
    writeCloud('copies', seed.copies);
    writeCloud('loans', seed.loans);
    return seed;
  },

  saveBooks(books) { safe.set(KEYS.BOOKS, books); writeCloud('books', books); },
  saveCopies(copies) { safe.set(KEYS.COPIES, copies); writeCloud('copies', copies); },
  saveUsers(users) { safe.set(KEYS.USERS, users); writeCloud('users', users); },
  saveLoans(loans) { safe.set(KEYS.LOANS, loans); writeCloud('loans', loans); },
  getSession() { return safe.get(KEYS.SESSION); },
  setSession(id) { if (id) safe.set(KEYS.SESSION, id); else safe.remove(KEYS.SESSION); },
};
