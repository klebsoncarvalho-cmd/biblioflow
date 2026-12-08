import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  runTransaction,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { generateId, toISODate } from '../utils/formatters';

export function subscribeAllCollections({
  onBooks,
  onCopies,
  onLoans,
  onReaders,
  onAdmins,
  onError,
}) {
  const unsubscribers = [
    onSnapshot(
      collection(db, 'books'),
      (snap) => onBooks(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      onError
    ),
    onSnapshot(
      collection(db, 'copies'),
      (snap) => onCopies(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      onError
    ),
    onSnapshot(
      collection(db, 'loans'),
      (snap) => onLoans(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      onError
    ),
    onSnapshot(
      collection(db, 'readers'),
      (snap) => onReaders(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      onError
    ),
    onSnapshot(
      collection(db, 'admins'),
      (snap) => onAdmins(snap.docs.map((d) => ({ id: d.id, uid: d.id, ...d.data() }))),
      onError
    ),
  ];

  return () => {
    unsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // Ignora erro ao encerrar listener
      }
    });
  };
}

// ---------- OBRAS (books) ----------
export async function saveBook(bookObj) {
  const id = bookObj.id || generateId('bk');
  const payload = {
    title: bookObj.title,
    subtitle: bookObj.subtitle || '',
    authors: bookObj.authors || [],
    edition: bookObj.edition || '',
    city: bookObj.city || '',
    publisher: bookObj.publisher || '',
    year: bookObj.year || '',
    isbn: bookObj.isbn || '',
    summary: bookObj.summary || '',
    keywords: bookObj.keywords || [],
    defaultLocation: bookObj.defaultLocation || 'Acervo Geral',
    coverGradient: bookObj.coverGradient || 'from-indigo-500 via-violet-500 to-purple-600',
  };
  await setDoc(doc(db, 'books', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteBookWithCopies(bookId) {
  const activeLoansSnap = await getDocs(
    query(collection(db, 'loans'), where('bookId', '==', bookId), where('status', '==', 'active'))
  );
  if (!activeLoansSnap.empty) {
    throw new Error('Existem empréstimos ativos vinculados a exemplares desta obra.');
  }

  const copiesSnap = await getDocs(
    query(collection(db, 'copies'), where('bookId', '==', bookId))
  );

  const batch = writeBatch(db);
  batch.delete(doc(db, 'books', bookId));
  copiesSnap.docs.forEach((copyDoc) => {
    batch.delete(copyDoc.ref);
  });
  await batch.commit();
}

// ---------- EXEMPLARES (copies) ----------
export async function saveCopy(copyObj) {
  const id = copyObj.id || generateId('cp');
  const payload = {
    bookId: copyObj.bookId,
    code: String(copyObj.code || '').replace(/\D/g, ''),
    copyNumber: copyObj.copyNumber || '',
    volume: copyObj.volume || '',
    location: copyObj.location || '',
    status: copyObj.status || 'Disponível',
  };
  await setDoc(doc(db, 'copies', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteCopy(copyId) {
  await deleteDoc(doc(db, 'copies', copyId));
}

// ---------- EMPRÉSTIMOS E DEVOLUÇÕES (runTransaction) ----------
export async function createLoanTransaction({ copyId, bookId, userId, loanDate, dueDate }) {
  const loanId = generateId('ln');
  const copyRef = doc(db, 'copies', copyId);
  const loanRef = doc(db, 'loans', loanId);

  const loanPayload = {
    copyId,
    bookId,
    userId,
    loanDate,
    dueDate,
    returnDate: null,
    status: 'active',
  };

  await runTransaction(db, async (tx) => {
    const copySnap = await tx.get(copyRef);
    if (!copySnap.exists()) {
      throw new Error('Exemplar não encontrado no banco de dados.');
    }
    if (copySnap.data().status !== 'Disponível') {
      throw new Error('Este exemplar não está mais Disponível para empréstimo.');
    }

    tx.set(loanRef, loanPayload);
    tx.update(copyRef, { status: 'Emprestado' });
  });

  return { id: loanId, ...loanPayload };
}

export async function returnLoanTransaction(loanId) {
  const todayISO = toISODate(new Date());
  const loanRef = doc(db, 'loans', loanId);

  let copyIdResult = null;

  await runTransaction(db, async (tx) => {
    const loanSnap = await tx.get(loanRef);
    if (!loanSnap.exists()) {
      throw new Error('Registro de empréstimo não encontrado.');
    }
    const loanData = loanSnap.data();
    if (loanData.status !== 'active') {
      throw new Error('Este empréstimo já foi devolvido anteriormente.');
    }

    copyIdResult = loanData.copyId;
    const copyRef = doc(db, 'copies', loanData.copyId);
    const copySnap = await tx.get(copyRef);

    tx.update(loanRef, {
      status: 'returned',
      returnDate: todayISO,
    });

    if (copySnap.exists()) {
      tx.update(copyRef, { status: 'Disponível' });
    }
  });

  return { loanId, copyId: copyIdResult, returnDate: todayISO };
}

// ---------- LEITORES / USUÁRIOS ATENDIDOS (readers) ----------
export async function saveReader(readerObj) {
  const id = readerObj.id || generateId('usr');
  const payload = {
    name: String(readerObj.name || '').trim(),
    email: String(readerObj.email || '').trim().toLowerCase(),
    active: readerObj.active !== false,
    createdAt: readerObj.createdAt || toISODate(new Date()),
  };
  await setDoc(doc(db, 'readers', id), payload, { merge: true });
  return { id, ...payload };
}

export async function toggleReaderActive(readerId, nextActive) {
  await updateDoc(doc(db, 'readers', readerId), { active: nextActive });
}

export async function deleteReader(readerId) {
  const activeLoansSnap = await getDocs(
    query(collection(db, 'loans'), where('userId', '==', readerId), where('status', '==', 'active'))
  );
  if (!activeLoansSnap.empty) {
    throw new Error('Existem empréstimos ativos vinculados a este usuário.');
  }
  await deleteDoc(doc(db, 'readers', readerId));
}

// ---------- ADMINISTRADORES (admins) ----------
export async function updateAdminDoc(uid, { name, email }) {
  await updateDoc(doc(db, 'admins', uid), {
    name: String(name || '').trim(),
    email: String(email || '').trim().toLowerCase(),
  });
}

export async function toggleAdminActive(uid, nextActive) {
  await updateDoc(doc(db, 'admins', uid), { active: nextActive });
}

export async function deleteAdminDoc(uid) {
  await deleteDoc(doc(db, 'admins', uid));
}
