'use client'

import { useEffect, useState, type ReactNode } from 'react'

/** Przyklejony przycisk na telefonie: dopiero po zjechaniu z pierwszego ekranu, żeby nie powtarzał nagłówka (T-172). */
export default function DolnyPasek({ children }: { children: ReactNode }) {
    const [widac, setWidac] = useState(false)
    useEffect(() => {
        const sprawdz = () => setWidac(window.scrollY > window.innerHeight * 0.7)
        sprawdz()
        window.addEventListener('scroll', sprawdz, { passive: true })
        return () => window.removeEventListener('scroll', sprawdz)
    }, [])
    return <div className="dolny" hidden={!widac}>{children}</div>
}
