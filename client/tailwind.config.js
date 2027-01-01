/** @type {import('tailwindcss').Config} */
// SmartStock design tokens. Three colours: ink (petrol), haldi (accent) and paper (surface).
// gain / loss / warn are reserved for meaning, never decoration. Values live in src/index.css.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

module.exports = {
  darkMode: ["class"],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Anek Latin Variable"', '"IBM Plex Sans Variable"', 'sans-serif'],
      },
      fontSize: {
        // The display role. Body (16-18) and label (12-14) use Tailwind's own steps.
        headline: ['clamp(3rem, 7.4vw, 7rem)', { lineHeight: '0.92', letterSpacing: '-0.035em' }],
        title: ['clamp(2rem, 4vw, 3.5rem)', { lineHeight: '1', letterSpacing: '-0.025em' }],
      },
      colors: {
        ink: {
          50: '#F2F6F5', 100: '#E6EDEC', 200: '#D2DDDC', 300: '#B0C1C1',
          400: token('ink-400'), 500: token('ink-500'),
          600: '#3A545B', 700: '#2A505A', 800: '#1B3E48', 900: '#0D2C35', 950: '#08212A',
        },
        haldi: { DEFAULT: token('haldi'), deep: token('haldi-deep'), soft: token('haldi-soft') },
        mark: token('mark'),
        link: token('link'),
        gain: { 50: '#E7F5EE', 100: '#CDEBDC', 200: '#A3D9C1', 300: '#73D9AE', 400: '#46CF97', 500: '#149E6B', 600: '#0A7850', 700: '#075F40', 800: '#064A33', 900: '#053A28' },
        loss: { 50: '#FDEDEB', 100: '#FAD7D3', 200: '#F4B5AE', 300: '#FFAFA7', 400: '#FF9086', 500: '#DD4A3F', 600: '#BE3429', 700: '#98271F', 800: '#771E18', 900: '#5B1712' },
        warn: { 50: '#FFF6DB', 100: '#FCEBB8', 200: '#F3DB97', 300: '#F4CB68', 400: '#EDB437', 500: '#C98A0E', 600: '#8A5E08', 700: '#724D06', 800: '#5A3D05', 900: '#463004' },
        border: token('border'),
        input: token('border'),
        ring: token('mark'),
        background: token('surface'),
        foreground: token('foreground'),
        card: { DEFAULT: token('surface'), foreground: token('foreground') },
        popover: { DEFAULT: token('surface'), foreground: token('foreground') },
        primary: { DEFAULT: token('link'), foreground: token('surface') },
        secondary: { DEFAULT: token('sunken'), foreground: token('foreground') },
        muted: { DEFAULT: token('sunken'), foreground: token('ink-500') },
        accent: { DEFAULT: token('sunken'), foreground: token('foreground') },
        destructive: { DEFAULT: '#BE3429', foreground: '#FFFFFF' },
      },
      borderRadius: { sm: '2px', DEFAULT: '3px', md: '4px', lg: '6px', xl: '8px', '2xl': '12px' },
      transitionDuration: { DEFAULT: '180ms' },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
