'use client'

// T-099 (Z-16): „Wysłaliśmy link na <e-mail>. Kliknij go, żeby dodawać oferty.” + „Wyślij ponownie” (60 s) + „Odśwież”.
import { useCallback, useEffect, useState } from 'react'
import { auth } from '@/lib/firebase'
import BrutalButton from '@/components/ui/BrutalButton'
import {
  needsEmailVerification,
  refreshBusinessVerification,
  resendSecondsLeft,
  sendBusinessVerifyEmail,
} from '@/lib/businessVerify'

/** Klucz `sessionStorage`: kiedy wysłano link zaraz po dodaniu biznesu (blokada „Wyślij ponownie”). */
export const VERIFY_SENT_AT_KEY = 'pedro:verifySentAt'

const readSentAt = (): number | null => {
  try {
    const value = Number(sessionStorage.getItem(VERIFY_SENT_AT_KEY))
    return value > 0 ? value : null
  } catch {
    return null
  }
}

interface Props {
  partner: { id: string; verificationStatus?: string } | null
}

export default function EmailVerifyNotice({ partner }: Props) {
  const [emailVerified, setEmailVerified] = useState<boolean>(!!auth.currentUser?.emailVerified)
  const [checking, setChecking] = useState(false)
  const [lastSentAt, setLastSentAt] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const [promoted, setPromoted] = useState(false)

  const refresh = useCallback(
    async (manual: boolean) => {
      setChecking(true)
      try {
        const result = await refreshBusinessVerification(partner)
        setEmailVerified(result.emailVerified)
        if (result.promoted) setPromoted(true)
        setMessage(manual && !result.emailVerified ? 'E-mail jeszcze niepotwierdzony. Kliknij link w mailu i spróbuj ponownie.' : null)
      } catch (error) {
        console.warn('Business verify refresh failed:', error)
        if (manual) setMessage('Nie udało się sprawdzić. Spróbuj za chwilę.')
      } finally {
        setChecking(false)
      }
    },
    [partner?.id, partner?.verificationStatus]
  )

  // Przy wejściu do panelu — tylko gdy jest co sprawdzać
  useEffect(() => {
    if (!partner) return
    if (auth.currentUser?.emailVerified && partner.verificationStatus !== 'pending') {
      setEmailVerified(true)
      return
    }
    refresh(false)
  }, [partner?.id, partner?.verificationStatus])

  useEffect(() => {
    setLastSentAt(readSentAt())
  }, [])

  useEffect(() => {
    setSecondsLeft(resendSecondsLeft(lastSentAt))
    if (!lastSentAt) return
    const timer = setInterval(() => {
      const left = resendSecondsLeft(lastSentAt)
      setSecondsLeft(left)
      if (left === 0) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [lastSentAt])

  const resend = async () => {
    if (resendSecondsLeft(lastSentAt) > 0) return
    try {
      await sendBusinessVerifyEmail()
      const now = Date.now()
      setLastSentAt(now)
      try {
        sessionStorage.setItem(VERIFY_SENT_AT_KEY, String(now))
      } catch {}
      setMessage('Wysłaliśmy nowy link.')
    } catch (error: any) {
      console.warn('Send verification email failed:', error)
      setMessage(error?.code === 'auth/too-many-requests' ? 'Za dużo prób. Spróbuj za kilka minut.' : 'Nie udało się wysłać linku. Spróbuj za chwilę.')
    }
  }

  if (promoted || !needsEmailVerification(partner, emailVerified)) return null

  const email = auth.currentUser?.email || 'Twój e-mail'

  return (
    <div className="mb-8 bg-yellow-50 brutal-border border-yellow-500 rounded-card p-5">
      <h3 className="font-headline text-lg font-bold text-pedro-dark mb-1">📧 Potwierdź e-mail, żeby dodawać oferty</h3>
      <p className="text-gray-700 mb-3">
        Wysłaliśmy link na <strong>{email}</strong>. Kliknij go, żeby dodawać oferty.
      </p>
      {message && <p className="text-sm font-bold text-yellow-800 mb-3">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <BrutalButton variant="primary" size="sm" onClick={() => refresh(true)} loading={checking}>
          Odśwież
        </BrutalButton>
        <BrutalButton variant="outline" size="sm" onClick={resend} disabled={secondsLeft > 0}>
          {secondsLeft > 0 ? `Wyślij ponownie (${secondsLeft} s)` : 'Wyślij ponownie'}
        </BrutalButton>
      </div>
    </div>
  )
}
