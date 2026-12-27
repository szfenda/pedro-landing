'use client'

import Link from 'next/link'
import { mascots } from '@/lib/assets'
import { webAppLink, webAppLinkClick } from '@/lib/appLink'
import { useTranslation } from '@/lib/i18n-context'

/** Treść strony 404 (T-163). Kod 404 nadaje Next (app/not-found.tsx). */
export default function NotFoundContent() {
    const { t } = useTranslation()
    return (
        <div className="py-8 md:py-16 text-center">
            <img src={mascots.hunting} alt="" width={540} height={480} className="mx-auto w-48 md:w-64 h-auto" />
            <p className="mt-6 font-bold text-pedro-purple">404</p>
            <h1 className="mt-1 text-h3 md:text-h2 text-pedro-dark leading-tight">{t('notFound.title')}</h1>
            <p className="mt-3 mx-auto max-w-xl text-gray-700 text-balance">{t('notFound.text')}</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-6 justify-center items-center">
                <Link href="/promocje/" className="btn-brutal btn-brutal-lime px-6 py-3">
                    {t('notFound.promos')} →
                </Link>
                <a
                    href={webAppLink('not_found')}
                    onClick={webAppLinkClick('not_found', '/')}
                    className="font-bold text-pedro-dark underline hover:text-pedro-purple"
                >
                    {t('notFound.app')}
                </a>
            </div>
        </div>
    )
}
