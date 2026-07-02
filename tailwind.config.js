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
        // Variable-driven theme (see :root / .dark in index.css). Same Material-style token
        // NAMES; themeable surfaces/text/outline/primary resolve light or dark from CSS vars,
        // so the app flips with the .dark class. rgb(var / <alpha>) keeps opacity modifiers.
        // ── Base surfaces ──────────────────────────────────────────────
        background: "rgb(var(--color-bg) / <alpha-value>)",
        "on-background": "rgb(var(--color-on-surface) / <alpha-value>)",
        surface: "rgb(var(--color-bg) / <alpha-value>)",
        "surface-dim": "rgb(var(--color-bg) / <alpha-value>)",
        "surface-bright": "rgb(var(--color-surface) / <alpha-value>)",
        "surface-container-lowest": "rgb(var(--color-surface) / <alpha-value>)",
        "surface-container-low": "rgb(var(--color-surface) / <alpha-value>)",
        "surface-container": "rgb(var(--color-surface-2) / <alpha-value>)",
        "surface-container-high": "rgb(var(--color-surface-3) / <alpha-value>)",
        "surface-container-highest": "rgb(var(--color-surface-4) / <alpha-value>)",
        "surface-variant": "rgb(var(--color-surface-3) / <alpha-value>)",
        "inverse-surface": "rgb(var(--color-on-surface) / <alpha-value>)",
        "inverse-on-surface": "rgb(var(--color-bg) / <alpha-value>)",
        "on-surface": "rgb(var(--color-on-surface) / <alpha-value>)",
        "on-surface-variant": "rgb(var(--color-on-surface-variant) / <alpha-value>)",
        outline: "rgb(var(--color-outline) / <alpha-value>)",
        "outline-variant": "rgb(var(--color-outline-variant) / <alpha-value>)",

        // ── Primary: Iris / Indigo (trust, action) ─────────────────────
        primary: "rgb(var(--color-primary) / <alpha-value>)",
        "primary-container": "#6366F1",
        "primary-fixed": "#4F46E5",
        "primary-fixed-dim": "#6366F1",
        "inverse-primary": "#A6A8FF",
        "on-primary": "#FFFFFF",
        "on-primary-container": "#FFFFFF",
        "on-primary-fixed": "#FFFFFF",
        "on-primary-fixed-variant": "#ECEDFF",
        "surface-tint": "rgb(var(--color-primary) / <alpha-value>)",

        // ── Secondary: Amber / Gold (VALUE — credits) ──────────────────
        secondary: "rgb(var(--color-secondary) / <alpha-value>)",
        "secondary-container": "#FEF3C7",
        "secondary-fixed": "#92400E",
        "secondary-fixed-dim": "#B45309",
        "on-secondary": "#FFFFFF",
        "on-secondary-container": "#92400E",
        "on-secondary-fixed": "#FFFFFF",
        "on-secondary-fixed-variant": "#92400E",

        // ── Tertiary / Accent: Cyan (AI energy) — readable on light + dark ─
        tertiary: "#0891B2",
        "tertiary-container": "#CFFAFE",
        "tertiary-fixed": "#155E75",
        "tertiary-fixed-dim": "#22D3EE",
        "on-tertiary": "#FFFFFF",
        "on-tertiary-container": "#155E75",
        "on-tertiary-fixed": "#FFFFFF",
        "on-tertiary-fixed-variant": "#155E75",
        accent: "#06B6D4",

        // ── States (mid-tones that read on both themes) ────────────────
        success: "#10B981",
        "success-container": "#D1FAE5",
        warning: "#F59E0B",
        error: "#EF4444",
        "error-container": "#FEE2E2",
        "on-error": "#FFFFFF",
        "on-error-container": "#991B1B",
      },
      // Sharp, compact radii (Sendzy essence): the old scale (0.5→1.75rem) made every
      // card pillowy. Remapping the scale here flattens the whole app without touching
      // each page — rounded-2xl/3xl cards all collapse to a crisp 6–8px.
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.375rem",
        xl: "0.375rem",
        "2xl": "0.5rem",
        "3xl": "0.5rem",
        full: "9999px",
      },
      spacing: {
        "sidebar-width": "240px",
        gutter: "24px",
        "container-max": "1480px",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["Space Grotesk", "monospace"],
        display: ["Inter", "system-ui", "sans-serif"],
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
