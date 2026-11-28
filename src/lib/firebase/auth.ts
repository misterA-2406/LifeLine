import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './client';

export async function signInWithGoogleResponder(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutResponder(): Promise<void> {
  await signOut(auth);
}

export function subscribeResponderAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
