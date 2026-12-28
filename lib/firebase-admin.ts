import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

// Only initialize in server environment with proper credentials
let adminAuth: any = null
let adminDb: any = null

/** T-167: nazwa jawna — domyślny bucket Admin SDK wskazywał dawniej na `<projekt>.appspot.com` (jak w functions/storageCleanup) */
const STORAGE_BUCKET = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'pedro-bolt-app.firebasestorage.app'

/** Bucket Storage albo null, gdy Admin SDK nie jest skonfigurowany. */
export function getAdminBucket(): any | null {
  return adminDb ? getStorage().bucket(STORAGE_BUCKET) : null
}

if (typeof window === 'undefined' && process.env.FIREBASE_PRIVATE_KEY) {
  try {
    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      })
    }

    adminAuth = getAuth()
    adminDb = getFirestore()
  } catch (error) {
    console.error('Failed to initialize Firebase Admin:', error)
  }
}

export { adminAuth, adminDb }