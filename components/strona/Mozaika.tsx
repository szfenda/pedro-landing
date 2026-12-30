'use client'

import { useState } from 'react'
import Link from 'next/link'
import JezykOfert from './JezykOfert'
import KafelOferty from './KafelOferty'
import { useTranslation } from '@/lib/i18n-context'
import { promoUrl } from '@/lib/publicPromos'
import type { OfertaKarty } from '@/lib/cena'

export interface MiastoMozaiki {
    /** '' = całe Trójmiasto */
    slug: string
    liczba: number
    oferty: OfertaKarty[]
}

/** Oferty na górze strony głównej z wyborem miasta. Pierwsza lista jest w HTML, reszta po kliknięciu. */
export default function Mozaika({ miasta }: { miasta: MiastoMozaiki[] }) {
    const [miasto, setMiasto] = useState('')
    const { t } = useTranslation()
    const lista = miasta.find((m) => m.slug === miasto) ?? miasta[0]
    return (
        <>
            <div className="glowka">
                <h2>{t('strona.start.naDzis')}</h2>
                <div className="miasta-filtr" role="group" aria-label={t('strona.start.miasto')}>
                    {miasta.map((m) => (
                        <button key={m.slug} type="button" aria-pressed={m === lista} onClick={() => setMiasto(m.slug)}>
                            {t(m.slug ? `strona.miasta.${m.slug}` : 'strona.start.wszedzie')}
                            <span>{m.liczba}</span>
                        </button>
                    ))}
                </div>
            </div>
            <JezykOfert />
            <div className="karty rzad" aria-live="polite">
                {lista.oferty.map((o) => (
                    <KafelOferty
                        key={`${lista.slug}${o.id}`}
                        o={o}
                        href={promoUrl(o.id)}
                        pozniej
                    />
                ))}
            </div>
            <p className="dalej">
                <Link className="przycisk limonkowy" href={lista.slug ? `/promocje/${lista.slug}/` : '/promocje/'}>
                    {t('strona.start.reszta', { gdzie: t(`strona.miasta.${lista.slug}`), liczba: lista.liczba })}
                </Link>
            </p>
        </>
    )
}
