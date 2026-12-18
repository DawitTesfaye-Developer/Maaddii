/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#FFF5F5',
          100: '#FED7D7',
          200: '#FEB2B2',
          300: '#FC8181',
          400: '#F56565',
          500: '#E53E3E',   // primary — CTAs, brand
          600: '#C53030',   // hover state
          700: '#9B2C2C',   // pressed
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft:   '0 1px 3px rgba(15,23,42,0.04), 0 4px 16px -4px rgba(15,23,42,0.06)',
        float:  '0 8px 32px -8px rgba(15,23,42,0.12), 0 2px 6px rgba(15,23,42,0.04)',
        brand:  '0 8px 24px -6px rgba(229,62,62,0.35)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      fontSize: {
        // 7-step scale — no in-between values allowed
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],     // 11px
        'xs':  ['0.75rem',   { lineHeight: '1.125rem' }], // 12px
        'sm':  ['0.8125rem', { lineHeight: '1.25rem' }],  // 13px
        'base':['0.875rem',  { lineHeight: '1.375rem' }], // 14px
        'lg':  ['1.0625rem', { lineHeight: '1.5rem' }],   // 17px
        'xl':  ['1.25rem',   { lineHeight: '1.75rem' }],  // 20px
        '2xl': ['1.5rem',    { lineHeight: '2rem' }],     // 24px
        '3xl': ['1.875rem',  { lineHeight: '2.25rem' }],  // 30px
      },
    },
  },
  plugins: [],
};