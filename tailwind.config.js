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
        // LIGHT theme — "Iris on Linen" (matches the v2 landing page). Same Material-style
        // token NAMES so the whole app re-themes from here; values are light now.
        // ── Base surfaces ──────────────────────────────────────────────
        background: "#FAFAF7",
        "on-background": "#141414",
        surface: "#FAFAF7",
        "surface-dim": "#F1EFE9",
        "surface-bright": "#FFFFFF",
        "surface-container-lowest": "#FFFFFF",
        "surface-container-low": "#FFFFFF",
        "surface-container": "#F7F5F0",
        "surface-container-high": "#F1EFE9",
        "surface-container-highest": "#ECE9E1",
        "surface-variant": "#F1EFE9",
        "inverse-surface": "#141414",
        "inverse-on-surface": "#FAFAF7",
        "on-surface": "#141414",
        "on-surface-variant": "#5A5A5A",
        outline: "#9A968C",
        "outline-variant": "#E7E4DC",

        // ── Primary: Iris / Indigo (trust, action) ─────────────────────
        primary: "#4F46E5",
        "primary-container": "#6366F1",
        "primary-fixed": "#4F46E5",
        "primary-fixed-dim": "#6366F1",
        "inverse-primary": "#A6A8FF",
        "on-primary": "#FFFFFF",
        "on-primary-container": "#FFFFFF",
        "on-primary-fixed": "#FFFFFF",
        "on-primary-fixed-variant": "#ECEDFF",
        "surface-tint": "#4F46E5",

        // ── Secondary: Amber / Gold (VALUE — credits) ──────────────────
        secondary: "#B45309",
        "secondary-container": "#FEF3C7",
        "secondary-fixed": "#92400E",
        "secondary-fixed-dim": "#B45309",
        "on-secondary": "#FFFFFF",
        "on-secondary-container": "#92400E",
        "on-secondary-fixed": "#FFFFFF",
        "on-secondary-fixed-variant": "#92400E",

        // ── Tertiary / Accent: Cyan (AI energy) ────────────────────────
        tertiary: "#0891B2",
        "tertiary-container": "#CFFAFE",
        "tertiary-fixed": "#155E75",
        "tertiary-fixed-dim": "#0891B2",
        "on-tertiary": "#FFFFFF",
        "on-tertiary-container": "#155E75",
        "on-tertiary-fixed": "#FFFFFF",
        "on-tertiary-fixed-variant": "#155E75",
        accent: "#06B6D4",

        // ── States ─────────────────────────────────────────────────────
        success: "#059669",
        "success-container": "#D1FAE5",
        warning: "#D97706",
        error: "#DC2626",
        "error-container": "#FEE2E2",
        "on-error": "#FFFFFF",
        "on-error-container": "#991B1B",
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
