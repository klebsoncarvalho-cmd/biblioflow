import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { createSeedData } from '../data/seedData';

const STORAGE_KEYS = {
  BOOKS: 'biblioflow_v3_books',
  COPIES: 'biblioflow_v3_copies',
  USERS: 'biblioflow_v3_users',
  LOANS: 'biblioflow_v3_loans',
  SESSION: 'biblioflow_v3_session',
};

const COLLECTION_NAME = 'biblioflow';

const memoryFallback = {};

const safeStorage = {
  get(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return memoryFallback[key] || null;
    }
  },
  set(key, value) {
    memoryFallback[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // fallback em memória já atualizado
    }
  },
  remove(key) {
    delete memoryFallback[key];
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignora erro de sandbox
    }
  },
};

const sanitizeForFirestore = (items) => JSON.parse(JSON.stringify(items || []));

const normalizeUsers = (users) =>
  (users || []).map((u) => ({
    ...u,
    username:
      u.username ||
      (u.email
        ? u.email.split('@')[0].toLowerCase()
        : (u.name || 'usuario').toLowerCase().replace(/\s+/g, '')),
  }));

const normalizeCopies = (copies) =>
  (copies || []).map((c) => ({
    ...c,
    code: String(c.code || '').replace(/\D/g, '') || String(c.code || ''),
    copyNumber: c.copyNumber ?? '',
    volume: c.volume ?? '',
  }));

const writeCloudDoc = async (docName, items) => {
  try {
    await setDoc(doc(db, COLLECTION_NAME, docName), {
      items: sanitizeForFirestore(items),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error(`Erro ao salvar ${docName} no Firebase:`, err);
  }
};

export const storageService = {
  init() {
    const existingBooks = safeStorage.get(STORAGE_KEYS.BOOKS);
    if (!existingBooks) {
      const seed = createSeedData();
      safeStorage.set(STORAGE_KEYS.USERS, seed.users);
      safeStorage.set(STORAGE_KEYS.BOOKS, seed.books);
      safeStorage.set(STORAGE_KEYS.COPIES, seed.copies);
      safeStorage.set(STORAGE_KEYS.LOANS, seed.loans);
      return seed;
    }
    const loadedUsers = normalizeUsers(safeStorage.get(STORAGE_KEYS.USERS) || []);
    safeStorage.set(STORAGE_KEYS.USERS, loadedUsers);

    const loadedCopies = normalizeCopies(safeStorage.get(STORAGE_KEYS.COPIES) || []);
    safeStorage.set(STORAGE_KEYS.COPIES, loadedCopies);

    return {
      users: loadedUsers,
      books: existingBooks,
      copies: loadedCopies,
      loans: safeStorage.get(STORAGE_KEYS.LOANS) || [],
    };
  },

  subscribeAll(onUpdate, onStatus) {
    let active = true;
    const unsubs = [];

    const setup = async () => {
      try {
        if (onStatus) onStatus('connecting');

        const usersRef = doc(db, COLLECTION_NAME, 'users');
        const usersSnap = await getDoc(usersRef);

        if (!active) return;

        // Na primeira execução com banco vazio na nuvem, grava os dados iniciais
        if (!usersSnap.exists()) {
          const seed = createSeedData();
          await Promise.all([
            writeCloudDoc('users', seed.users),
            writeCloudDoc('books', seed.books),
            writeCloudDoc('copies', seed.copies),
            writeCloudDoc('loans', seed.loans),
          ]);
        }

        if (!active) return;

        const docMap = [
          { name: 'books', key: STORAGE_KEYS.BOOKS, normalize: (v) => v || [] },
          { name: 'copies', key: STORAGE_KEYS.COPIES, normalize: normalizeCopies },
          { name: 'users', key: STORAGE_KEYS.USERS, normalize: normalizeUsers },
          { name: 'loans', key: STORAGE_KEYS.LOANS, normalize: (v) => v ||
