'use client'

import { useEffect, useState, type AnchorHTMLAttributes } from 'react'
import { forwardUtm } from '@/lib/season'

/**
 * T-161: link do aplikacji, który przejmuje `utm_*` z adresu strony (widać, który film przyprowadził).
 * Strona jest statyczna, więc parametry czytamy w przeglądarce; bez JS zostaje link domyślny.
 */
export default function UtmLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    const [target, setTarget] = useState(href)
    useEffect(() => setTarget(forwardUtm(href, window.location.search)), [href])
    return <a {...rest} href={target} />
}
