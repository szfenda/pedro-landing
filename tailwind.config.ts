import type { Config } from 'tailwindcss'

/**
 * T-165: kolory i kształty nowej strony. Nazwy klas (`pedro-*`, `brutal-*`) zostały z poprzedniej wersji,
 * bo używa ich panel firmy; zmienił się tylko wygląd: cienkie linie, bez twardych cieni.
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
        'pedro-light': '#F5F4FC',
        'pedro-dark': '#1B1433',
      },
      fontFamily: {
        headline: ['var(--font-schibsted)', 'system-ui', 'sans-serif'],
        body: ['var(--font-schibsted)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        h2: ['clamp(2rem, 4.4vw, 3.5rem)', { lineHeight: '1' }],
        h3: ['clamp(1.6rem, 2.8vw, 2.25rem)', { lineHeight: '1.08' }],
        body: ['1.0625rem', { lineHeight: '1.55' }],
      },
      borderWidth: { '3': '1px' },
      borderRadius: { card: '4px', button: '3px' },
      scale: { '98': '0.98' },
    },
  },
  plugins: [],
}
export default config
