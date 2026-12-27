/** Dane strukturalne schema.org (T-161). `<` zamienione, żeby tekst z bazy nie zamknął znacznika. */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
    const json = JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
