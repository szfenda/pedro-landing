'use client'

import { useTranslation } from '@/lib/i18n-context'

/** Po angielsku uprzedzamy, że same oferty (i aplikacja) są po polsku. */
export default function JezykOfert() {
    const { t, locale } = useTranslation()
    return locale === 'en' ? <p className="jezyk-ofert">{t('strona.jezykOfert')}</p> : null
}
