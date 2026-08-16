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
        // I due gradini sopra il fondo (voce 132). Il velo delle finestre NON
        // sta qui: non e' una terna HSL e non passa da `hsl(var(...))`, si
        // scrive `var(--sovrapposizione)` dove serve.
        superficie: "hsl(var(--superficie))",
        "superficie-2": "hsl(var(--superficie-2))",
        // ── I RUOLI DI /roadmap (voce 132) ──
        // Stesso mestiere degli `adm-` qui sopra, e stesso costo: ZERO per le
        // altre pagine, perche' Tailwind emette una classe solo se la trova
        // scritta da qualche parte — e queste stanno solo sotto
        // `src/app/(marketing)/roadmap`. I valori sono `var(...)`, quindi
        // seguono il tema globale senza una seconda tavolozza.
        // ⚠️ I nomi sono ROLI, non colori: `ok`, `corso`, `nota`, `info` sono
        // gli stati della roadmap. Chiamarli «verde» e «ambra» avrebbe legato
        // il sorgente a una tinta che nel tema chiaro cambia.
        rm: {
          bg: "var(--rm-bg)",
          superficie: "var(--rm-superficie)",
          "superficie-2": "var(--rm-superficie-2)",
          "superficie-3": "var(--rm-superficie-3)",
          velo: "var(--rm-velo)",
          fg: "var(--rm-fg)",
          "fg-2": "var(--rm-fg-2)",
          "fg-3": "var(--rm-fg-3)",
          muted: "var(--rm-muted)",
          "muted-2": "var(--rm-muted-2)",
          bordo: "var(--rm-bordo)",
          "bordo-2": "var(--rm-bordo-2)",
          "bordo-forte": "var(--rm-bordo-forte)",
          "marchio-da": "var(--rm-marchio-da)",
          "marchio-a": "var(--rm-marchio-a)",
          "su-marchio": "var(--rm-su-marchio)",
          ok: "var(--rm-ok)",
          "ok-2": "var(--rm-ok-2)",
          "ok-pieno": "var(--rm-ok-pieno)",
          "ok-fondo": "var(--rm-ok-fondo)",
          "ok-fondo-tenue": "var(--rm-ok-fondo-tenue)",
          "ok-bordo": "var(--rm-ok-bordo)",
          "ok-bordo-2": "var(--rm-ok-bordo-2)",
          corso: "var(--rm-corso)",
          "corso-2": "var(--rm-corso-2)",
          "corso-scelto": "var(--rm-corso-scelto)",
          "corso-fondo": "var(--rm-corso-fondo)",
          "corso-fondo-tenue": "var(--rm-corso-fondo-tenue)",
          "corso-pieno-tenue": "var(--rm-corso-pieno-tenue)",
          "corso-bordo": "var(--rm-corso-bordo)",
          "corso-bordo-2": "var(--rm-corso-bordo-2)",
          "corso-bordo-forte": "var(--rm-corso-bordo-forte)",
          nota: "var(--rm-nota)",
          "nota-2": "var(--rm-nota-2)",
          "nota-3": "var(--rm-nota-3)",
          "nota-fondo": "var(--rm-nota-fondo)",
          "nota-fondo-tenue": "var(--rm-nota-fondo-tenue)",
          "nota-fondo-medio": "var(--rm-nota-fondo-medio)",
          "nota-bordo": "var(--rm-nota-bordo)",
          "nota-bordo-2": "var(--rm-nota-bordo-2)",
          info: "var(--rm-info)",
          "info-2": "var(--rm-info-2)",
          "info-tenue": "var(--rm-info-tenue)",
          "info-fondo": "var(--rm-info-fondo)",
          "info-fondo-tenue": "var(--rm-info-fondo-tenue)",
          "info-bordo": "var(--rm-info-bordo)",
          creator: "var(--rm-creator)",
          "creator-pieno": "var(--rm-creator-pieno)",
        },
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
