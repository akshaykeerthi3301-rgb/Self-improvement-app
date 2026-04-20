import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Bespoke luxury accents
        'premium-glass': 'rgba(255, 255, 255, 0.75)',
        'premium-border': 'rgba(255, 255, 255, 0.5)',
      },
      boxShadow: {
        'luxury': '0 10px 40px -10px rgba(0,0,0,0.05), 0 1px 3px rgba(0,0,0,0.01)',
        'luxury-hover': '0 20px 40px -10px rgba(0,0,0,0.1), 0 4px 6px rgba(0,0,0,0.02)',
        'glass-inset': 'inset 0 1px 1px rgba(255, 255, 255, 0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.05)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
        'squircle': '2.5rem',
      },
      borderWidth: {
        '1.5': '1.5px',
        '3': '3px',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out both',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'confetti-pop': 'confetti-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'wiggle': 'wiggle 0.5s ease-in-out',
        'ring': 'ring 1s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
