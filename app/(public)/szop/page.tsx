import type { Metadata } from 'next'
import Image from 'next/image'
import { SeoShell } from '@/components/promos/SeoPromoPage'
import UtmLink from '@/components/promos/UtmLink'
import { bezSierot } from '@/lib/cena'
import { WEB_APP_URL } from '@/lib/publicPromos'
import { getSeoData, seoMetadata } from '@/lib/seoPromos'
import { pickStolenPrices } from '@/lib/season'

// T-161: strona dla ludzi z filmów „Szop kradnie ceny”. Oferty z tej samej kopii co /promocje/.
export const revalidate = 172800 // T-089: zapas 48 h; odświeża cron (dane rano, strony po północy)

export const metadata: Metadata = seoMetadata(
    '/szop/',
    'Poszukiwany szop, kradnie ceny | PEDRO',
    'Szop Pedro kradnie wysokie ceny w Trójmieście i zostawia niższe. Historia jest żartem, promocje lokalnych firm są prawdziwe.',
    'szop'
)

/** Szop realistyczny, bo tu prowadzą filmy. Zmiana na rysunkowego: src '/assets/a/kciuk.webp'. */
const SZOP = { src: '/assets/images/szop/szop.webp', alt: 'Szop Pedro w fioletowej bluzie z kapturem' }

const UTM = 'utm_source=landing&utm_medium=szop&utm_campaign=szop-kradnie-ceny'

export default async function SzopPage() {
    const data = await getSeoData()
    const stolen = pickStolenPrices(data?.promos ?? [])

    return (
        <SeoShell>
            <section className="szop-gora">
                <div>
                    <h1>
                        Poszukiwany szop <span>kradnie ceny</span>
                    </h1>
                    <p>
                        {bezSierot('Znaki szczególne: fioletowa bluza z kapturem. Zabiera wysokie ceny w Gdańsku, Gdyni i Sopocie, a zostawia niższe.')}
                    </p>
                    <UtmLink href={`${WEB_APP_URL}/?${UTM}`} className="przycisk limonkowy">
                        Zobacz cały łup
                    </UtmLink>
                    <p className="male">
                        {bezSierot('Historia o szopie to żart. Oferty są prawdziwe: to promocje lokalnych firm zebrane przez PEDRO. Działa w przeglądarce, za darmo i bez konta.')}
                    </p>
                </div>
                <figure>
                    <Image src={SZOP.src} alt={SZOP.alt} fill priority sizes="(max-width: 760px) 100vw, 50vw" />
                </figure>
            </section>

            {stolen.length > 0 && (
                <section className="sekcja">
                    <h2>Ceny, które ukradł</h2>
                    <ul className="lup">
                        {stolen.map(({ promo, was, now }) => (
                            <li key={promo.id}>
                                <UtmLink href={`${WEB_APP_URL}/promo/${encodeURIComponent(promo.id)}?${UTM}`}>
                                    <span className="ceny">
                                        <b>{bezSierot(now)}</b>
                                        <span>
                                            zamiast <s>{bezSierot(was)}</s>
                                        </span>
                                    </span>
                                    <span>
                                        <h3>{bezSierot(promo.title)}</h3>
                                        <small>{[promo.businessName, promo.city].filter(Boolean).join(', ')}</small>
                                    </span>
                                </UtmLink>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-6">Warunki i termin każdej oferty sprawdzisz w PEDRO.</p>
                </section>
            )}
        </SeoShell>
    )
}
