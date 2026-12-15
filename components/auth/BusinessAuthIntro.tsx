'use client'

import { mascots } from '@/lib/assets'
import { useTranslation } from '@/lib/i18n-context'

/** T-137: lewa kolumna /auth dla firm (desktop) — zamiast tekstów dla klienta. */
export default function BusinessAuthIntro() {
  const { t } = useTranslation()
  const chips = [t('auth.business.chip1'), t('auth.business.chip2'), t('auth.business.chip3')]

  return (
    <>
      <h1 className="font-headline text-4xl xl:text-5xl font-bold mb-6 text-shadow-lg">
        {t('auth.business.introTitle')}
      </h1>
      <p className="text-lg mb-8 opacity-90">{t('auth.business.introText')}</p>

      <div className="flex flex-wrap gap-3 justify-center mb-8">
        {chips.map((chip) => (
          <span
            key={chip}
            className="px-4 py-2 bg-pedro-lime text-pedro-dark rounded-button font-bold text-sm"
          >
            {chip}
          </span>
        ))}
      </div>

      <div className="animate-float">
        <img
          src={mascots.thumbsUp}
          alt="Pedro thumbs up"
          width={200}
          height={200}
          className="mx-auto opacity-90"
        />
      </div>
    </>
  )
}
