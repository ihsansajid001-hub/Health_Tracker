import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // The app has one dark theme. Colours are named by what they are for.
      colors: {
        night:   '#000000', // page background
        surface: '#141414', // cards
        raised:  '#212121', // boxes and inputs inside cards
        line:    '#303030', // borders
        ink:     '#FFFFFF', // main text
        muted:   '#B3B3B3', // secondary text
        faint:   '#8F8F8F', // small hints
        brand: {
          DEFAULT: '#FDE800',
          dark:    '#E3D000',
          pale:    '#FFF27A',
        },
        flame: '#F44416',
        warn:  '#FF9F43',
      },
      fontFamily: {
        sans:    ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
      },
      // Every "transition" class uses the same slow-ending curve.
      transitionDuration: { DEFAULT: '300ms' },
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
}
export default config
