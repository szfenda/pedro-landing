import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb, getAdminBucket } from '@/lib/firebase-admin'
import { DemoAccountError, deleteUserData, isRecentLogin } from '@/lib/accountDeletion'
import { closeBilling } from '@/lib/closeBilling'

/**
 * T-167: trwałe usunięcie konta (landing → Ustawienia, aplikacja → Profil).
 *
 * Nagłówek `Authorization: Bearer <Firebase ID token>`, treść `{ "confirmation": "USUŃ" }`.
 * Hasła nie przyjmujemy: klient potwierdza je w Firebase (reauthenticate), a my wymagamy
 * tokenu z logowania sprzed najwyżej 5 minut (`auth_time`). Samo ciasteczko sesji nie wystarcza.
 * Tokenów, adresów i UID nie logujemy.
 */
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

const NO_STORE = { 'Cache-Control': 'no-store' }
const reply = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: NO_STORE })

async function deleteAccount(request: NextRequest) {
  const header = request.headers.get('authorization') || ''
  const idToken = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : ''
  if (!idToken) return reply(401, { success: false, code: 'unauthorized', message: 'Zaloguj się ponownie i spróbuj jeszcze raz' })

  const body = await request.json().catch(() => null)
  if (body?.confirmation !== 'USUŃ') {
    return reply(400, { success: false, code: 'confirmation', message: 'Wpisz "USUŃ" aby potwierdzić' })
  }

  if (!adminAuth || !adminDb) {
    console.error('[usuwanie konta] Firebase Admin nie jest skonfigurowany')
    return reply(503, { success: false, code: 'unavailable', message: 'Usługa chwilowo niedostępna. Spróbuj później' })
  }

  let uid: string
  try {
    const decoded = await adminAuth.verifyIdToken(idToken, true)
    if (!isRecentLogin(decoded.auth_time, Date.now())) {
      return reply(401, { success: false, code: 'recent-login', message: 'Potwierdź hasło jeszcze raz' })
    }
    uid = decoded.uid
  } catch {
    return reply(401, { success: false, code: 'unauthorized', message: 'Zaloguj się ponownie i spróbuj jeszcze raz' })
  }

  try {
    const result = await deleteUserData({ db: adminDb, bucket: getAdminBucket(), closeBilling }, uid)
    await adminAuth.deleteUser(uid)
    console.log('[usuwanie konta] gotowe:', JSON.stringify(result))
  } catch (error: any) {
    if (error instanceof DemoAccountError) {
      return reply(409, { success: false, code: 'demo', message: 'Tego konta nie można usunąć automatycznie. Napisz na kontakt@pedro.app' })
    }
    console.error('[usuwanie konta] błąd:', error?.code || error?.message || 'nieznany')
    return reply(500, {
      success: false,
      code: 'failed',
      message: 'Nie udało się usunąć wszystkich danych. Spróbuj ponownie albo napisz na kontakt@pedro.app',
    })
  }

  const response = reply(200, { success: true, message: 'Konto zostało pomyślnie usunięte.' })
  response.cookies.set('firebase-auth-token', '', { path: '/', expires: new Date(0), sameSite: 'strict' })
  return response
}

export const DELETE = deleteAccount
export const POST = deleteAccount
