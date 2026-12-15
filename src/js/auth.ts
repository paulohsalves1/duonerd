import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import { UserId } from '../types';

export function resolveUserIdFromEmail(email: string | null | undefined): UserId {
  if (!email) return 'paulo';
  const normalized = email.trim().toLowerCase();

  const savedIsabelaEmail = (localStorage.getItem('duonerd_isabela_email') || '')
    .trim()
    .toLowerCase();
  if (savedIsabelaEmail && normalized === savedIsabelaEmail) {
    return 'isabela';
  }

  const savedDudaEmail = (localStorage.getItem('duonerd_duda_email') || '').trim().toLowerCase();
  if (savedDudaEmail && normalized === savedDudaEmail) {
    return 'duda';
  }

  if (normalized.includes('isabela') || normalized.includes('isa')) {
    return 'isabela';
  }
  if (normalized.includes('duda') || normalized.includes('eduarda')) {
    return 'duda';
  }
  return 'paulo';
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase não configurado. Verifique os Secrets do GitHub.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}

export async function resetUserPassword(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase não configurado.');
  }
  if (!email.trim()) {
    throw new Error('Digite seu e-mail acima antes de solicitar a redefinição de senha.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
