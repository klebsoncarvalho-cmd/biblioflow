import { collection, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { toISODate } from '../utils/formatters';

const LEGACY_LOCALSTORAGE_KEYS = [
  'biblioflow_v3_books',
  'biblioflow_v3_copies',
  'biblioflow_v3_users',
  'biblioflow_v3_loans',
  'biblioflow_v3_session',
  'biblioflow_v3_theme',
];

function sanitizeUserToReader(rawUser) {
  return {
    id: String(rawUser.id),
    name: String(rawUser.name || 'Usuário sem nome').trim(),
    email: String(rawUser.email || '').trim().toLowerCase(),
    active: rawUser.active !== false,
    createdAt: rawUser.createdAt || toISODate(new Date()),
  };
}

function stripPasswordsFromLegacy(items) {
  return (items || []).map((item) => {
    if (!item || typeof item !== 'object') return item;
    const { password: _removed, ...rest } = item;
    return rest;
  });
}

export async function inspectLegacyData() {
  const [
    legacyBooksSnap,
    legacyCopiesSnap,
    legacyLoansSnap,
    legacyUsersSnap,
    curBooksSnap,
    curCopiesSnap,
    curLoansSnap,
    curReadersSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'biblioflow', 'books')),
    getDoc(doc(db, 'biblioflow', 'copies')),
    getDoc(doc(db, 'biblioflow', 'loans')),
    getDoc(doc(db, 'biblioflow', 'users')),
    getDocs(collection(db, 'books')),
    getDocs(collection(db, 'copies')),
    getDocs(collection(db, 'loans')),
    getDocs(collection(db, 'readers')),
  ]);

  const legacy = {
    books: Array.isArray(legacyBooksSnap.data()?.items) ? legacyBooksSnap.data().items : [],
    copies: Array.isArray(legacyCopiesSnap.data()?.items) ? legacyCopiesSnap.data().items : [],
    loans: Array.isArray(legacyLoansSnap.data()?.items) ? legacyLoansSnap.data().items : [],
    users: stripPasswordsFromLegacy(
      Array.isArray(legacyUsersSnap.data()?.items) ? legacyUsersSnap.data().items : []
    ),
  };

  const currentCounts = {
    books: curBooksSnap.size,
    copies: curCopiesSnap.size,
    loans: curLoansSnap.size,
    readers: curReadersSnap.size,
  };

  return {
    legacy,
    legacyCounts: {
      books: legacy.books.length,
      copies: legacy.copies.length,
      loans: legacy.loans.length,
      users: legacy.users.length,
    },
    currentCounts,
  };
}

export function downloadSanitizedLegacyBackup(legacy) {
  const backupPayload = {
    exportedAt: new Date().toISOString(),
    sourceCollection: 'biblioflow',
    note: 'Backup automático antes da migração. Senhas removidas por segurança.',
    books: legacy.books || [],
    copies: legacy.copies || [],
    loans: legacy.loans || [],
    users: stripPasswordsFromLegacy(legacy.users || []),
  };

  const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `biblioflow-backup-antigo-${toISODate(new Date())}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function clearLegacyLocalStorage() {
  LEGACY_LOCALSTORAGE_KEYS.forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignora erro caso localStorage não esteja disponível
    }
  });
}

async function migrateCollectionItems(targetColName, items, transformFn) {
  let created = 0;
  let skipped = 0;
  const toWrite = [];

  for (const rawItem of items) {
    if (!rawItem || !rawItem.id) {
      skipped += 1;
      continue;
    }
    const docId = String(rawItem.id);
    const ref = doc(db, targetColName, docId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      skipped += 1;
      continue;
    }
    const cleanPayload = transformFn(rawItem);
    const { id: _ignoreId, ...dataWithoutId } = cleanPayload;
    toWrite.push({ ref, data: dataWithoutId });
  }

  // Envia em lotes de até 400 gravações por batch (limite do Firestore é 500)
  for (let i = 0; i < toWrite.length; i += 400) {
    const chunk = toWrite.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach(({ ref, data }) => batch.set(ref, data));
    await batch.commit();
    created += chunk.length;
  }

  return { created, skipped };
}

export async function runLegacyMigration(legacy) {
  downloadSanitizedLegacyBackup(legacy);

  const booksResult = await migrateCollectionItems('books', legacy.books, (b) => ({
    id: String(b.id),
    title: b.title || '',
    subtitle: b.subtitle || '',
    authors: Array.isArray(b.authors) ? b.authors : [],
    edition: b.edition || '',
    city: b.city || '',
    publisher: b.publisher || '',
    year: b.year || '',
    isbn: b.isbn || '',
    summary: b.summary || '',
    keywords: Array.isArray(b.keywords) ? b.keywords : [],
    defaultLocation: b.defaultLocation || 'Acervo Geral',
    coverGradient: b.coverGradient || 'from-indigo-500 via-violet-500 to-purple-600',
  }));

  const copiesResult = await migrateCollectionItems('copies', legacy.copies, (c) => ({
    id: String(c.id),
    bookId: String(c.bookId || ''),
    code: String(c.code || '').replace(/\D/g, '') || String(c.code || ''),
    copyNumber: c.copyNumber ?? '',
    volume: c.volume ?? '',
    location: c.location || '',
    status: c.status || 'Disponível',
  }));

  const loansResult = await migrateCollectionItems('loans', legacy.loans, (l) => ({
    id: String(l.id),
    copyId: String(l.copyId || ''),
    bookId: String(l.bookId || ''),
    userId: String(l.userId || ''),
    loanDate: l.loanDate || '',
    dueDate: l.dueDate || '',
    returnDate: l.returnDate || null,
    status: l.status || 'active',
  }));

  // Converte TODOS os users antigos em readers, sem password, username ou role
  const readersResult = await migrateCollectionItems('readers', legacy.users, sanitizeUserToReader);

  // Reconta após a migração (sem apagar os documentos antigos em biblioflow/*)
  const [afterBooks, afterCopies, afterLoans, afterReaders] = await Promise.all([
    getDocs(collection(db, 'books')),
    getDocs(collection(db, 'copies')),
    getDocs(collection(db, 'loans')),
    getDocs(collection(db, 'readers')),
  ]);

  // Só remove as chaves antigas biblioflow_v3_* do localStorage após confirmação da migração
  clearLegacyLocalStorage();

  return {
    results: {
      books: booksResult,
      copies: copiesResult,
      loans: loansResult,
      readers: readersResult,
    },
    afterCounts: {
      books: afterBooks.size,
      copies: afterCopies.size,
      loans: afterLoans.size,
      readers: afterReaders.size,
    },
  };
}
