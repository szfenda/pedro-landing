'use client'

import Link from 'next/link'
import { webAppLink, webAppLinkClick } from '@/lib/appLink'
import { bezSierot } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'

/** Treść strony 404 (T-163). Kod 404 nadaje Next (app/not-found.tsx). */
export default function NotFoundContent() {
    const { t } = useTranslation()
    return (
        <div className="nie-ma">
            <div>
            <p className="font-bold">404</p>
            <h1 className="mt-3 max-w-4xl">{bezSierot(t('notFound.title'))}</h1>
            <p className="mt-6 max-w-xl text-lg">{bezSierot(t('notFound.text'))}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <Link href="/promocje/" className="przycisk limonkowy">
                    {t('notFound.promos')}
                </Link>
                <a href={webAppLink('not_found')} onClick={webAppLinkClick('not_found', '/')} className="odsylacz">
                    {t('notFound.app')}
                </a>
            </div>
            </div>
            <img src="/assets/a/biegnie.webp" alt="" width={560} height={489} />
        </div>
    )
}
