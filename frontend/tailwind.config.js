/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // True OLED black base, near-black raised surfaces, hairline borders.
        void: {
          DEFAULT: '#000000',
          raised: '#070708',
          panel: '#0B0B0D',
          line: '#1A1A1F',
          hair: '#141417',
        },
        // The single luminous crisis accent. No second color.
        crisis: {
          DEFAULT: '#f43f5e',
          soft: '#fb7185',
          deep: '#9f1239',
          ember: '#e11d48',
        },
        chalk: {
          DEFAULT: '#F5F5F7',
          dim: '#9A9AA4',
          faint: '#5E5E68',
          ghost: '#37373E',
        },
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', 'system-ui', 'sans-serif'],
        body: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        bloom: '0 0 50px -6px rgba(244, 63, 94, 0.55)',
        'bloom-sm': '0 0 24px -4px rgba(244, 63, 94, 0.5)',
        'bloom-lg': '0 0 90px -10px rgba(244, 63, 94, 0.6)',
        panel: '0 30px 80px -40px rgba(0, 0, 0, 0.9)',
      },
      keyframes: {
        'bloom-pulse': {
          '0%, 100%': { opacity: '0.5', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.06)' },
        },
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        flash: {
          '0%': { opacity: '0' },
          '15%': { opacity: '0.9' },
          '100%': { opacity: '0' },
        },
      },
      animation: {
        'bloom-pulse': 'bloom-pulse 3.6s ease-in-out infinite',
        'rise-in': 'rise-in 0.5s ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
        'spin-slow': 'spin-slow 2.4s linear infinite',
        flash: 'flash 1.1s ease-out both',
      },
    },
  },
  plugins: [],
};
