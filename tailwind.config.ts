import type { Config } from 'tailwindcss'

/**
 * T-172: kolory i kształty wersji A. Nazwy klas (`pedro-*`, `brutal-*`) zostały z poprzedniej wersji,
 * bo używa ich panel firmy; grube ramki, limonka i krój nagłówków jak na stronie publicznej.
 */
const config: Config = {
  content: ['./components/**/*.{js,ts,jsx,tsx,mdx}', './app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'pedro-purple': '#6C5CE7',
        'pedro-lime': '#CCFF00',
        // komunikaty błędów: ciemniejszy niż dawny róż, czytelny na białym (WCAG AA)
        'pedro-pink': '#C4273B',
        'pedro-light': '#F7F9FC',
        'pedro-dark': '#2D3436',
      },
      fontFamily: {
        headline: ['var(--font-dela)', 'var(--font-schibsted)', 'system-ui', 'sans-serif'],
        body: ['var(--font-schibsted)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        h2: ['clamp(1.8rem, 3.8vw, 3rem)', { lineHeight: '1.08' }],
        h3: ['clamp(1.6rem, 2.8vw, 2.25rem)', { lineHeight: '1.08' }],
        body: ['1.0625rem', { lineHeight: '1.55' }],
      },
      borderWidth: { '3': '3px' },
      borderRadius: { card: '16px', button: '12px' },
      scale: { '98': '0.98' },
    },
  },
  plugins: [],
}
export default config
