/**
 * Klocki stron „Ferie” i „Walentynki” (T-161) — komponenty serwerowe.
 * Teksty liczą się z danych (`lib/seasonCopy.ts`), żeby nie obiecywać ofert, których już nie ma.
 */
import Link from 'next/link'
import JsonLd from '@/components/seo/JsonLd'
import UtmLink from '@/components/promos/UtmLink'
import { Breadcrumbs, LinkChips, PromoGrid, SeoShell, Stan, SzopCzolo, type Crumb } from '@/components/promos/SeoPromoPage'
import { buildPages, cityLabel, cityLabelEn, seoAppUrl, seoPromoUrl, type SeoData, type SeoPromo } from '@/lib/seoPromos'
import J, { Nazwany } from '@/components/strona/J'
import T from '@/components/strona/T'
import type { Dwa } from '@/lib/jezyk'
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
    title: Dwa
    lead: Dwa[]
    source?: { href: string; label: Dwa }
    count: number
    updatedAt?: string
    campaign: string
}) {
    return (
        <header className="czolo">
            <h1><J {...title} /></h1>
            <div>
                {lead.map((text) => (
                    <p key={text.pl}><J {...text} /></p>
                ))}
                {source && (
                    <p className="stan">
                        <J pl="Źródło terminu:" en="Source of the dates:" />{' '}
                        <a href={source.href} className="underline">
                            <J {...source.label} />
                        </a>
                    </p>
                )}
                {updatedAt && <Stan count={count} updatedAt={updatedAt} />}
                <UtmLink href={seoAppUrl(campaign)} className="przycisk limonkowy">
                    <T k="strona.lista.otworz" />
                </UtmLink>
            </div>
            <SzopCzolo />
        </header>
    )
}

export function SectionNav({ links }: { links: { href: string; label: string; labelEn: string; count: number }[] }) {
    if (links.length < 2) return null
    return (
        <Nazwany jako="ul" nazwa={{ pl: 'Na tej stronie', en: 'On this page' }} className="zetony">
            {links.map((l) => (
                <li key={l.href}>
                    <a href={l.href}>
                        <J pl={l.label} en={l.labelEn} /> <span>{l.count}</span>
                    </a>
                </li>
            ))}
        </Nazwany>
    )
}

export async function SeasonSections({ sections: wszystkie, campaign }: { sections: SeasonSection<SeoPromo>[]; campaign: string }) {
    const sections = await Promise.all(wszystkie.map(async (s) => ({ ...s, promos: await tylkoLekkie(s.promos) })))
    return (
        <>
            {sections.map((s) => (
                <section key={s.id} id={s.id} className="sekcja">
                    <h2 className="srodtytul"><J pl={s.title} en={s.titleEn} /></h2>
                    {s.note && <p className="uwaga"><J pl={s.note} en={s.noteEn ?? s.note} /></p>}
                    <PromoGrid promos={s.promos.slice(0, VISIBLE)} campaign={campaign} seasonal />
                    {s.promos.length > VISIBLE && (
                        <details className="wiecej">
                            <summary><T k="strona.szukaj.wiecej" />: {s.promos.length - VISIBLE}</summary>
                            <PromoGrid promos={s.promos.slice(VISIBLE)} campaign={campaign} seasonal />
                        </details>
                    )}
                </section>
            ))}
        </>
    )
}

/** Miasto bez własnej strony: krótka lista z kotwicą (karty tych ofert są wyżej w sekcjach). */
export function CityList({ id, title, promos, campaign }: { id: string; title: Dwa; promos: SeoPromo[]; campaign: string }) {
    if (!promos.length) return null
    return (
        <section id={id} className="sekcja">
            <h2 className="srodtytul"><J {...title} /></h2>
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
            <h2 className="srodtytul mb-5"><T k="strona.faq.tytul" /></h2>
            {items.map((i) => (
                <details className="pytanie" key={i.question} open>
                    <summary><J pl={i.question} en={i.questionEn} /></summary>
                    <p><J pl={i.answer} en={i.answerEn} /></p>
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
                <h1><J pl={`${season.label} w Trójmieście już za nami`} en={`${season.labelEn} in Tricity is over`} /></h1>
                <div>
                    <p>
                        <J
                            pl="Sezon skończył się 14 lutego 2027, więc nie pokazujemy tu już ofert. Aktualne promocje lokalnych firm z Gdańska, Gdyni, Sopotu i okolic znajdziesz poniżej."
                            en="The season ended on 14 February 2027, so we no longer show offers here. Current deals from local businesses in Gdańsk, Gdynia, Sopot and nearby are below."
                        />
                    </p>
                    <Link href="/promocje/" className="przycisk">
                        <J pl="Zobacz aktualne promocje" en="See current deals" />
                    </Link>
                </div>
            </header>
            {pages && (
                <>
                    <LinkChips
                        title={{ pl: 'Promocje w miastach', en: 'Deals by city' }}
                        links={pages.cities.map((c) => ({ path: c.path, label: cityLabel(c.city), labelEn: cityLabelEn(c.city), count: c.count }))}
                    />
                    <LinkChips title={{ pl: 'Okazje', en: 'Occasions' }} links={pages.occasions} />
                </>
            )}
        </SeoShell>
    )
}
