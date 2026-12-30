import type { ComponentType, ReactNode } from 'react'
import T from './T'
import ZdjeciePozniej from './ZdjeciePozniej'
import { bezSierot, wartosc, type OfertaKarty } from '@/lib/cena'

type LinkProps = { href: string; className?: string; children?: ReactNode }

/** Karta oferty: zdjęcie z ceną jak metka, a bez zdjęcia obrazem jest sama cena. */
export default function KafelOferty({
    o,
    href,
    duza = false,
    pelna = false,
    pozniej = false,
    termin = false,
    naglowek: Naglowek = 'h3',
    link: Link = 'a' as unknown as ComponentType<LinkProps>,
}: {
    o: OfertaKarty
    href: string
    duza?: boolean
    /** kafelek bez zdjęcia na pełnym kolorze */
    pelna?: boolean
    /** zdjęcie dopiero po wczytaniu strony */
    pozniej?: boolean
    termin?: boolean
    naglowek?: 'h2' | 'h3'
    link?: ComponentType<LinkProps>
}) {
    const v = wartosc(o.rabat)
    const dlugosc = v.duze.length > 16 ? ' dl bdl' : v.duze.length > 8 ? ' dl' : ''
    return (
        <Link href={href} className={`kafel${o.foto ? '' : ' bez'}${duza ? ' duza' : ''}${pelna ? ' pelna' : ''}`}>
            <div className="foto">
                <span className="kat"><T k={`strona.kategorie.${o.kategoria}`} /></span>
                {o.foto && pozniej && <ZdjeciePozniej src={o.foto} />}
                {o.foto && !pozniej && (
                    // zdjęcie z serwera firmy, tylko link (D-042), dlatego bez next/image
                    <img
                        data-foto=""
                        src={o.foto}
                        alt=""
                        decoding="async"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                    />
                )}
                {v.duze && (
                    <div className={`cena${dlugosc}`}>
                        <span>{bezSierot(v.duze).replace('/', '/\u200b')}</span>
                        {v.stara && <s>{bezSierot(v.stara)}</s>}
                    </div>
                )}
            </div>
            <Naglowek className="nazwa">{bezSierot(o.tytul)}</Naglowek>
            <p className="opis">
                {[o.firma, o.miejsce].filter(Boolean).join(', ')}
                {o.karta && <span className="z-karta"><T k="strona.zKarta" p={{ karta: o.karta }} /></span>}
                {o.warunek && <span className="warunek">{bezSierot(o.warunek)}</span>}
                {termin && <span className="block">{o.doKiedy ? <T k="strona.doDnia" p={{ data: o.doKiedy }} /> : <T k="strona.doOdwolania" />}</span>}
            </p>
        </Link>
    )
}
