'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import KafelOferty from './KafelOferty'
import { TLiczba } from './T'
import { useTranslation } from '@/lib/i18n-context'
import { bezSierot, type OfertaKarty } from '@/lib/cena'
import { promoUrl } from '@/lib/publicPromos'

export interface GrupaOkazji {
    id: string
    liczba: number
    oferty: OfertaKarty[]
}

/** Blok trwającej okazji: pomysły (grupy) i przesuwane oferty. */
export default function BlokOkazji({ id, strona, liczba, grupy }: { id: string; strona: string; liczba: number; grupy: GrupaOkazji[] }) {
    const [ktora, setKtora] = useState(0)
    const szyna = useRef<HTMLDivElement>(null)
    const { t } = useTranslation()
    const grupa = grupy[ktora] ?? grupy[0]
    const przesun = (kierunek: number) =>
        szyna.current?.scrollBy({
            left: kierunek * szyna.current.clientWidth * 0.75,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        })
    if (!grupa) return null
    return (
        <section className="okazja" id="okazja">
            <div className="szer">
                <div className="siatka">
                    <h2>{t('strona.okazja.pomysl')}</h2>
                    <p className="tekst">
                        <b>{t(`okazje.${id}.termin`)}</b>
                        <TLiczba k="strona.oferty" n={liczba} />. {bezSierot(t('strona.okazja.dochodza'))}
                    </p>
                </div>
                <div className="zakladki" role="group" aria-label={t('strona.okazja.pomysly')}>
                    {grupy.map((g, i) => (
                        <button
                            key={g.id}
                            type="button"
                            aria-pressed={g === grupa}
                            onClick={() => {
                                setKtora(i)
                                szyna.current?.scrollTo({ left: 0 })
                            }}
                        >
                            {t(`okazje.${id}.sekcje.${g.id}`)}
                            <span>{g.liczba}</span>
                        </button>
                    ))}
                </div>
                <div className="szyna" ref={szyna} tabIndex={0} role="group" aria-label={t('strona.okazja.oferty')}>
                    {grupa.oferty.map((o) => (
                        <KafelOferty key={grupa.id + o.id} o={o} href={promoUrl(o.id)} />
                    ))}
                </div>
                <div className="dol">
                    <Link className="przycisk limonkowy" href={strona}>
                        {t('strona.okazja.lista')}: {t(`okazje.${id}.nazwa`)}
                    </Link>
                    <div className="strzalki">
                        {[-1, 1].map((k) => (
                            <button key={k} type="button" onClick={() => przesun(k)} aria-label={t(k < 0 ? 'strona.okazja.poprzednie' : 'strona.okazja.nastepne')}>
                                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d={k < 0 ? 'M12 4 6 10l6 6' : 'm8 4 6 6-6 6'} />
                                </svg>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
