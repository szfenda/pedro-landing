/**
 * T-165: potwierdzenie tożsamości obecnym hasłem przed zmianą hasła, e-maila lub usunięciem konta.
 * Serwer (Admin SDK) nie potrafi sprawdzić hasła, więc sprawdza je Firebase w przeglądarce,
 * a ciasteczko dla /api dostaje świeży token.
 */
import { EmailAuthProvider, reauthenticateWithCredential, signInWithEmailAndPassword } from 'firebase/auth'
import { setAuthCookie } from './auth-context'
import { auth } from './firebase'

export class WrongPasswordError extends Error {}

export async function confirmPassword(password: string): Promise<void> {
  const user = auth.currentUser
  if (!user?.email) throw new Error('no-user')
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
  } catch (error: any) {
    if (['auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(error?.code)) {
      throw new WrongPasswordError()
    }
    throw error
  }
  await user.getIdToken(true)
  await setAuthCookie(user)
}

/** Zmiana hasła lub e-maila unieważnia sesję; logujemy tę przeglądarkę od nowa, żeby nikt nie wypadł z panelu. */
export async function signInAgain(email: string, password: string): Promise<void> {
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  await setAuthCookie(user)
}
