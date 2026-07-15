# Log di costruzione — dal mockup all'app

*Documento 8 · aggiornato 14/07/2026 · Tappa 0 (Fondamenta) in corso*

Registro dei punti di build completati. Ogni punto = un commit (o più) sul repository `MarcoDeliaBot/immaginia`.

## Stato: 7 / 7 — TAPPA 0 COMPLETATA · Immaginia è ONLINE 🎉

| # | Punto | Stato | Commit |
|---|---|---|---|
| — | Dominio immaginia.com | ✅ | (registrato su Serverplan) |
| — | Nome + design v2 (fusione OD + innesti) | ✅ | `8b636a9` |
| — | Repository GitHub privato | ✅ | (push iniziale) |
| 1 | Rebranding + tema Immaginia nel codice | ✅ | `d99b54d` |
| 2 | Landing reale su `/` (route Next) | ✅ | `0134322` |
| 3 | Design system condiviso (componenti + font self-hosted) | ✅ | *(questo commit)* |
| 4 | Vestire l'editor Fabric.js (look v2) | ✅ | *(questo commit)* |
| 5 | Quick action "rimuovi sfondo" | ✅ | *(questo commit)* |
| 6 | Infrastruttura: account esterni | ✅ (core) | Neon+tabelle, UploadThing, OpenRouter · restano HF+OAuth |
| 7 | Deploy online (Vercel) | ✅ | **https://immaginia.vercel.app** — registrazione/login FUNZIONANTI |

## Dettaglio

**Punto 1 — Fondamenta del brand.** Palette v2 tradotta in token HSL in `globals.css` (tema chiaro Carta/Inchiostro/Magia + tema scuro dell'editor). Metadata e lingua in italiano. Wordmark immag·i·nia con la "i" viola. Nessun residuo del vecchio nome.

**Punto 2 — Landing reale.** `src/app/(marketing)/page.tsx` serve la landing v2 sulla route `/`, con la sua CSS nel pipeline dell'app. Dashboard spostata su `/dashboard`, tutti i link interni aggiornati. Innesti applicati (i-viola, tag vs-Canva, ribbon early adopter).

**Punto 5 — Quick action "rimuovi sfondo".** Route Next reale `/rimuovi-sfondo` (la landing ci linka già). Pagina a singola azione: hero, zona drag&drop, CTA magia, wordmark i-viola. È il motore SEO — la pagina indicizzabile su cui atterra chi cerca "rimuovere sfondo" su Google, per poi entrare nell'editor. Build offline OK, route generata.

**Punto 4 — Editor col look v2.** Sidebar strumenti resa scura (Inchiostro) come nel mockup: item con stato attivo in Magia, voce **AI** col gradiente firma. Bottone **Esporta** magia nella barra superiore. Accenti blu residui dell'originale → Magia (`border-primary`). L'editor eredita già i token del tema (violetto ovunque). Build offline OK, route `/editor` generata.

**Punto 3 — Design system condiviso.**
- Componenti React riutilizzabili in `src/components/brand/`: `Spark`, `Wordmark`, `Pill`, `BrandButton` (varianti magia/solid/ghost/quiet via CVA).
- Primo uso reale: i due loghi (dashboard + editor) ora usano `<Wordmark/>` — codice deduplicato.
- **Font self-hosted** (`@fontsource/*`): Inter, Space Grotesk, Fraunces scaricati da npm e serviti localmente. Rimossa ogni dipendenza da Google Fonts (build offline OK, più privacy e velocità). Verificato: `next build` compila con successo e genera tutte le route.

*Nota:* la landing adotterà progressivamente questi componenti (oggi è servita come markup con la CSS condivisa); la migrazione completa a componenti è lavoro incrementale dei punti successivi.

## Verifica di questo blocco
`bun run build` → **✓ Compiled successfully**, route generate: `/`, `/dashboard`, `/editor/[projectId]`, `/sign-in`, `/sign-up`, API. Type-check pulito.


## Punto 6 — Infrastruttura (in corso, 14/07)
FATTI:
- **Neon** (database Postgres, Frankfurt) + **7 tabelle create** via SQL Editor ✓
- **UploadThing** (upload immagini) ✓
- **OpenRouter** (AI testo, solo modelli `:free`) ✓
- **AUTH_SECRET** generato ✓

DA FARE:
- Token **Hugging Face** (AI immagini) — opzionale, dopo
- **OAuth Google/GitHub** — dopo il deploy (serve l'URL per la callback)

## Punto 7 — Deploy COMPLETATO (15/07)
- Progetto importato su **Vercel** (Hobby, gratis), preset Next.js, repo MarcoDeliaBot/immaginia.
- ⚠️ **Deploy avviato SENZA le variabili d'ambiente.** Prossima azione: Vercel → Settings → Environment Variables → incollare il blocco chiavi → **Redeploy**.
- Poi: impostare NEXT_PUBLIC_APP_URL sull'indirizzo Vercel, e collegare l'AI gratuita (HF + OpenRouter) nel codice.


## Milestone 15/07 — PRIMO UTENTE REGISTRATO
Registrazione email/password funzionante end-to-end (browser → API → Neon → sessione). Fix decisivi: `AUTH_SECRET` da process.env; client API su `window.location.origin` (NEXT_PUBLIC_APP_URL mancava). Email ufficiale: **info@immaginia.com**.

## TAPPA 1 — UX Sprint (aperta, 15/07)
Feedback Marco: "esperienza utente pessima, manca tutto". Backlog in ordine:
1. ✅ Pagine accesso in italiano + toast brand + email info@ (commit 50854c9)
2. ✅ Nav landing session-aware + redirect post-login → /dashboard (commit 2b36047)
3. 🔄 Template: 6 modelli Fabric.js generati e VERIFICATI nell'editor (fix: textbox richiede styles:{}) — seed SQL consegnato a Marco per Neon
4. ✅ Editor+dashboard in italiano (menu, hint, sezioni, banner) (commit 2b36047)
5. AI collegata: Hugging Face (immagini) + OpenRouter (testo :free)
6. OAuth Google/GitHub (ora che l'URL c'è: https://immaginia.vercel.app)
7. Dominio immaginia.com su Vercel (DNS da Serverplan)
