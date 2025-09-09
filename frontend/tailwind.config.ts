import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './app/**/*.{js,ts,jsx,tsx}',
    './src/**/*.{js,ts,jsx,tsx}',
    './contexts/**/*.{js,ts,jsx,tsx}',
    './hooks/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Профессиональная темная палитра с правильными контрастами (WCAG AA)
        'chat': {
          'bg': '#0f0f0f',           // Основной фон - не чистый черный
          'surface': '#1a1a1a',      // Поверхности с elevation
          'surface-elevated': '#242424', // Поднятые элементы
          'surface-hover': '#2a2a2a', // Hover состояния
          'border': '#333333',       // Границы - контраст 3:1
          'border-subtle': '#262626', // Тонкие границы
        },
        'text': {
          'primary': '#ffffff',      // Основной текст - контраст 21:1
          'secondary': '#b3b3b3',    // Вторичный текст - контраст 4.5:1
          'tertiary': '#808080',     // Третичный текст - контраст 3:1
          'muted': '#666666',        // Приглушенный текст
        },
        'brand': {
          'blue': '#4a9eff',         // Десатурированный синий
          'blue-hover': '#5ba6ff',
          'blue-muted': '#2d5aa0',
          'green': '#4ade80',        // Успех
          'red': '#f87171',          // Ошибки
          'yellow': '#fbbf24',       // Предупреждения
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}

export default config
