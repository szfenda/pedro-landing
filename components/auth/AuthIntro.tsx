'use client'

import { bezSierot } from '@/lib/cena'
import { useTranslation } from '@/lib/i18n-context'

/** Lewa kolumna /auth na komputerze: osobne teksty dla klienta i dla firmy (T-137). */
export default function AuthIntro({ businessMode }: { businessMode: boolean }) {
  const { t } = useTranslation()
  const k = businessMode ? 'auth.business' : 'auth.intro'
  return (
    <div>
      <p className="text-[clamp(2.6rem,4.6vw,4.8rem)] font-extrabold leading-[.92] tracking-[-.04em]">{bezSierot(t(`${k}.introTitle`))}</p>
      <p className="mt-6 text-xl max-w-md">{bezSierot(t(`${k}.introText`))}</p>
      <ul className="mt-10 max-w-md">
        {[1, 2, 3].map((n) => (
          <li key={n} className="border-t border-white/30 py-3 font-bold">{t(`${k}.chip${n}`)}</li>
        ))}
      </ul>
    </div>
  )
}
