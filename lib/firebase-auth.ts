/** Samo logowanie, bez bazy (T-165): strony publiczne doczytują ten plik dopiero po załadowaniu. */
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import app from './firebase-app'

export const auth = getAuth(app)

// Tylko lokalne testy: w produkcji przełącznik ma wartość '0' (next.config.js), więc ten fragment znika przy budowaniu
if (process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === '1' && !auth.emulatorConfig) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
}
