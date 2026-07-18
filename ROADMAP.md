# ROADMAP Immaginia — tutti i task e le milestone

> Aggiornata: 17 luglio 2026 · Prodotto: immaginia.vercel.app (futuro immaginia.com)
> Obiettivo: tutto quello che Canva ti fa pagare, gratis — editor + fotoritocco + AI.
> Legenda stato: ✅ fatto e live · 🔶 fatto, da validare sul sito live · ⬜ da fare · 🔑 serve Marco

---

## MILESTONE

**M1 — Parità Canva base** → ✅ *raggiunta (luglio 2026)*
Editor completo, multi-pagina, template, cornici, forme, font, testi, QR, i18n, presentazioni.

**M2 — Prodotto vendibile** → 🔑 *bloccata solo dalle chiavi (task di Marco)*
Login Google/GitHub attivo + pagamenti Stripe attivi + email + dominio immaginia.com.

**M3 — Vantaggio competitivo (le "magie")** → ⬜ *prossima grande fase*
Gomma Magica vera, Livelli Magici V2, fabbrica template autonoma, presentazioni V2.

**M4 — Piattaforma completa** → ⬜ *orizzonte*
Area Business (team/cartelle), cronologia versioni, tema scuro, video.

---

## ✅ FATTO (in produzione)

### Editor e strumenti
- #55 Griglia/retine + righelli + guide · #56 calamita, allinea/distribuisci
- #60 raggruppa/blocca · #59 ritocco foto (slider, crop flip-aware, specchia)
- #57 8 effetti testo + curva · #67 effetti Eco + Glitch
- #58 tipografia avanzata (spaziatura/interlinea) + 12 famiglie font
- #63 48 icone vettoriali · #66 duotone + vignetta · #47 resize magico
- #62 grafici vettoriali (barre/torta/linee) · #73 tabelle + collage
- #61 cornici mascheranti su immagine · #72 rinomina livelli, rotazione smart
- #35 **Multi-pagina** (fino a 30 pagine, striscia stile Canva, undo per pagina)
- #75 **Shape estese** (20+ forme) + **14 stili linee/frecce**
- #76 **Cornici porta-foto** (8 sagome + lettere A-Z + cifre 0-9)
- #77 **Preset di testo** (10 stili pronti) + menu Esporta ridisegnato stile Canva
- #78 **QR stilizzati** (4 stili punti + cornici "SCAN ME" carta/badge, logo al centro)
- Tasto **Nuovo progetto** nel menu File + in barra (17/7)
- **Dashboard V2** (17/7, Fase 1 di `docs/ANALISI-CANVA-2026.md`):
  **anteprime vere** dei progetti (generate a ogni salvataggio), hero
  "Che cosa vuoi creare oggi?" con ricerca + 6 scorciatoie formato,
  griglia/lista, ordinamento (recenti/A-Z/vecchi), **Archivia/Ripristina**,
  rinomina e duplica dalla card. Prossima: cartelle (Fase 2, DB già pronto)

### AI (tutte gratuite: HF FLUX + OpenRouter :free)
- Generazione immagini AI · Scrivi il testo · Riscrivi e migliora · #29 Traduci
- #26 OCR estrai testo · #64 Upscale 2× in-browser · #65 SVG vero + PNG trasparente
- #43 Magic Design v1 (frase → post completo, con fallback offline)
- #76-V1 Livelli Magici (testo separato dall'immagine + sfondo ricostruito)
- #20 **Presentazioni AI V1** (argomento → deck di slide 16:9 modificabili)
- #20-V2 **Presentazioni V2** (17/7): export **PowerPoint vero (.pptx)** con
  testo modificabile (PptxGenJS MIT) · 3 nuovi layout (numeri in evidenza,
  due colonne, citazione) · **modalità presentatore** a schermo intero
  (tasto "Presenta" in barra) · copertina AI sulla slide titolo (si accende
  in produzione con le chiavi AI; in demo copertina decorativa)

### Contenuti
- #79 **10 template built-in** (6 originali + 4 da Davronov, Apache-2.0)
- **Elements decorativi** (17/7): 29 decori vettoriali ORIGINALI in 6
  categorie (blob, onde, coriandoli, badge/nastri, schizzi, angoli),
  pannello "Decor" dedicato — generati matematicamente, zero licenze altrui
- 26 famiglie font self-hosted (incl. 7 editoriali OFL aggiunti il 17/7)
- Libreria sticker con categorie

