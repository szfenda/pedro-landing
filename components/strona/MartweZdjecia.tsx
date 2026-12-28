'use client'

import { useEffect } from 'react'

/** Gdy zdjęcie firmy nie działa, karta zamienia się w kafelek z ceną (klasa `bez`). */
export default function MartweZdjecia() {
    useEffect(() => {
        const usun = (img: HTMLImageElement) => {
            img.closest('.kafel')?.classList.add('bez')
            img.style.display = 'none'
        }
        const blad = (e: Event) => {
            const el = e.target
            if (el instanceof HTMLImageElement && el.dataset.foto !== undefined) usun(el)
        }
        document.addEventListener('error', blad, true)
        // zdjęcia, które zdążyły się nie wczytać przed startem skryptu
        document.querySelectorAll<HTMLImageElement>('img[data-foto]').forEach((img) => {
            if (img.complete && img.naturalWidth === 0 && img.currentSrc) usun(img)
        })
        return () => document.removeEventListener('error', blad, true)
    }, [])
    return null
}
