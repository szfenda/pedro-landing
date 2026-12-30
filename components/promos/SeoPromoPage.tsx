/**
 * Wspólny układ stron SEO /promocje/… (T-079, wygląd T-165) — komponent serwerowy.
 * Karta: zdjęcie (link do firmy), tytuł, firma, rabat, dzielnica, ważność. Bez adresu, współrzędnych, opisu i źródła.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import JsonLd from '@/components/seo/JsonLd'
import UtmLink from '@/components/promos/UtmLink'
import KafelOferty from '@/components/strona/KafelOferty'
import JezykOfert from '@/components/strona/JezykOfert'
import MartweZdjecia from '@/components/strona/MartweZdjecia'
import { bezSierot, naKarte } from '@/lib/cena'
import { SITE_URL, formatUpdated, promoWord, seoAppUrl, seoPromoUrl, type PageLink, type SeoPromo } from '@/lib/seoPromos'

export interface Crumb {
    label: string
    href?: string
}

export function SeoShell({ children }: { children: ReactNode }) {
    return (
        <>
            <MartweZdjecia />
            <Navigation />
            <main className="strona">
                <div className="szer podstrona">
                    <JezykOfert />
                    {children}
                </div>
            </main>
            <Footer />
        </>
    )
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
    return (
        <nav aria-label="Ścieżka" className="okruszki">
            <JsonLd
                data={{
                    '@type': 'BreadcrumbList',
                    itemListElement: items.map((c, i) => ({
                        '@type': 'ListItem',
                        position: i + 1,
                        name: c.label,
                        ...(c.href ? { item: `${SITE_URL}${c.href}` } : {}),
                    })),
                }}
            />
            <ol>
                {items.map((c, i) => (
                    <li key={i}>
                        {i > 0 && <span aria-hidden="true">/ </span>}
                        {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                    </li>
                ))}
            </ol>
        </nav>
    )
}

/** Szop w fioletowym pasie tytułu, tylko na szerokim ekranie (na telefonie się nie pobiera). */
export function SzopCzolo() {
    return <img className="szop-czolo" src="/assets/a/biegnie.webp" alt="" width={560} height={489} loading="lazy" />
}

export function Stan({ count, updatedAt }: { count: number; updatedAt: string }) {
    return (
        <p className="stan">
            <strong>
                {count} {promoWord(count)}
            </strong>{' '}
            · zaktualizowano {formatUpdated(updatedAt)}
        </p>
    )
}

export function SeoHeader({
    title,
    intro,
    count,
    updatedAt,
    campaign,
    kategoria,
}: {
    title: string
    intro: string
    count: number
    updatedAt: string
    campaign: string
    /** id kategorii: aplikacja otwiera się od razu na niej */
    kategoria?: string
}) {
    return (
        <header className="czolo">
            <h1>{bezSierot(title)}</h1>
            <div>
                <p>{bezSierot(intro)}</p>
                <Stan count={count} updatedAt={updatedAt} />
                <a href={seoAppUrl(campaign, kategoria)} className="przycisk limonkowy">
                    Otwórz w aplikacji
                </a>
            </div>
            <SzopCzolo />
        </header>
    )
}

/** `seasonal` (T-161): tytuły h3 (nad siatką jest h2) i `utm_*` z filmu w linku. */
export function PromoGrid({ promos, campaign, seasonal = false }: { promos: SeoPromo[]; campaign: string; seasonal?: boolean }) {
    // co szósty kafelek bez zdjęcia na pełnym kolorze, żeby długa lista miała rytm
    const bez = promos.filter((p) => !p.imageUrl)
    const pelne = new Set(bez.filter((_, i) => i % 6 === 1).map((p) => p.id))
    return (
        <ul className="karty">
            {promos.map((promo) => (
                <li key={promo.id}>
                    <KafelOferty
                        o={naKarte(promo)}
                        href={seoPromoUrl(promo.id, campaign)}
                        naglowek={seasonal ? 'h3' : 'h2'}
                        link={seasonal ? UtmLink : undefined}
                        pelna={pelne.has(promo.id)}
                        termin
                        pozniej
                    />
                </li>
            ))}
        </ul>
    )
}

/** Kategorie z mniej niż 3 ofertami nie mają własnej strony; bez tej linii suma nie zgadza się z licznikiem miasta. */
export function Pozostale({ razem, kategorie }: { razem: number; kategorie: PageLink[] }) {
    const n = razem - kategorie.reduce((s, k) => s + k.count, 0)
    return n > 0 ? <li className="pozostale">Pozostałe kategorie: {n}</li> : null
}

export function LinkChips({ title, links }: { title: string; links: PageLink[] }) {
    if (!links.length) return null
    return (
        <section className="sekcja">
            <h2 className="srodtytul">{bezSierot(title)}</h2>
            <ul className="zetony mt-5">
                {links.map((l) => (
                    <li key={l.path}>
                        <Link href={l.path}>
                            {l.label} <span>{l.count}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}
