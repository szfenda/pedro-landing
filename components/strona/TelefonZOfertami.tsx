import T from './T'
import { bezSierot } from '@/lib/cena'
import { promoUrl } from '@/lib/publicPromos'

export interface OfertaTelefonu {
    id: string
    teraz: string
    bylo: string
    tytul: string
    firma: string
}

/**
 * Szop z telefonem, a na ekranie prawdziwe oferty z ceną przed i po (T-163, T-172).
 * Wymiary w `cqw`, więc karty skalują się z rysunkiem 831×1080; style: strona.css → `.telefon`.
 */
export default function TelefonZOfertami({ oferty }: { oferty: OfertaTelefonu[] }) {
    if (!oferty.length) {
        return <img className="szop-sam" src="/assets/a/kciuk.webp" alt="" width={560} height={574} fetchPriority="high" />
    }
    return (
        <div className="telefon">
            <img
                src="/assets/a/telefon-480.webp"
                srcSet="/assets/a/telefon-480.webp 480w, /assets/a/telefon-831.webp 831w"
                sizes="(max-width: 860px) 300px, 440px"
                alt=""
                width={831}
                height={1080}
                fetchPriority="high"
            />
            <ul className="ekran">
                {oferty.slice(0, 3).map((o) => (
                    <li key={o.id}>
                        <a href={promoUrl(o.id)}>
                            <span className="c"><b>{bezSierot(o.teraz)}</b> <small><T k="strona.mapa.zamiast" /> <s>{bezSierot(o.bylo)}</s></small></span>
                            <strong>{bezSierot(o.tytul)}</strong>
                            <em>{o.firma}</em>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    )
}
