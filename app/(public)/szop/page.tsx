import type { Metadata } from 'next'
import Image from 'next/image'
import { SeoShell } from '@/components/promos/SeoPromoPage'
import UtmLink from '@/components/promos/UtmLink'
import { mascots } from '@/lib/assets'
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

const UTM = 'utm_source=landing&utm_medium=szop&utm_campaign=szop-kradnie-ceny'

export default async function SzopPage() {
    const data = await getSeoData()
    const stolen = pickStolenPrices(data?.promos ?? [])

    return (
        <SeoShell>
            <section className="bg-white brutal-border rounded-card shadow-brutal-sm-dark p-5 md:p-10 grid md:grid-cols-2 gap-6 items-center">
                <div className="text-center md:text-left">
                    <h1 className="text-pedro-dark leading-tight">
                        <span className="block text-[1.75rem] sm:text-4xl lg:text-5xl">Poszukiwany szop</span>
                        <span className="inline-block mt-2 bg-pedro-lime px-3 py-1 text-2xl sm:text-3xl">kradnie ceny</span>
                    </h1>
                    <p className="mt-4 text-gray-700">
                        Znaki szczególne: fioletowa czapka i bluza z kapturem. Zabiera wysokie ceny w Gdańsku, Gdyni i Sopocie, a zostawia
                        niższe.
                    </p>
                    <UtmLink
                        href={`${WEB_APP_URL}/?${UTM}`}
                        className="btn-brutal btn-brutal-lime inline-block mt-6 px-6 py-4 text-lg font-bold w-full sm:w-auto text-center"
                    >
                        Zobacz cały łup →
                    </UtmLink>
                    <p className="mt-4 text-sm text-gray-600">
                        Historia o szopie to żart. Oferty są prawdziwe: to promocje lokalnych firm zebrane przez PEDRO. Działa w
                        przeglądarce, za darmo i bez konta.
                    </p>
                </div>
                <Image
                    src={mascots.hunting}
                    alt="Szop Pedro w fioletowej czapce ucieka z łupem"
                    width={540}
                    height={480}
                    priority
                    className="mx-auto w-56 md:w-full max-w-md h-auto"
                />
            </section>

            {stolen.length > 0 && (
                <section className="mt-12">
                    <h2 className="text-xl md:text-2xl text-pedro-dark mb-4">Ceny, które ukradł</h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                        {stolen.map(({ promo, was, now }) => (
                            <li key={promo.id}>
                                <UtmLink
                                    href={`${WEB_APP_URL}/promo/${encodeURIComponent(promo.id)}?${UTM}`}
                                    className="flex h-full flex-col bg-white brutal-border rounded-card p-4 shadow-brutal-sm-dark transition-all duration-300 hover:-translate-y-1 hover:shadow-brutal-sm-purple"
                                >
                                    <p className="flex items-baseline gap-3">
                                        <span className="text-2xl font-bold text-pedro-dark">{now}</span>
                                        <span className="text-gray-600">
                                            zamiast <s>{was}</s>
                                        </span>
                                    </p>
                                    <h3 className="mt-2 text-base font-bold text-pedro-dark leading-snug">{promo.title}</h3>
                                    <p className="mt-1 text-sm text-gray-600">
                                        {[promo.businessName, promo.city].filter(Boolean).join(' · ')}
                                    </p>
                                </UtmLink>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-4 text-sm text-gray-600">Warunki i termin każdej oferty sprawdzisz w PEDRO.</p>
                </section>
            )}
        </SeoShell>
    )
}
