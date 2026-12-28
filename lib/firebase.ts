import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import app from './firebase-app'

export { auth } from './firebase-auth'
export const db = getFirestore(app)

// Tylko lokalne testy (jak w firebase-auth.ts)
if (process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === '1') {
  try {
    connectFirestoreEmulator(db, '127.0.0.1', 8085)
  } catch {
    // już połączone (przeładowanie modułu)
  }
}

export default app
