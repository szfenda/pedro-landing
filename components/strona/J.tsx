'use client'

import type { ReactNode } from 'react'
import { bezSierot } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'
import type { Dwa } from '@/lib/jezyk'

/** Tekst złożony na serwerze (liczby, miasta, nazwy firm): HTML jest po polsku, przełącznik podmienia na angielski. */
export default function J({ pl, en }: Dwa) {
    const { locale } = useTranslation()
    return <>{bezSierot(locale === 'en' ? en : pl)}</>
}

/** Element z nazwą dla czytnika ekranu w obu językach. */
export function Nazwany({ jako: Znacznik, nazwa, className, children }: { jako: 'nav' | 'ul'; nazwa: Dwa; className?: string; children: ReactNode }) {
    const { locale } = useTranslation()
    return <Znacznik aria-label={nazwa[locale]} className={className}>{children}</Znacznik>
}
