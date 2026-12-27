import type { Metadata } from 'next'
import NotFoundContent from '@/components/layout/NotFoundContent'
import { SeoShell } from '@/components/promos/SeoPromoPage'

// T-163: strona 404 w stylu PEDRO zamiast domyślnej angielskiej
export const metadata: Metadata = { title: 'Nie ma takiej strony | PEDRO' }

export default function NotFound() {
    return (
        <SeoShell>
            <NotFoundContent />
        </SeoShell>
    )
}
