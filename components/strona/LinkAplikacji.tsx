'use client'

import type { ReactNode } from 'react'
import { webAppLink, webAppLinkClick, type WebAppCtaPlace } from '@/lib/appLink'

/** Przycisk do aplikacji: gość zwykłym linkiem, zalogowany bez ponownego logowania (T-058). */
export default function LinkAplikacji({ miejsce, className, children }: { miejsce: WebAppCtaPlace; className?: string; children: ReactNode }) {
    return (
        <a href={webAppLink(miejsce)} onClick={webAppLinkClick(miejsce)} className={className}>
            {children}
        </a>
    )
}
