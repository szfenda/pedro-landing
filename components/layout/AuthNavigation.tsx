'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { useTranslation } from '@/lib/i18n-context'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { useRouter } from 'next/navigation'

interface AuthNavigationProps {
  showBackToLanding?: boolean
  userEmail?: string
  onLogout?: () => void
}

/** Pasek stron konta i panelu firmy. */
export default function AuthNavigation({
  showBackToLanding = true,
  userEmail,
  onLogout
}: AuthNavigationProps) {
  const { user } = useAuth()
  const { t, locale, setLocale } = useTranslation()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await signOut(auth)
      onLogout?.()
      router.push('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  return (
    <header className="naglowek">
      <div className="szer">
        <Link href="/" className="logo-link" aria-label={t('strona.menu.start')}>
          <span className="logo-pedro" />
        </Link>
        <div className="prawa">
          <button type="button" onClick={() => setLocale(locale === 'pl' ? 'en' : 'pl')} aria-label={t('strona.menu.jezyk')}>
            {t('strona.menu.jezykSkrot')}
          </button>
          {user ? (
            <>
              {(userEmail || user.email) && (
                <span className="hidden md:block font-normal text-gray-600">{userEmail || user.email}</span>
              )}
              <button type="button" onClick={handleLogout}>
                {t('nav.logout')}
              </button>
            </>
          ) : (
            showBackToLanding && <Link href="/">{t('nav.backToHome')}</Link>
          )}
        </div>
      </div>
    </header>
  )
}
