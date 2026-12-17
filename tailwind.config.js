/** @type {import('tailwindcss').Config} */
// Colors read the CSS variables in src/index.css, the single source of the palette.
const hsl = (name) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', 'ui-rounded', 'system-ui', 'sans-serif'],
        sans: ['"Nunito"', 'ui-rounded', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        'pink-piece': 'var(--pink-piece)',
        'yellow-piece': 'var(--yellow-piece)',
        'orange-piece': 'var(--orange-piece)',
        'purple-piece': 'var(--purple-piece)',
        background: hsl('background'),
        foreground: hsl('foreground'),
        card: {
          DEFAULT: hsl('card'),
          foreground: hsl('card-foreground'),
        },
        popover: {
          DEFAULT: hsl('popover'),
          foreground: hsl('popover-foreground'),
        },
        primary: {
          DEFAULT: hsl('primary'),
          foreground: hsl('primary-foreground'),
          edge: hsl('primary-edge'),
        },
        secondary: {
          DEFAULT: hsl('secondary'),
          foreground: hsl('secondary-foreground'),
        },
        muted: {
          DEFAULT: hsl('muted'),
          foreground: hsl('muted-foreground'),
        },
        accent: {
          DEFAULT: hsl('accent'),
          foreground: hsl('accent-foreground'),
        },
        destructive: {
          DEFAULT: hsl('destructive'),
          foreground: hsl('destructive-foreground'),
          edge: hsl('destructive-edge'),
        },
        edge: hsl('edge'),
        border: hsl('border'),
        input: hsl('input'),
        ring: hsl('ring'),
      },
    },
  },
  plugins: [],
}
