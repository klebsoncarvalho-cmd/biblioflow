import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig } from './firebase';
import { toISODate } from '../utils/formatters';

const INTERNAL_DOMAIN = 'biblioflow.invalid';
const USERNAME_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function resolveAuthEmail(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Informe seu usuário ou e-mail.' };
  }

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return { ok: false, error: 'Formato de e-mail inválido.' };
    }
    return { ok: true, authEmail: email, isUsername: false };
  }

  const normalized = normalizeUsername(trimmed);
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      ok: false,
      error:
        'Usuário inválido. Use apenas letras sem acento, números, ponto (.), hífen (-) ou sublinhado (_).',
    };
  }

  return {
    ok: true,
    authEmail: `${normalized}@${INTERNAL_DOMAIN}`,
    username: normalized,
    isUsername: true,
  };
}

function mapFirebaseAuthError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Usuário/e-mail ou senha inválidos.';
    case 'auth/invalid-email':
      return 'Formato de usuário ou e-mail inválido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta cadastrada com este usuário ou e-mail.';
    case 'auth/weak-password':
      return 'A senha deve conter no mínimo 8 caracteres.';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia e entre novamente antes de alterar sua senha.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
    default:
      return 'Não foi possível concluir a autenticação. Tente novamente.';
  }
}

export async function verifyActiveAdmin(uid) {
  const snap = await getDoc(doc(db, 'admins', uid));
  if (!snap.exists()) {
    return {
      ok: false,
      error: 'Acesso negado: esta conta não está cadastrada como Administrador no sistema.',
    };
  }
  const data = snap.data();
  if (data.active !== true) {
    return {
      ok: false,
      error: 'Acesso bloqueado: sua conta de Administrador está desativada.',
    };
  }
  return {
    ok: true,
    admin: {
      id: snap.id,
      uid: snap.id,
      name: data.name || 'Administrador',
      username: data.username || '',
      email: data.email || '',
      authEmail: data.authEmail || '',
      active: true,
      createdAt: data.createdAt || '',
    },
  };
}

export async function signInAdmin(identifier, password) {
  const resolved = resolveAuthEmail(identifier);
  if (!resolved.ok) {
    return { ok: false, error: resolved.error };
  }
  if (!password) {
    return { ok: false, error: 'Informe sua senha.' };
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, resolved.authEmail, password);
    const check = await verifyActiveAdmin(cred.user.uid);
    if (!check.ok) {
      await signOut(auth);
      return { ok: false, error: check.error };
    }
    return { ok: true, admin: check.admin };
  } catch (err) {
    return { ok: false, error: mapFirebaseAuthError(err?.code) };
  }
}

export function subscribeAuthAdmin({ onAdminReady, onSignedOut, onDenied }) {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      onSignedOut();
      return;
    }

    try {
      const check = await verifyActiveAdmin(firebaseUser.uid);
      if (!check.ok) {
        await signOut(auth);
        onDenied(check.error);
        return;
      }
      onAdminReady(check.admin);
    } catch {
      await signOut(auth);
      onDenied('Não foi possível validar sua permissão de Administrador.');
    }
  });
}

export async function createAdminAccount({ name, username, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = username ? normalizeUsername(username) : '';

  if (!cleanName) {
    return { ok: false, error: 'Informe o nome do Administrador.' };
  }
  if (!cleanUsername && !cleanEmail) {
    return {
      ok: false,
      error: 'Informe um nome de usuário ou um e-mail para o login do Administrador.',
    };
  }
  if (cleanUsername && !USERNAME_REGEX.test(cleanUsername)) {
    return {
      ok: false,
      error:
        'Usuário inválido. Use apenas letras sem acento, números, ponto (.), hífen (-) ou sublinhado (_).',
    };
  }
  if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
    return { ok: false, error: 'Formato de e-mail inválido.' };
  }
  if (!password || password.length < 8) {
    return { ok: false, error: 'A senha do Administrador deve ter no mínimo 8 caracteres.' };
  }

  const authEmail = cleanUsername
    ? `${cleanUsername}@${INTERNAL_DOMAIN}`
    : cleanEmail;

  const secondaryAppName = `biblioflow_admin_creator_${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, password);
    const newUid = cred.user.uid;

    const adminRecord = {
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      authEmail,
      active: true,
      createdAt: toISODate(new Date()),
    };

    await setDoc(doc(db, 'admins', newUid), adminRecord);
    await signOut(secondaryAuth);
    return { ok: true, admin: { id: newUid, uid: newUid, ...adminRecord } };
  } catch (err) {
    return { ok: false, error: mapFirebaseAuthError(err?.code) };
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export async function changeOwnPassword({ currentPassword, newPassword }) {
  const user = auth.currentUser;
  if (!user || !user.email) {
    return { ok: false, error: 'Sessão expirada. Faça login novamente.' };
  }
  if (!currentPassword) {
    return { ok: false, error: 'Informe sua senha atual.' };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: 'A nova senha deve ter no mínimo 8 caracteres.' };
  }
  if (newPassword === currentPassword) {
    return { ok: false, error: 'A nova senha deve ser diferente da senha atual.' };
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return { ok: true };
  } catch (err) {
    if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password') {
      return { ok: false, error: 'A senha atual informada está incorreta.' };
    }
    return { ok: false, error: mapFirebaseAuthError(err?.code) };
  }
}

export async function logoutAdmin() {
  await signOut(auth);
}
