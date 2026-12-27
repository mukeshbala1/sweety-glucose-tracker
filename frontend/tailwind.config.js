/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      xs: '320px',
      sm: '480px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
      '4xl': '2560px',
    },
    extend: {
      colors: {
        rosewash: {
          50: '#FFF7F7',
          100: '#FCECEF',
          200: '#FADDE2',
          300: '#F5C6CE',
          400: '#EBA6B2',
        },
        ruby: {
          50: '#FFF0F2',
          100: '#FADCE1',
          200: '#F3B4C0',
          400: '#E0425C',
          500: '#D61F3C',
          600: '#C8102E',
          700: '#AD0E29',
          800: '#8C0F2A',
          900: '#640A1E',
        },
        berry: {
          900: '#33101A',
          700: '#562936',
          500: '#7D4A56',
          400: '#9B6C77',
          200: '#E5C6CD',
        },
        status: {
          target: '#1F7A52',
          targetBg: '#E6F5EE',
          caution: '#B85D19',
          cautionBg: '#FDEEE3',
          high: '#C8102E',
          highBg: '#FCE6EA',
          pending: '#F3CFD6',
          pendingBg: '#FCF0F2',
        },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Manrope Variable"', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'fluid-hero': 'clamp(1.85rem, 1.3rem + 2.2vw, 3.25rem)',
        'fluid-title': 'clamp(1.375rem, 1.15rem + 1vw, 2rem)',
        'fluid-stat': 'clamp(1.75rem, 1.3rem + 1.5vw, 2.75rem)',
        'fluid-body': 'clamp(0.9375rem, 0.9rem + 0.18vw, 1.0625rem)',
      },
      borderRadius: {
        card: '1.5rem', // 24px
        panel: '1.75rem', // 28px
        bubble: '9999px',
      },
      boxShadow: {
        glass:
          '0 18px 42px -18px rgba(140, 15, 42, 0.18), 0 4px 12px -4px rgba(200, 16, 46, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
        'glass-hover':
          '0 22px 48px -18px rgba(140, 15, 42, 0.24), 0 6px 16px -6px rgba(200, 16, 46, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98)',
        'ruby-3d':
          '0 6px 0 #700B21, 0 24px 48px -16px rgba(200, 16, 46, 0.42), inset 0 1px 0 rgba(255, 224, 230, 0.35)',
        'report-3d':
          '0 6px 0 #5C091B, 0 24px 52px -16px rgba(140, 15, 42, 0.48), inset 0 1px 0 rgba(255, 220, 227, 0.25)',
        'btn-primary':
          '0 4px 0 #7A0C24, 0 14px 26px -10px rgba(200, 16, 46, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
        'btn-primary-pressed': '0 1px 0 #7A0C24, 0 6px 12px -6px rgba(200, 16, 46, 0.35)',
        'btn-glass':
          '0 4px 0 rgba(229, 198, 205, 0.85), 0 12px 24px -12px rgba(140, 15, 42, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
        'btn-glass-pressed':
          '0 1px 0 rgba(229, 198, 205, 0.85), 0 4px 10px -6px rgba(140, 15, 42, 0.16)',
        bubble:
          '0 10px 24px -8px rgba(140, 15, 42, 0.2), inset 0 1.5px 0 rgba(255, 255, 255, 0.96), inset 0 -4px 10px rgba(250, 221, 226, 0.55)',
      },
      backgroundImage: {
        'sweety-canvas': 'linear-gradient(145deg, #FFF7F7 0%, #FDEBEF 50%, #FADDE2 100%)',
        'sweety-ruby': 'linear-gradient(155deg, #D61F3C 0%, #C8102E 52%, #8C0F2A 100%)',
        'sweety-report': 'linear-gradient(165deg, #C8102E 0%, #9E0E2A 46%, #8C0F2A 100%)',
      },
      minHeight: {
        touch: '2.75rem', // 44px
      },
      minWidth: {
        touch: '2.75rem', // 44px
      },
      maxWidth: {
        shell: '105rem', // 1680px cap for graceful ultrawide / 2560px+ layout
      },
    },
  },
  plugins: [],
};
