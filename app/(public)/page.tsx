import type { Metadata } from 'next'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import Hero from '@/components/sections/Hero'
import PromosToday from '@/components/sections/PromosToday'
import About from '@/components/sections/About'
import Features from '@/components/sections/Features'
import B2B from '@/components/sections/B2B'
import FAQ from '@/components/sections/FAQ'
import Download from '@/components/sections/Download'
import Contact from '@/components/sections/Contact'
import ScrollProgress from '@/components/ui/ScrollProgress'
import MobileStickyCTA from '@/components/ui/MobileStickyCTA'
import PromosByCity from '@/components/sections/PromosByCity'
import { pickStolenPrices } from '@/lib/season'
import SeasonBar from '@/components/sections/SeasonBar'
import JsonLd from '@/components/seo/JsonLd'
import { socialLinks } from '@/lib/assets'
import { SITE_URL, getFirmCount, getHomePromoLinks, getPromosToday, getSeoData } from '@/lib/seoPromos'

// T-054/T-089: „Promki na dziś” ze wspólnej kopii (raz na dobę po Weryfikatorze, cron) —
// przeliczenie strony po północy robi cron; 48 h to tylko zapas (= SEO_REVALIDATE_SECONDS)
export const revalidate = 172800

// T-161: reszta metadanych z app/layout.tsx
export const metadata: Metadata = { alternates: { canonical: `${SITE_URL}/` } }

const ORGANIZATION = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'PEDRO',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/android-chrome-512x512.png`,
    sameAs: Object.values(socialLinks),
}
const WEBSITE = {
    '@type': 'WebSite',
    name: 'PEDRO',
    url: `${SITE_URL}/`,
    inLanguage: 'pl',
    publisher: { '@id': ORGANIZATION['@id'] },
}

export default async function Home() {
    // null = błąd odczytu albo 0 promocji → sekcji nie pokazujemy
    const [promosToday, promoLinks, firmCount, data] = await Promise.all([
        getPromosToday(),
        // T-079b: wejście do stron /promocje/ (ta sama kopia, bez nowych odczytów bazy)
        getHomePromoLinks(),
        // T-106: licznik firm w B2B (ta sama kopia; null → licznik ukryty)
        getFirmCount(),
        getSeoData(),
    ])
    // T-163: prawdziwe ceny na ekranie telefonu w pierwszym ekranie (ta sama reguła co /szop/)
    const deals = pickStolenPrices(data?.promos ?? [], 3).map(({ promo, was, now }) => ({
        id: promo.id,
        now,
        was,
        title: promo.title,
        businessName: promo.businessName,
    }))

    return (
        <>
            <JsonLd data={ORGANIZATION} />
            <JsonLd data={WEBSITE} />
            <ScrollProgress />
            <Navigation />
            <main>
                <Hero promoCount={promoLinks?.total ?? null} deals={deals} />
                <SeasonBar className="relative z-10 bg-pedro-lime border-y-3 border-pedro-dark px-4 py-4" />
                {promosToday && <PromosToday data={promosToday} />}
                {promoLinks && <PromosByCity data={promoLinks} />}
                <About />
                <Features />
                <B2B firmCount={firmCount} />
                <FAQ />
                <Download promoCount={promosToday?.total} />
                <Contact />
            </main>
            <Footer />
            <MobileStickyCTA />
        </>
    )
}
