'use client'

import { COOKIE_CONSENT_KEY, disableAnalytics } from '@/lib/analytics'
import { useTranslation } from '@/lib/i18n-context'

/** Ponowny wybór: usuwamy decyzję i ciasteczka GA, po przeładowaniu GA nie startuje bez nowej zgody. */
export default function CookieSettings() {
    const { t } = useTranslation()
    const reset = () => {
        try {
            localStorage.removeItem(COOKIE_CONSENT_KEY)
        } catch {
            // ignorujemy
        }
        disableAnalytics()
        window.location.reload()
    }
    return (
        <button type="button" onClick={reset}>
            {t('strona.stopka.cookies')}
        </button>
    )
}
