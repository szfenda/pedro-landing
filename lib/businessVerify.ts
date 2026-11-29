/**
 * T-099 (Z-16) — weryfikacja biznesu linkiem e-mail (panel www).
 * Te same zasady co `PEDRO_Bolt/utils/businessVerify.ts` i reguły `PEDRO_Bolt/firestore.rules`:
 * biznes zweryfikowany = właściciel kliknął link (`emailVerified`); `pending` → `verified` robi sam właściciel
 * po kliknięciu (reguły pozwalają tylko przy `email_verified` w świeżym tokenie). Klientów to nie dotyczy.
 */
import { sendEmailVerification, type User } from 'firebase/auth'
import { doc, updateDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

export const RESEND_COOLDOWN_MS = 60 * 1000

/** Status nowej firmy: `verified` tylko przy potwierdzonym e-mailu, inaczej `pending` (czeka na link). */
export const initialVerificationStatus = (emailVerified: boolean): 'verified' | 'pending' =>
  emailVerified ? 'verified' : 'pending'

export const shouldPromoteToVerified = (status: unknown, emailVerified: boolean): boolean =>
  emailVerified && status === 'pending'

/** Baner „Potwierdź e-mail”: e-mail niepotwierdzony albo firma jeszcze czeka. Odrzucona — nie. */
export const needsEmailVerification = (partner: { verificationStatus?: string } | null, emailVerified: boolean): boolean =>
  !!partner && partner.verificationStatus !== 'rejected' && (!emailVerified || partner.verificationStatus === 'pending')

export const resendSecondsLeft = (lastSentAt: number | null, now: number = Date.now()): number => {
  if (!lastSentAt) return 0
  const left = lastSentAt + RESEND_COOLDOWN_MS - now
  return left > 0 ? Math.ceil(left / 1000) : 0
}

/** Polski mail z linkiem; powrót do panelu. Gdy domena powrotu nie jest dozwolona w Firebase — bez niej. */
export async function sendBusinessVerifyEmail(user: User | null = auth.currentUser): Promise<boolean> {
  if (!user || user.emailVerified) return false
  auth.languageCode = 'pl'
  try {
    await sendEmailVerification(user, { url: `${window.location.origin}/dashboard/` })
  } catch (error: any) {
    if (error?.code !== 'auth/unauthorized-continue-uri' && error?.code !== 'auth/invalid-continue-uri') throw error
    await sendEmailVerification(user)
  }
  return true
}

/**
 * Po kliknięciu linku: `reload()` + `getIdToken(true)` (reguły widzą `email_verified`),
 * a firma `pending` sama zmienia się na `verified`.
 */
export async function refreshBusinessVerification(
  partner: { id: string; verificationStatus?: string } | null
): Promise<{ emailVerified: boolean; promoted: boolean }> {
  const user = auth.currentUser
  if (!user) return { emailVerified: false, promoted: false }
  let tokenRefreshed = false
  if (!user.emailVerified) {
    await user.reload()
    if (auth.currentUser?.emailVerified) {
      await auth.currentUser.getIdToken(true)
      tokenRefreshed = true
    }
  }
  const emailVerified = !!auth.currentUser?.emailVerified
  if (partner && shouldPromoteToVerified(partner.verificationStatus, emailVerified)) {
    if (!tokenRefreshed) await auth.currentUser!.getIdToken(true)
    await updateDoc(doc(db, 'partners', partner.id), { verificationStatus: 'verified', updatedAt: new Date() })
    return { emailVerified, promoted: true }
  }
  return { emailVerified, promoted: false }
}
