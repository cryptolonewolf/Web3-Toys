import { colors, fonts, radius, shadow, spacing, outline } from './src/theme.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors,
      fontFamily: fonts,
      borderRadius: radius,
      boxShadow: shadow,
      borderWidth: { 3: outline },
      maxWidth: { page: spacing.page },
      keyframes: {
        wiggle: { '0%,100%': { transform: 'translateY(-4px) rotate(-1.5deg)' }, '50%': { transform: 'translateY(-4px) rotate(1.5deg)' } },
        conveyor: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        bob: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        slidein: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        pop: { from: { transform: 'scale(.9)', opacity: 0 }, to: { transform: 'scale(1)', opacity: 1 } },
      },
      animation: {
        wiggle: 'wiggle .5s ease-in-out infinite',
        conveyor: 'conveyor 60s linear infinite',
        bob: 'bob 2.4s ease-in-out infinite',
        slidein: 'slidein .22s ease-out',
        pop: 'pop .18s ease-out',
      },
    },
  },
  plugins: [],
};
