/**
 * Klocki stron „Ferie” i „Walentynki” (T-161) — komponenty serwerowe.
 * Teksty liczą się z danych (`lib/seasonCopy.ts`), żeby nie obiecywać ofert, których już nie ma.
 */
import Link from 'next/link'
import JsonLd from '@/components/seo/JsonLd'
import UtmLink from '@/components/promos/UtmLink'
import { Breadcrumbs, LinkChips, PromoGrid, SeoShell, type Crumb } from '@/components/promos/SeoPromoPage'
import { buildPages, cityLabel, formatUpdated, promoWord, seoAppUrl, seoPromoUrl, type SeoData, type SeoPromo } from '@/lib/seoPromos'
import type { SeasonDef, SeasonSection } from '@/lib/season'
import type { FaqItem } from '@/lib/seasonCopy'

/** Tyle kart od razu, reszta pod „Pokaż więcej” (jest w HTML, widzi ją też Google). */
const VISIBLE = 6

export function SeasonHeader({
    title,
    lead,
    source,
    count,
    updatedAt,
    campaign,
}: {
    title: string
    lead: string[]
    source?: { href: string; label: string }
    count: number
    updatedAt?: string
    campaign: string
}) {
    return (
        <header className="mb-8">
            <h1 className="text-h3 md:text-h2 text-pedro-dark leading-tight">{title}</h1>
            <div className="mt-3 max-w-3xl space-y-2 text-gray-700">
                {lead.map((text) => (
                    <p key={text}>{text}</p>
                ))}
            </div>
            {source && (
                <p className="mt-2 text-sm text-gray-600">
                    Źródło terminu:{' '}
                    <a href={source.href} className="underline hover:text-pedro-purple">
                        {source.label}
                    </a>
                </p>
            )}
            {updatedAt && (
                <p className="text-sm text-gray-600 mt-2">
                    <strong className="text-pedro-dark">
                        {count} {promoWord(count)}
                    </strong>{' '}
                    · zaktualizowano {formatUpdated(updatedAt)}
                </p>
            )}
            <UtmLink href={seoAppUrl(campaign)} className="btn-brutal btn-brutal-lime inline-block mt-5 px-6 py-3 font-bold">
                Otwórz w aplikacji →
            </UtmLink>
        </header>
    )
}

export function SectionNav({ links }: { links: { href: string; label: string; count: number }[] }) {
    if (links.length < 2) return null
    return (
        <ul className="flex flex-wrap gap-2 mb-10" aria-label="Na tej stronie">
            {links.map((l) => (
                <li key={l.href}>
                    <a
                        href={l.href}
                        className="inline-block bg-white brutal-border rounded-full px-4 py-2 text-sm font-medium text-pedro-dark hover:bg-pedro-lime transition-colors"
                    >
                        {l.label} <span className="text-gray-500">({l.count})</span>
                    </a>
                </li>
            ))}
        </ul>
    )
}

export function SeasonSections({ sections, campaign }: { sections: SeasonSection<SeoPromo>[]; campaign: string }) {
    return (
        <>
            {sections.map((s) => (
                <section key={s.id} id={s.id} className="mb-12 scroll-mt-24">
                    <h2 className="text-xl md:text-2xl text-pedro-dark">{s.title}</h2>
                    {s.note && <p className="text-gray-600 mt-1">{s.note}</p>}
                    <div className="mt-4" />
                    <PromoGrid promos={s.promos.slice(0, VISIBLE)} campaign={campaign} seasonal />
                    {s.promos.length > VISIBLE && (
                        <details className="mt-6">
                            <summary className="cursor-pointer font-bold text-pedro-purple mb-6">
                                Pokaż więcej: {s.promos.length - VISIBLE}
                            </summary>
                            <PromoGrid promos={s.promos.slice(VISIBLE)} campaign={campaign} seasonal />
                        </details>
                    )}
                </section>
            ))}
        </>
    )
}

/** Miasto bez własnej strony: krótka lista z kotwicą (karty tych ofert są wyżej w sekcjach). */
export function CityList({ id, title, promos, campaign }: { id: string; title: string; promos: SeoPromo[]; campaign: string }) {
    if (!promos.length) return null
    return (
        <section id={id} className="mb-10 scroll-mt-24">
            <h2 className="text-xl md:text-2xl text-pedro-dark mb-3">{title}</h2>
            <ul className="space-y-2">
                {promos.map((p) => (
                    <li key={p.id} className="text-gray-700">
                        <UtmLink href={seoPromoUrl(p.id, campaign)} className="font-medium text-pedro-dark underline hover:text-pedro-purple">
                            {p.title}
                        </UtmLink>
                        {` · ${p.businessName}`}
                        {p.citySlug === 'okolice' && p.city ? `, ${p.city}` : ''}
                    </li>
                ))}
            </ul>
        </section>
    )
}

/** Ten sam tekst na stronie i w danych FAQPage. */
export function Faq({ items }: { items: FaqItem[] }) {
    if (!items.length) return null
    return (
        <section id="pytania" className="mt-12 scroll-mt-24 max-w-3xl">
            <JsonLd
                data={{
                    '@type': 'FAQPage',
                    mainEntity: items.map((i) => ({
                        '@type': 'Question',
                        name: i.question,
                        acceptedAnswer: { '@type': 'Answer', text: i.answer },
                    })),
                }}
            />
            <h2 className="text-xl md:text-2xl text-pedro-dark mb-4">Częste pytania</h2>
            <dl className="space-y-4">
                {items.map((i) => (
                    <div key={i.question} className="bg-white brutal-border rounded-card p-4">
                        <dt className="font-bold text-pedro-dark">{i.question}</dt>
                        <dd className="mt-1 text-gray-700">{i.answer}</dd>
                    </div>
                ))}
            </dl>
        </section>
    )
}

/** Lista ofert w kolejności ze strony. Bez cen i ocen. */
export function PromoListJsonLd({ name, promos, campaign }: { name: string; promos: SeoPromo[]; campaign: string }) {
    if (!promos.length) return null
    return (
        <JsonLd
            data={{
                '@type': 'ItemList',
                name,
                numberOfItems: promos.length,
                itemListElement: promos.map((p, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    name: p.title,
                    url: seoPromoUrl(p.id, campaign),
                })),
            }}
        />
    )
}

/** Po sezonie: adres działa, zamiast ofert informacja i linki do aktualnych promocji. */
export function SeasonOver({ season, data, crumbs }: { season: SeasonDef; data: SeoData | null; crumbs: Crumb[] }) {
    const pages = data ? buildPages(data) : null
    return (
        <SeoShell>
            <Breadcrumbs items={crumbs} />
            <h1 className="text-h3 md:text-h2 text-pedro-dark leading-tight">{season.label} w Trójmieście już za nami</h1>
            <p className="text-gray-700 mt-3 max-w-3xl">
                Sezon skończył się 14 lutego 2027, więc nie pokazujemy tu już ofert. Aktualne promocje lokalnych firm z Gdańska,
                Gdyni, Sopotu i okolic znajdziesz poniżej.
            </p>
            <Link href="/promocje/" className="btn-brutal btn-brutal-lime inline-block mt-5 px-6 py-3 font-bold">
                Zobacz aktualne promocje →
            </Link>
            {pages && (
                <>
                    <LinkChips
                        title="Promocje w miastach"
                        links={pages.cities.map((c) => ({ path: c.path, label: cityLabel(c.city), count: c.count }))}
                    />
                    <LinkChips title="Okazje" links={pages.occasions} />
                </>
            )}
        </SeoShell>
    )
}
