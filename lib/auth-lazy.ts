/**
 * T-165: Firebase Auth doczytywany na żądanie, żeby gość na stronie z promocjami go nie pobierał od razu.
 * Strony konta importują `lib/firebase` zwyczajnie; to jest ta sama instancja `auth`.
 */
import type { Auth } from 'firebase/auth'

let loaded: Auth | null = null

export async function loadAuth() {
  const [{ auth }, { onAuthStateChanged, signOut }] = await Promise.all([import('./firebase-auth'), import('firebase/auth')])
  loaded = auth
  return { auth, onAuthStateChanged, signOut }
}

/** Zalogowany użytkownik, jeśli logowanie już się wczytało; inaczej null (traktujemy jak gościa). */
export const currentUser = () => loaded?.currentUser ?? null
