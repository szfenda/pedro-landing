/**
 * Klocki stron „Ferie” i „Walentynki” (T-161) — komponenty serwerowe.
 * Teksty liczą się z danych (`lib/seasonCopy.ts`), żeby nie obiecywać ofert, których już nie ma.
 */
import Link from 'next/link'
import JsonLd from '@/components/seo/JsonLd'
import UtmLink from '@/components/promos/UtmLink'
import { Breadcrumbs, LinkChips, PromoGrid, SeoShell, Stan, SzopCzolo, type Crumb } from '@/components/promos/SeoPromoPage'
import { buildPages, cityLabel, seoAppUrl, seoPromoUrl, type SeoData, type SeoPromo } from '@/lib/seoPromos'
import { bezSierot } from '@/lib/cena'
import { tylkoLekkie } from '@/lib/zdjecia'
import type { SeasonDef, SeasonSection } from '@/lib/season'
import type { FaqItem } from '@/lib/seasonCopy'

/** Tyle kart od razu, reszta pod „Pokaż więcej” (jest w HTML, widzi ją też Google). */
const VISIBLE = 8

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
        <header className="czolo">
            <h1>{bezSierot(title)}</h1>
            <div>
                {lead.map((text) => (
                    <p key={text}>{bezSierot(text)}</p>
                ))}
                {source && (
                    <p className="stan">
                        Źródło terminu:{' '}
                        <a href={source.href} className="underline">
                            {source.label}
                        </a>
                    </p>
                )}
                {updatedAt && <Stan count={count} updatedAt={updatedAt} />}
                <UtmLink href={seoAppUrl(campaign)} className="przycisk limonkowy">
                    Otwórz w aplikacji
                </UtmLink>
            </div>
            <SzopCzolo />
        </header>
    )
}

export function SectionNav({ links }: { links: { href: string; label: string; count: number }[] }) {
    if (links.length < 2) return null
    return (
        <ul className="zetony" aria-label="Na tej stronie">
            {links.map((l) => (
                <li key={l.href}>
                    <a href={l.href}>
                        {l.label} <span>{l.count}</span>
                    </a>
                </li>
            ))}
        </ul>
    )
}

export async function SeasonSections({ sections: wszystkie, campaign }: { sections: SeasonSection<SeoPromo>[]; campaign: string }) {
    const sections = await Promise.all(wszystkie.map(async (s) => ({ ...s, promos: await tylkoLekkie(s.promos) })))
    return (
        <>
            {sections.map((s) => (
                <section key={s.id} id={s.id} className="sekcja">
                    <h2 className="srodtytul">{bezSierot(s.title)}</h2>
                    {s.note && <p className="uwaga">{bezSierot(s.note)}</p>}
                    <PromoGrid promos={s.promos.slice(0, VISIBLE)} campaign={campaign} seasonal />
                    {s.promos.length > VISIBLE && (
                        <details className="wiecej">
                            <summary>Pokaż więcej: {s.promos.length - VISIBLE}</summary>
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
        <section id={id} className="sekcja">
            <h2 className="srodtytul">{bezSierot(title)}</h2>
            <ul className="mt-5 space-y-2">
                {promos.map((p) => (
                    <li key={p.id}>
                        <UtmLink href={seoPromoUrl(p.id, campaign)} className="font-semibold underline underline-offset-4 hover:text-pedro-purple">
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
        <section id="pytania" className="sekcja max-w-3xl">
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
            <h2 className="srodtytul mb-5">Częste pytania</h2>
            {items.map((i) => (
                <details className="pytanie" key={i.question} open>
                    <summary>{bezSierot(i.question)}</summary>
                    <p>{bezSierot(i.answer)}</p>
                </details>
            ))}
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
            <header className="czolo">
                <h1>{season.label} w Trójmieście już za nami</h1>
                <div>
                    <p>
                        Sezon skończył się 14 lutego 2027, więc nie pokazujemy tu już ofert. Aktualne promocje lokalnych firm z Gdańska,
                        Gdyni, Sopotu i okolic znajdziesz poniżej.
                    </p>
                    <Link href="/promocje/" className="przycisk">
                        Zobacz aktualne promocje
                    </Link>
                </div>
            </header>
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
