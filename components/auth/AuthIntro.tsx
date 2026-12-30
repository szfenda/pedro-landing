'use client'

import { bezSierot } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'

/** Lewa kolumna /auth na komputerze: osobne teksty dla klienta i dla firmy (T-137). */
export default function AuthIntro({ businessMode }: { businessMode: boolean }) {
  const { t } = useTranslation()
  const k = businessMode ? 'auth.business' : 'auth.intro'
  return (
    <div>
      <img src="/assets/a/kciuk.webp" alt="" width={560} height={574} className="mb-6 h-auto w-[clamp(120px,24vh,230px)]" />
      <p className="font-headline uppercase text-[clamp(2rem,3.5vw,3.5rem)] leading-[1.02] [text-shadow:4px_4px_0_#2D3436]">{bezSierot(t(`${k}.introTitle`))}</p>
      <p className="mt-6 text-xl max-w-md">{bezSierot(t(`${k}.introText`))}</p>
      <ul className="mt-6 flex flex-wrap gap-2.5">
        {[1, 2, 3].map((n) => (
          <li key={n} className="rounded-full border-3 border-pedro-dark bg-pedro-lime px-4 py-2 font-bold text-pedro-dark">{t(`${k}.chip${n}`)}</li>
        ))}
      </ul>
    </div>
  )
}
