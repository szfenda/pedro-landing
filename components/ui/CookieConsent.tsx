'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useTranslation } from '@/lib/i18n-context'
import {
  COOKIE_CONSENT_KEY,
  disableAnalytics,
  getValidConsent,
  hasAnalyticsConsent,
  loadAnalytics,
  trackAppLinkClick,
} from '@/lib/analytics'

interface CookieConsentState {
  necessary: boolean
  analytics: boolean
  timestamp: string
}

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false)
  const { t } = useTranslation()

  // T-098: jeden nasłuch kliknięć na całej stronie → `open_app` (wysyła tylko po zgodzie, gdy GA jest załadowany)
  useEffect(() => {
    document.addEventListener('click', trackAppLinkClick, true)
    return () => document.removeEventListener('click', trackAppLinkClick, true)
  }, [])

  useEffect(() => {
    // Check if consent was already given
    try {
      // Ważna zgoda (≤ 12 miesięcy) → GA (T-006 #3, T-007 #2). Bez zgody nic nie ładujemy.
      if (hasAnalyticsConsent()) loadAnalytics()
      // Brak decyzji albo wygasła (> 12 miesięcy) → baner ponownie
      if (!getValidConsent()) {
        // Small delay for smooth page load
        const timer = setTimeout(() => setIsVisible(true), 1000)
        return () => clearTimeout(timer)
      }
    } catch {
      // If localStorage is unavailable, show banner
      setIsVisible(true)
    }
  }, [])

  const handleAccept = () => {
    const consent: CookieConsentState = {
      necessary: true,
      analytics: true,
      timestamp: new Date().toISOString(),
    }
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent))
    } catch {
      // localStorage niedostępny — zgoda tylko na tę wizytę
    }
    setIsVisible(false)
    loadAnalytics()
  }

  const handleReject = () => {
    const consent: CookieConsentState = {
      necessary: true,
      analytics: false,
      timestamp: new Date().toISOString(),
    }
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent))
    } catch {
      // localStorage niedostępny
    }
    setIsVisible(false)
    disableAnalytics()
  }

  if (!isVisible) return null

  // T-163: niski pasek na dole, żeby nie zasłaniał głównego przycisku; oba wybory wyglądają tak samo
  const buttonClass =
    'flex-1 md:flex-none px-5 py-2 text-sm font-bold text-pedro-dark bg-white brutal-border rounded-button transition-colors hover:bg-pedro-lime'

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-50 bg-white border-t-3 border-pedro-dark duration-500"
      role="dialog"
      aria-label={t('cookies.title')}
    >
      <div className="szer py-3 flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
        <div className="flex-1 text-[13px] text-gray-700 leading-snug">
          <p>{t('cookies.description')}</p>
          <p>
          {t('cookies.analytics')}{' '}
          <Link href="/legal/polityka-prywatnosci" className="text-pedro-purple font-bold hover:underline">
            {t('cookies.privacyLink')}
          </Link>
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleReject} className={buttonClass}>
            {t('cookies.reject')}
          </button>
          <button onClick={handleAccept} className={buttonClass}>
            {t('cookies.accept')}
          </button>
        </div>
      </div>
    </div>
  )
}