### Piattaforma
- **Inglese nativo + switch lingua** (Impostazioni, persistente, auto-detect)
- Auth email+password · recupero password con token (#71) · PWA base (#49)
- Paywall Pro pronto (webhook Stripe COMPLETI e già corretti: rinnovi + cancellazioni)
- Condivisione link sola-lettura · Export PNG/JPG/SVG/PDF/PDF-stampa/JSON
- Login social "intelligente": i bottoni Google/GitHub compaiono da soli
  appena le chiavi sono su Vercel (zero deploy)

### Bug fix rilevanti (tutti verificati con test Playwright)
- Webhook Stripe: accesso Pro non revocato/non rinnovato → corretto
- Race condition cambio pagina veloce → corretto
- Lingua mista nomi pagina ("Pagina 1" con UI inglese) → corretto
- Sidebar fuori misura (contenuto oltre i 360px) → corretto
- **Allineamento pagine/frecce** (anche progetti vecchi, via ri-centraggio vista) → corretto (17/7)

---

## 🔶 FATTO, DA VALIDARE SUL SITO LIVE
*(nel sandbox la rete CDN è bloccata: in produzione dovrebbero già funzionare)*

- #28 **Apri PDF sul foglio** (File → Apri PDF)
- Multi-pagina end-to-end su un progetto VERO (crea pagine → ricarica browser → tutto salvato)
- Nomi progetto con accenti nel download ("Società.png")
- OCR / Upscale / Livelli Magici (dipendono da CDN esterne)

---

## ⬜ DA FARE (ordine consigliato)

0. 🔑 **Accessi con Google e GitHub** — *il primo della lista, sblocca M2.*
   Il codice è già live e i bottoni compaiono da soli appena le chiavi sono
   su Vercel. Le chiavi può crearle **solo Marco** (app OAuth legate ai suoi
   account): guida passo-passo `docs/ATTIVA-LOGIN-GOOGLE-GITHUB.md`, ~10 min.
   Appena fatto, Claude verifica il flusso completo end-to-end.
1. ~~**Elements decorativi**~~ → ✅ FATTO (17/7, vedi sopra)
2. ~~**#20-V2 Presentazioni**~~ → ✅ FATTO (17/7, vedi sopra; la copertina
   AI è da validare in produzione, in sandbox mancano le chiavi)
3. **#23 Gomma Magica (motore vero)** — inpainting per rimuovere oggetti e
   watermark propri (MI-GAN onnx ~30MB MIT, in-browser). *Medio.*
4. **#76-V2 Livelli Magici** — separare anche gli OGGETTI (non solo il testo)
   con SlimSAM in-browser + inpainting condiviso col #23. *Grande.*
5. **#36 Tema scuro** — l'editor in dark mode. *Piccolo/medio.*
6. **#53 Cronologia versioni** — snapshot dei progetti, ripristino. *Medio (DB).*
7. **#39-42 Area Business** — cartelle, team, condivisione interna, pipeline
   approvazioni. *Grande (migrazioni DB, pattern già collaudato).*
8. **#74 Fabbrica template autonoma (n8n)** — la visione: Google Trends →
   l'AI si auto-interroga → genera migliaia di template → ingest automatico.
   *Grande. Serve hosting n8n di Marco (docker).*
9. **#9 Video** — editing video base (Tappa 3). *Molto grande.*

---

## 🔑 SERVONO LE MANI DI MARCO (io non posso: account personali)

| Cosa | Dove | Effetto | Guida |
|---|---|---|---|
| Chiavi OAuth Google + GitHub | Console Google / GitHub → env su Vercel | Login social attivo (M2) | `docs/ATTIVA-LOGIN-GOOGLE-GITHUB.md` — 10 min |
| Chiavi Stripe + webhook | Dashboard Stripe → env su Vercel | Si può PAGARE il Pro (M2) | codice già pronto |
| `RESEND_API_KEY` | resend.com (gratis) → env su Vercel | Email di recupero password | codice già pronto |
| Dominio immaginia.com | registrar + DNS su Vercel | Brand definitivo (M2) | — |
| Hosting n8n (docker) | un VPS qualsiasi | Sblocca la fabbrica template #74 (M3) | quando vorrai partire |

---

## Business (promemoria)
Free generoso · Pro 9,90€/mese · early adopter 4,90€ a vita (primi 500) ·
email info@immaginia.com · owner allowlist già attiva per testare il Pro.
