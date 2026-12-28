import type { Metadata } from 'next'
import Link from 'next/link'
import { SeoShell } from '@/components/promos/SeoPromoPage'
import FormularzKontaktu from '@/components/strona/FormularzKontaktu'
import T from '@/components/strona/T'
import { seoMetadata } from '@/lib/seoPromos'

// T-165: formularz przeniesiony ze strony głównej
export const metadata: Metadata = seoMetadata(
    '/kontakt/',
    'Kontakt | PEDRO',
    'Napisz do PEDRO: pytanie, błąd w ofercie albo współpraca. Formularz i adres e-mail kontakt@pedro.app.'
)

export default function KontaktPage() {
    return (
        <SeoShell>
            <div className="kontakt pt-4 md:pt-10">
                <div className="obok">
                    <h1><T k="strona.kontakt.tytul" /></h1>
                    <p className="text-lg"><T k="strona.kontakt.opis" /></p>
                    <p>
                        <T k="strona.kontakt.email" /> <a className="odsylacz" href="mailto:kontakt@pedro.app">kontakt@pedro.app</a>
                        <br />
                        <T k="strona.kontakt.firma" /> <Link className="odsylacz" href="/zglos/"><T k="strona.kontakt.firmaLink" /></Link>
                    </p>
                </div>
                <FormularzKontaktu />
            </div>
        </SeoShell>
    )
}
