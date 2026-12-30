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
export default function Mozaika({ miasta, zDuzym }: { miasta: MiastoMozaiki[]; zDuzym: boolean }) {
    const [miasto, setMiasto] = useState('')
    const { t } = useTranslation()
    const lista = miasta.find((m) => m.slug === miasto) ?? miasta[0]
    let bez = 0
    return (
        <>
            <div className="miasta-filtr" role="group" aria-label={t('strona.start.miasto')}>
                {miasta.map((m) => (
                    <button key={m.slug} type="button" aria-pressed={m === lista} onClick={() => setMiasto(m.slug)}>
                        {t(`strona.miasta.${m.slug}`)}
                        <span>{m.liczba}</span>
                    </button>
                ))}
            </div>
            <h2 className="tylko-czytnik">{t('strona.start.naDzis')}</h2>
            <JezykOfert />
            <div className="mozaika" aria-live="polite">
                {lista.oferty.map((o, i) => (
                    <KafelOferty
                        key={`${lista.slug}${o.id}`}
                        o={o}
                        href={promoUrl(o.id)}
                        duza={i === 0}
                        pilne={i === 0 && lista === miasta[0] && zDuzym}
                        pelna={!o.foto && bez++ % 2 === 0}
                    />
                ))}
            </div>
            <p className="reszta">
                <Link className="przycisk" href={lista.slug ? `/promocje/${lista.slug}/` : '/promocje/'}>
                    {t('strona.start.reszta', { gdzie: t(`strona.miasta.${lista.slug}`), liczba: lista.liczba })}
                </Link>
            </p>
        </>
    )
}
