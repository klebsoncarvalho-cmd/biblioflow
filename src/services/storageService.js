import { createSeedData } from '../data/seedData';

// 1. SERVIÇO DE ARMAZENAMENTO (Camada desacoplada para futura migração Supabase)
// ============================================================================
const STORAGE_KEYS = {
  BOOKS: 'biblioflow_v3_books',
  COPIES: 'biblioflow_v3_copies',
  USERS: 'biblioflow_v3_users',
  LOANS: 'biblioflow_v3_loans',
  SESSION: 'biblioflow_v3_session',
};

const memoryFallback = {};

const safeStorage = {
  get(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return memoryFallback[key] ?? null;
    }
  },
  set(key, value) {
    memoryFallback[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Fallback em memória já atualizado
    }
  },
  remove(key) {
    delete memoryFallback[key];
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignora erro de sandbox
    }
  },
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
    const loadedUsers = (safeStorage.get(STORAGE_KEYS.USERS) || []).map((u) => ({
      ...u,
      username:
        u.username ||
        (u.email ? u.email.split('@')[0].toLowerCase() : u.name.toLowerCase().replace(/\s+/g, '')),
    }));
    safeStorage.set(STORAGE_KEYS.USERS, loadedUsers);
    const loadedCopies = (safeStorage.get(STORAGE_KEYS.COPIES) || []).map((c) => ({
      ...c,
      code: String(c.code || '').replace(/\D/g, '') || String(c.code || ''),
      copyNumber: c.copyNumber ?? '',
      volume: c.volume ?? '',
    }));
    safeStorage.set(STORAGE_KEYS.COPIES, loadedCopies);
    return {
      users: loadedUsers,
      books: existingBooks,
      copies: loadedCopies,
      loans: safeStorage.get(STORAGE_KEYS.LOANS) || [],
    };
  },
  resetAll() {
    const seed = createSeedData();
    safeStorage.set(STORAGE_KEYS.USERS, seed.users);
    safeStorage.set(STORAGE_KEYS.BOOKS, seed.books);
    safeStorage.set(STORAGE_KEYS.COPIES, seed.copies);
    safeStorage.set(STORAGE_KEYS.LOANS, seed.loans);
    return seed;
  },
  saveBooks(books) {
    safeStorage.set(STORAGE_KEYS.BOOKS, books);
  },
  saveCopies(copies) {
    safeStorage.set(STORAGE_KEYS.COPIES, copies);
  },
  saveUsers(users) {
    safeStorage.set(STORAGE_KEYS.USERS, users);
  },
  saveLoans(loans) {
    safeStorage.set(STORAGE_KEYS.LOANS, loans);
  },
  getSession() {
    return safeStorage.get(STORAGE_KEYS.SESSION);
  },
  setSession(userId) {
    if (userId) safeStorage.set(STORAGE_KEYS.SESSION, userId);
    else safeStorage.remove(STORAGE_KEYS.SESSION);
  },
};
