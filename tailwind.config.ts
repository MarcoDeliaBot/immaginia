import type { Config } from "tailwindcss"
import { withUt } from "uploadthing/tw";

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
	],
  prefix: "",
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
        // ── I COLORI DELLA CONSOLE ADMIN (8/8) ──
        // Esposti a Tailwind perche' il sorgente di `/admin` possa scrivere
        // `bg-adm-surface` invece di `bg-white`: e' la sola forma in cui il
        // criterio «nessun colore fisso fuori dai token» vale nel SORGENTE e
        // non solo nel risultato.
        // ⚠️ Costano ZERO alle altre pagine: Tailwind emette una classe solo se
        // la trova scritta da qualche parte, e queste stanno solo sotto
        // `src/app/admin`. I valori sono `var(...)`, quindi seguono il tema
        // chiaro/scuro senza una seconda tavolozza.
        adm: {
          bg: "var(--adm-bg)",
          surface: "var(--adm-surface)",
          "surface-2": "var(--adm-surface-2)",
          fg: "var(--adm-fg)",
          muted: "var(--adm-muted)",
          bordo: "var(--adm-border)",
          accento: "var(--adm-accent)",
          "accento-testo": "var(--adm-accent-text)",
          "accento-soft": "var(--adm-accent-soft)",
          "su-accento": "var(--adm-on-accent)",
          ok: "var(--adm-ok)",
          "ok-soft": "var(--adm-ok-soft)",
          "ok-bordo": "var(--adm-ok-bordo)",
          "ok-pieno": "var(--adm-ok-pieno)",
          allerta: "var(--adm-amber)",
          "allerta-soft": "var(--adm-amber-soft)",
          "allerta-bordo": "var(--adm-amber-bordo)",
          "allerta-pieno": "var(--adm-amber-pieno)",
          guasto: "var(--adm-danger)",
          "guasto-soft": "var(--adm-danger-soft)",
          "guasto-bordo": "var(--adm-danger-bordo)",
          "guasto-pieno": "var(--adm-danger-pieno)",
        },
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
} satisfies Config

export default withUt(config);
