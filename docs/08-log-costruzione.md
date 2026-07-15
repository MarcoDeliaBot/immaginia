# Log di costruzione — dal mockup all'app

*Documento 8 · aggiornato 15/07/2026 · Tappa 0 COMPLETATA · Tappa 1 (UX Sprint) in corso*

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
3. ✅ Template: 6 modelli Fabric.js VERIFICATI e LIVE nel DB (fix: textbox richiede styles:{}; seed via rotta one-shot; miniature in proporzioni reali) (commit 556bf3b + 00ff90b)
4. ✅ Editor+dashboard in italiano (menu, hint, sezioni, banner) (commit 2b36047)
5. ✅ **Foto vere (Unsplash) LIVE** — chiave attiva su Vercel (recuperato l'account Unsplash di Marco del 2019: la registrazione falliva con "email già presente" → risolto via login + reset password). Pannello Immagini completo: barra di RICERCA con paginazione («Carica altre foto», 30/pagina = tetto API), contatore risultati it-IT, crediti fotografo con utm, tracking uso foto (requisito produzione: 1.000 req/h), filtro anti-watermark Unsplash+ (commit 6333e21 + 9615eda). Collaudo di Marco: ricerca «pizza» → foto vere ✓. App Unsplash: `immaginia` (Demo, 50 req/h; upgrade a produzione quando avremo gli screenshot).
6. 🔄 AI collegata: Hugging Face (immagini) + OpenRouter (testo :free) — Marco ha collegato il connettore HF a Claude (account `marcodelia`); manca il token `hf_...` per l'app. **Primo pezzo costruito: Gomma Magica** (vedi sotto).
   - ✅ **Gomma Magica (rimozione oggetti/watermark propri) — SOLO PRO** (commit e954809). Strumento `magic-eraser` nell'editor: pennello-maschera sull'immagine, l'AI (LaMa inpainting) ricostruisce lo sfondo. Gated dietro il paywall come "rimuovi sfondo". Backend `/api/ai/magic-eraser` pronto per HF Space, con fallback grazioso "non configurato" finché manca l'endpoint inpainting. Tecnica presa dalla repo **MIT** D-Ogi/WatermarkRemover-AI (Florence-2 + LaMa) — la repo zuruoke (CC BY-NC) è stata **scartata** perché vieta l'uso commerciale. Verificato a video su /demo. *Manca l'endpoint inpainting HF (prossimo).*
   - ✅ **Genera immagini con l'AI — LIVE e GRATIS** (commit df44f0b). Token HF `Read` di Marco su Vercel (`HF_TOKEN`). Backend `generate-image` → **FLUX.1-schnell** (Apache-2.0, uso commerciale OK) via il router HF `router.huggingface.co/hf-inference`. Verificato con sonda temporanea da Vercel: token valido (`whoami: marcodelia`), risposta **200 image/jpeg 71 KB**, gratis. Il vecchio endpoint `api-inference` è morto → si usa il router. Pannello AI in italiano.
   - ✅ **Accesso Pro proprietario/early-adopter** (commit df44f0b). Senza Stripe nessuno sarebbe "attivo" → il paywall bloccava tutti. `subscriptions/current` ora concede il Pro alle email in `OWNER_EMAILS` (default: marco.delia@gmail.com + info@immaginia.com). Così Marco usa e collauda tutte le funzioni AI, e i primi utenti possono avere l'omaggio. Stripe resta per i clienti veri.
   - 🔜 DA CABLARE su HF: rimuovi-sfondo (segmentazione) + Gomma Magica (inpainting). generate-image fatto.
7. OAuth Google/GitHub (ora che l'URL c'è: https://immaginia.vercel.app)
8. Dominio immaginia.com su Vercel (DNS da Serverplan)

## Checklist di Marco (15/07) — le 14 funzioni, una per una

Verifica richiesta esplicitamente: "se anche una manca nel piano, aggiungila". Esito:

| Funzione richiesta | Nel piano? | Dove/Quando | Oggi c'è già? |
|---|---|---|---|
| Video (montaggio) | ✅ | OpenCut (MIT 50k★) — Tappa 3 | no |
| Sviluppo immagini (fotoritocco GIMP) | ✅ | porting miniPaint — Tappa 1→2 | filtri base ✓ |
| Template / Modelli | ✅ | fabbrica template — **ORA** | 6 seed pronti (SQL da lanciare) |
| Generazione QR code | ✅ | qr-code-styling + react-qrbtf — Tappa 1 | no |
| Documenti (Docs) | ✅ | BlockNote/Plate — post-1.0 | no |
| Coding (mini-app AI) | ✅ | LLM via OpenRouter — post-1.0 | no |
| Siti web | ✅ | export HTML — Tappa 3 | no |
| Social (post/storie) | ✅ | cuore editor — **MVP** | ✓ (editor+formati) |
| Stampa | ✅ | Printful/Gelato API — Tappa 3 | no |
| Personalizzazione dimensioni | ✅ | **GIÀ NELL'EDITOR** (pannello Impostazioni: larghezza×altezza+sfondo) | ✓ |
| Montaggio video "vivo" | ✅ | = riga Video, OpenCut — Tappa 3 | no |
| Livelli magici (suite AI stile Canva) | ✅ (ora esplicitato) | HF+OpenRouter: sfondo, genera, espandi, scrivi — Tappa 1→2 | **Gomma Magica costruita (solo Pro)**; resto col token HF |
| Presentazioni | ✅ | multi-pagina + modalità presenta — Tappa 2 | no |
| Caricare immagini | ✅ | **GIÀ NELL'EDITOR** (pannello Immagini: upload + stock) | ✓ (fix galleria riserva oggi) |

**AGGIUNTE NUOVE (richieste 15/07):**
- **Incolla da Canva → Immaginia**: incollare (Ctrl+V) un elemento/screenshot copiato da Canva come immagine sul canvas — Tappa 1 (facile).
- **Importa file esportati da Canva** (SVG/PPTX/PDF) come progetti modificabili — Tappa 2, stesso cantiere dell'import PSD (vue-fabric-editor/yft-design MIT). *L'import 1:1 del progetto Canva nativo non è possibile (formato chiuso), ma export+import copre il 90% dei casi.*

## Ricerca repo 16/07 — PDF, OCR, Coding (dottrina applicata)

Marco ha proposto una batteria di repo. Studiate una per una (licenza + fattibilità sul nostro stack web). Regola: **MIT/Apache = usabile; GPL/AGPL/NC = solo ispirazione, mai codice.**

| Repo | ⭐ | Licenza | Verdetto | Stack | Dove nel piano |
|---|---|---|---|---|---|
| **diegomura/react-pdf** | 16,6k | **MIT** ✅ | USABILE | JS browser/Node, 0 GPU | **Esporta PDF** (#25) |
| **Hopding/pdf-lib** *(agg. mia)* | 8,4k | **MIT** ✅ | USABILE | JS browser/Node | Esporta/modifica PDF (#25, #27) |
| **mozilla/pdf.js** *(agg. mia)* | 53,4k | **Apache-2.0** ✅ | USABILE | JS browser | **Anteprima/import PDF** (#28, #21) |
| **Stirling-Tools/Stirling-PDF** | 78,8k | **MIT** (core) ✅ | USABILE (server Java) | Docker/JVM — non si incorpora | Ispirazione 50+ tool + microservizio opz. (#27) |
| **naptha/tesseract.js** *(agg. mia)* | 38,1k | **Apache-2.0** ✅ | USABILE | 100% browser WASM, 0 server | **OCR** MVP (#26) |
| **PaddlePaddle/PaddleOCR** | 80k | **Apache-2.0** ✅ | USABILE | Python (o API/HF Space) | OCR avanzato — upgrade (#26) |
| **nexu-io/open-design** | 74,8k | **Apache-2.0** ✅ | USABILE | TS/Next.js (grosso, Electron) | Coding (#14) + Siti (#15) |
| **PDFMathTranslate** | 35,6k | **AGPL-3.0** ⛔ | SOLO ISPIRAZIONE | Python + API | Parcheggiata → traduzione via OpenRouter (#29) |

**Sintesi tecnica.** Il trio JS **react-pdf + pdf-lib + pdf.js** (tutti MIT/Apache, tutti nel browser) apre l'intera capacità "PDF" **senza una riga di infrastruttura nuova**: crea, modifica, visualizza. **tesseract.js** dà l'OCR nel browser a costo zero. Tutto coerente col nostro modello gratis/web-first. L'unico "no" è **PDFMathTranslate** (AGPL + Python + di nicchia): la traduzione la facciamo a modo nostro con OpenRouter :free. Nuovi task: **#25 Esporta PDF, #26 OCR, #27 Suite strumenti PDF, #28 Import PDF, #29 Traduci**; aggiornati #14 (coding) e #15 (siti) con nexu-io/open-design.
