'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useAuth } from '@/lib/auth-context'

/**
 * „Dodaj swoją firmę” (T-137): gość zakłada konto firmy, a zalogowany idzie przez resolver,
 * więc właściciel z firmą trafia do swojego panelu, nie do nowego formularza.
 */
export default function LinkFirmy({ className, children }: { className?: string; children: ReactNode }) {
    const { user } = useAuth()
    return (
        <Link href={user ? '/resolver/?next=/register-business' : '/auth/?redirect=/register-business'} className={className} prefetch={false}>
            {children}
        </Link>
    )
}
