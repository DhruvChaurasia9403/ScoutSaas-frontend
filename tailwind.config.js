/** @type {import('tailwindcss').Config} */
//
// Veloraa / ScoutSaaS design system — "Obsidian Iris".
// Color psychology for a high-trust enterprise SaaS:
//   • Deep obsidian-navy base  → focus, premium, "serious software"
//   • Iris/indigo primary      → trust + intelligence (the action color)
//   • Amber/gold secondary     → value & scarcity (reserved for CREDITS)
//   • Emerald success          → growth, "money won"
//   • Cyan accent              → energy/AI highlights
// Semantic token NAMES are kept stable (Material-style) so the whole app re-themes
// from this one file; values are all new.
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // ── Base surfaces ──────────────────────────────────────────────
        background: "#060912",
        "on-background": "#E9EDFB",
        surface: "#060912",
        "surface-dim": "#04060D",
        "surface-bright": "#1B2440",
        "surface-container-lowest": "#03050B",
        "surface-container-low": "#0A0E1C",
        "surface-container": "#0E1426",
        "surface-container-high": "#141C33",
        "surface-container-highest": "#1B2440",
        "surface-variant": "#1B2440",
        "inverse-surface": "#E9EDFB",
        "inverse-on-surface": "#0E1426",
        "on-surface": "#E9EDFB",
        "on-surface-variant": "#B6BEDA",
        outline: "#6B748F",
        "outline-variant": "#283150",

        // ── Primary: Iris / Indigo (trust, action) ─────────────────────
        primary: "#A6A8FF",
        "primary-container": "#6366F1",
        "primary-fixed": "#C9CAFF",
        "primary-fixed-dim": "#A6A8FF",
        "inverse-primary": "#4F46E5",
        "on-primary": "#0A0930",
        "on-primary-container": "#ECEDFF",
        "on-primary-fixed": "#0A0930",
        "on-primary-fixed-variant": "#3A37C9",
        "surface-tint": "#A6A8FF",

        // ── Secondary: Amber / Gold (VALUE — credits) ──────────────────
        secondary: "#FFC65C",
        "secondary-container": "#7A5C12",
        "secondary-fixed": "#FFE2A6",
        "secondary-fixed-dim": "#FFC65C",
        "on-secondary": "#2A1E00",
        "on-secondary-container": "#FFE2A6",
        "on-secondary-fixed": "#2A1E00",
        "on-secondary-fixed-variant": "#5C4500",

        // ── Tertiary / Accent: Cyan (AI energy) ────────────────────────
        tertiary: "#6FE3F5",
        "tertiary-container": "#0E4A57",
        "tertiary-fixed": "#B5F1FB",
        "tertiary-fixed-dim": "#6FE3F5",
        "on-tertiary": "#00363F",
        "on-tertiary-container": "#B5F1FB",
        "on-tertiary-fixed": "#00363F",
        "on-tertiary-fixed-variant": "#125866",
        accent: "#22D3EE",

        // ── States ─────────────────────────────────────────────────────
        success: "#34D399",
        "success-container": "#0E3B2C",
        warning: "#FBBF24",
        error: "#FF8A8A",
        "error-container": "#5C1316",
        "on-error": "#3A0008",
        "on-error-container": "#FFDAD9",
      },
      borderRadius: {
        DEFAULT: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        full: "9999px",
      },
      spacing: {
        "sidebar-width": "264px",
        gutter: "24px",
        "container-max": "1480px",
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "sans-serif"],
        mono: ["Space Grotesk", "monospace"],
        display: ["Plus Jakarta Sans", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(99,102,241,0.35)",
        "glow-lg": "0 0 48px rgba(99,102,241,0.45)",
        "glow-amber": "0 0 24px rgba(255,198,92,0.35)",
        elevated: "0 40px 80px -24px rgba(0,0,0,0.7)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        slideInRight: {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "pulse-soft": { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.55" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        aurora: {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
      },
      animation: {
        shimmer: "shimmer 2s infinite linear",
        slideInRight: "slideInRight 0.4s cubic-bezier(0.16,1,0.3,1)",
        fadeIn: "fadeIn 0.3s ease-out",
        fadeInUp: "fadeInUp 0.5s cubic-bezier(0.16,1,0.3,1) both",
        floaty: "floaty 6s ease-in-out infinite",
        "pulse-soft": "pulse-soft 2s cubic-bezier(0.4,0,0.6,1) infinite",
        "spin-slow": "spin-slow 1.1s linear infinite",
        aurora: "aurora 14s ease infinite",
      },
    },
  },
  plugins: [],
}
