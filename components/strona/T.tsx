'use client'

import { bezSierot } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'

/** Tekst z messages/*.json w komponencie serwerowym: HTML jest po polsku, przełącznik podmienia na angielski. */
export default function T({ k, p }: { k: string; p?: Record<string, string | number> }) {
    const { t } = useTranslation()
    return <>{bezSierot(t(k, p))}</>
}

/** Liczebnik: `k.one` / `k.few` / `k.many`. */
export function TLiczba({ k, n }: { k: string; n: number }) {
    const { t, locale } = useTranslation()
    const d = n % 10
    const s = n % 100
    const forma = n === 1 ? 'one' : locale === 'pl' && d >= 2 && d <= 4 && (s < 12 || s > 14) ? 'few' : 'many'
    return <>{bezSierot(t(`${k}.${forma}`, { count: n }))}</>
}
