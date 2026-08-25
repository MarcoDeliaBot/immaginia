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
          // `<alpha-value>` e non `var(...)` nudo: `bg-adm-fg/10`,
          // `bg-adm-fg/5` e `border-adm-fg/10` non venivano emesse (3 punti in
          // `admin-publish-panel.tsx`). Si mescola `in oklab` e non `in srgb`
          // perche' il token e' un oklch, ed e' lo spazio che gia' usa
          // `admin-tema.css` per le sue velature. `text-adm-fg`, l'unica
          // classe senza alfa che il sorgente scrive, resta lo stesso pixel.
          fg: "color-mix(in oklab, var(--adm-fg) calc(<alpha-value> * 100%), transparent)",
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
        // X14. Il viola quando fa da TESTO o da ICONA: di notte `--primary`
        // non arriva al 4,5 (3,85 sul fondo). I FONDI restano `primary`, che
        // col bianco sopra passa gia'. Non e' un doppione: sono due mestieri.
        "marchio-testo": "hsl(var(--marchio-testo))",
        // Lo Studio Video. `--palcoscenico` resta un colore INTERO (#1B1B1F) e
        // fisso nei due temi apposta - il colore attorno tinge quello che gli
        // sta dentro - quindi non puo' diventare una terna HSL come `su-scuro`.
        // ⚠️ Ma scritto come `var(--palcoscenico)` PERDEVA tutte le classi con
        // l'alfa: `bg-palcoscenico/15` non veniva emessa affatto, in silenzio
        // (misurato con Tailwind 3.4.19 il 23/8 - 28 punti su 12 file, dei
        // quali dodici nel solo `quest-panel.tsx`, e nessuno si vedeva perche'
        // un velo che non c'e' lascia solo il fondo di sotto).
        // La forma `<alpha-value>` regge l'alfa SENZA toccare il token nel
        // CSS: Tailwind ci mette la velatura chiesta, e `1` quando non se ne
        // chiede nessuna - cioe' `bg-palcoscenico` resta lo stesso pixel di
        // prima (misurato: identico, giorno e notte).
        palcoscenico:
          "color-mix(in srgb, var(--palcoscenico) calc(<alpha-value> * 100%), transparent)",
        "su-palcoscenico": "var(--su-palcoscenico)",
        // La carta sotto un codice da leggere (voce 132): il bianco che un QR
        // o un codice a barre pretende attorno a se' per essere inquadrato.
        // ⚠️ `hsl(var(...))`, NON `var(...)`: serve la terna, o Tailwind non
        // emette le classi con l'alfa — la trappola gia' pagata da
        // `bg-palcoscenico/15`, che spariva in silenzio.
        "carta-codice": "hsl(var(--carta-codice))",
        // Il ruolo «quello che va SU una superficie scura»: i veli e le
        // pastiglie chiare sopra i fondi che NON seguono il tema (le pagine
        // pubbliche `#0f1115`, le carte a gradiente del marchio). Prima lo
        // prestava `primary-foreground`, che nomina il TESTO sopra il viola.
        // ⚠️ `hsl(var(...))`, NON `var(...)`: serve la terna, o Tailwind non
        // emette nessuna classe con l'alfa (`bg-su-scuro/10` sparirebbe in
        // silenzio, come succede oggi a `bg-palcoscenico/15`).
        "su-scuro": "hsl(var(--su-scuro))",
        // Voce 198: i due GIGRI del testo sopra i fondi scuri fissi di
        // marketing. Prestati dal palcoscenico, secondario e terziario erano
        // diventati lo stesso colore. Stessa forma `hsl(var(...))`.
        "su-scuro-testo": "hsl(var(--su-scuro-testo))",
        "su-scuro-servizio": "hsl(var(--su-scuro-servizio))",
        // E lo specchio (23/8): «quello che va SU una superficie CHIARA e
        // fissa» — la sfumatura «Grigio» della bacheca, che l'utente sceglie e
        // che non segue il tema. Li' `text-foreground` diventava quasi bianco
        // di notte sopra un fondo rimasto chiaro (misurato: 1,05 il titolo,
        // 1,03 il pulsante «Condividi»). Stessa forma `hsl(var(...))` e stessa
        // ragione dell'alfa di `su-scuro`.
        "su-chiaro": "hsl(var(--su-chiaro))",
        "su-chiaro-marchio": "hsl(var(--su-chiaro-marchio))",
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
      // == LE MISURE DEL TESTO (fondamento della revisione grafica) ==
      // Nove misure decise da Marco, otto dichiarate qui. Ogni voce
      // porta dentro di se' la propria interlinea, cosi' nessuna pagina
      // deve ricordarsela. E' una AGGIUNTA: text-xs, text-sm, text-lg e
      // le altre classi di sempre restano intatte.
      //
      // ATTENZIONE - la nona voce, `base` (16px / 1.6), NON e' qui.
      // `base` esiste gia' nel listino di Tailwind come 1rem / 1.5rem e
      // il sorgente scrive `text-base` in 23 punti su 10 file.
      // Dichiararla qui non aggiungerebbe: SOSTITUIREBBE l'interlinea di
      // quelle 23 righe (24px -> 25,6px), cioe' cambierebbe schermate.
      // Questo blocco non cambia schermate: la voce resta da decidere.
      //
      // Le due misure da vetrina si riducono da sole sul telefono: la
      // rampa sale fra 640px e 1280px, sotto e sopra e' piatta.
      //   vetrina:     640px -> 32px,  1280px -> 56px
      //   vetrina-max: 640px -> 40px,  1280px -> 72px
      fontSize: {
        min: ["14px", { lineHeight: "1.45" }],
        nota: ["15px", { lineHeight: "1.55" }],
        forte: ["18px", { lineHeight: "1.5" }],
        sotto: ["22px", { lineHeight: "1.35" }],
        titolo: ["30px", { lineHeight: "1.25" }],
        apertura: ["42px", { lineHeight: "1.15" }],
        vetrina: ["clamp(32px, 3.75vw + 8px, 56px)", { lineHeight: "1.1" }],
        "vetrina-max": ["clamp(40px, 5vw + 8px, 72px)", { lineHeight: "1.05" }],
      },
      // == LE SPAZIATURE ==
      // Nessuna chiave aggiunta, ed e' voluto. Gli otto passi decisi
      // (4 8 12 16 24 32 48 64 px) ci sono GIA' TUTTI nel listino di
      // Tailwind, con un altro nome: p-1 p-2 p-3 p-4 p-6 p-8 p-12 p-16.
      // Riscriverli come `spacing: { 4: "4px" }` non sarebbe un doppione:
      // sarebbe una SOSTITUZIONE, e p-4 passerebbe da 16px a 4px su tutto
      // il progetto. La scala esiste: va usata, non ridichiarata.
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // == I CINQUE RAGGI ==
        // Accanto a lg/md/sm, che restano legati a --radius (12px).
        // Nomi numerici: nessuno collide con il listino di Tailwind
        // (none, sm, DEFAULT, md, lg, xl, 2xl, 3xl, full).
        "8": "8px",
        "12": "12px",
        "16": "16px",
        "22": "22px",
        "999": "999px",
      },
      // == LE QUATTRO OMBRE ==
      // Legate ai token, mai a un colore fisso, perche' devono reggere
      // il tema chiaro e quello scuro.
      // Il colore e' --sovrapposizione: il solo token del progetto che
      // resta SCURO in tutti e due i temi (chiaro rgb(26 21 51 / .45),
      // scuro rgb(0 0 0 / .65)). --foreground non andrebbe: nel tema
      // scuro e' chiaro, e un'ombra chiara e' un bagliore, non un'ombra.
      // L'intensita' si gradua con la geometria (distanza e sfocatura),
      // non con la trasparenza, che nel token e' gia' fissata.
      boxShadow: {
        riposo: "0 1px 2px var(--sovrapposizione)",
        sollevato: "0 4px 12px var(--sovrapposizione)",
        finestra: "0 16px 48px var(--sovrapposizione)",
        alone: "0 0 0 3px hsl(var(--primary) / 0.35)",
        // I due aloni del pulsante principale: l'unico pieno sfumato della
        // schermata. Sono MORBIDI (hanno la sfocatura) e del colore del
        // marchio, percio' non potevano essere ne' `alone` - che e' un anello
        // netto - ne' `sollevato`, che e' neutro. Il secondo e' il primo
        // cresciuto: e' cio' che fa l'alone quando il mouse passa sopra.
        // Costo per il resto del progetto: zero, come per tutte le altre
        // chiavi, perche' Tailwind emette una classe solo se la trova scritta.
        "alone-marchio": "0 6px 18px -4px hsl(var(--primary) / 0.45)",
        "alone-marchio-forte": "0 10px 26px -4px hsl(var(--primary) / 0.55)",
        // LE DUE OMBRE DELLA CARD D'INGRESSO, IN UN TOKEN SOLO.
        // Due classi `shadow-*` non si sommano: scrivono la stessa
        // proprieta', e la seconda cancella la prima. Le schermate
        // d'ingresso ne vogliono due insieme - la scura che da' profondita'
        // e quella colorata che fa luce - quindi la somma sta qui, non
        // nella card. L'alternativa era un'ombra arbitraria scritta a mano
        // nel sorgente, che il cancello della grafica conta come un
        // difetto - per una cosa decisa apposta.
        "finestra-marchio":
          "0 16px 48px var(--sovrapposizione), 0 6px 18px -4px hsl(var(--primary) / 0.45)",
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
