# Piano di progetto — Editor grafico "tutto per le immagini"

*Fase 2 di 3 · Canva-like + funzioni GIMP/Photoshop + AI · web-first, freemium, futuro mobile*

> **📌 STATO AGGIORNATO (14/07/2026):** progetto avviato. Nome **Immaginia**, dominio immaginia.com registrato, repository GitHub privato attivo, design v2 fuso. Costruzione in corso — **3/7 punti di build completati** (rebranding+tema, landing reale, design system+font self-hosted). Il diario dettagliato è in `docs/08-log-costruzione.md`.

## 1. Visione e posizionamento

Un editor grafico web, pubblico, bello quanto Canva e potente quanto GIMP, con un'AI realmente utile integrata nel flusso di lavoro. Gratuito per l'uso quotidiano, a pagamento per le funzioni professionali e l'AI illimitata.

Il posizionamento che nessuno occupa oggi: **Canva è bello ma superficiale sul fotoritocco; GIMP/Photopea sono potenti ma respingenti; Photoshop è potente ma costoso e desktop.** Il nostro prodotto sta nell'intersezione.

Nome del progetto: **IMMAGINIA** (immagine + magia) — scelto il 13/07/2026. Verifiche effettuate: **immaginia.com libero** (registro Verisign via RDAP), **github.com/immaginia libero**, nessuna azienda omonima nei risultati di ricerca. Da completare al momento della registrazione: immaginia.it (il registro .it non era interrogabile dal workspace), handle social (Instagram, X, TikTok, YouTube) e una ricerca marchio su EUIPO prima del lancio pubblico. Azione urgente: registrare immaginia.com subito (~10–12 €/anno su Cloudflare Registrar, Porkbun o Namecheap) — i domini liberi non restano liberi.

## 2. Architettura tecnica

```
┌─────────────────────────────────────────────────────┐
│  FRONTEND — Next.js 14+ / React / TypeScript (PWA)  │
│                                                     │
│  ┌───────────────┐  ┌────────────────────────────┐  │
│  │ Editor design │  │ Strato raster "GIMP"       │  │
│  │ (Fabric.js)   │  │ moduli portati da miniPaint│  │
│  │ template,     │  │ livelli, clone stamp,      │  │
│  │ testo, forme  │  │ effetti, selezioni (WebGL) │  │
│  └───────┬───────┘  └──────────┬─────────────────┘  │
│          └───────  canvas unico ─────────┘          │
└──────────────────────┬──────────────────────────────┘
                       │ API (Hono / REST)
┌──────────────────────┴──────────────────────────────┐
│  BACKEND                                            │
│  Auth (Google/GitHub/email) · Progetti · Template   │
│  Stripe (free/pro) · Upload (S3/UploadThing)        │
│  Postgres + Drizzle ORM                             │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────┐
│  MICROSERVIZI AI (GPU on-demand: Replicate/HF/self) │
│  • Generazione immagini (FLUX.1-schnell, open)      │
│  • Rimozione sfondo (BiRefNet / rembg, open)        │
│  • Inpainting/cancella oggetti (LaMa, open)         │
│  • Upscaling (Real-ESRGAN, open)                    │
│  • Ritocco viso (GFPGAN, open)                      │
│  • Testo magico (descrivi → layout) via LLM         │
└─────────────────────────────────────────────────────┘
```

**Scelte chiave e perché:**

- **Base: fork di Davronov/canva-clone (Apache 2.0).** Ci regala mesi di lavoro: editor Fabric.js, auth, Stripe, progetti, 2 funzioni AI già cablate. Partire da zero sarebbe eroico ma stupido.
- **Fabric.js come motore canvas.** È lo standard de facto (lo usano quasi tutti i cloni), documentatissimo, e il codice di miniPaint è concettualmente trasferibile sopra.
- **Strato raster progressivo.** Le funzioni GIMP non arrivano tutte insieme: si porta un tool alla volta da miniPaint (MIT), riscritto in TypeScript moderno, con WebGL/OffscreenCanvas per le prestazioni. Ordine di porting guidato dall'uso reale: (1) livelli veri, (2) gomma magica/selezione soggetto, (3) clone stamp, (4) curve/luminosità/contrasto, (5) filtri ed effetti, (6) timbro correttivo e sharpen/blur locali.
- **AI solo con modelli open** (FLUX schnell, BiRefNet, LaMa, Real-ESRGAN, GFPGAN): niente lock-in, costi controllabili, e in futuro self-hosting su GPU proprie se i volumi lo giustificano. All'inizio si usano via Replicate/HuggingFace a consumo.
- **PWA dal giorno uno** (installabile su telefono, offline parziale), poi **Capacitor** per pubblicare la STESSA app su App Store e Play Store senza riscrivere nulla. React Native solo se un giorno servirà performance nativa pura.

## 3. Licenze — riepilogo operativo

Il nostro codice: consiglio **licenza proprietaria oppure AGPL + eccezione commerciale** (modello "open core"): il cuore open per attirare community e fiducia, le funzioni pro chiuse. Da decidere prima del lancio pubblico. Obblighi verso l'upstream: mantenere gli avvisi di copyright Apache 2.0 (Davronov) e MIT (miniPaint) nei file derivati — costo zero, basta non dimenticarlo. GIMP resta solo ispirazione funzionale: nessuna riga del suo codice entra nel progetto.

## 4. Roadmap

**Tappa 0 — Fondamenta (settimane 1–4).** Fork, setup infrastruttura (repo privato, Vercel/VPS, Postgres, dominio), rebranding completo, primo redesign dell'interfaccia: qui si gioca il "bellissimo". Design system: palette, tipografia, micro-animazioni, dark mode. L'editor esistente funzionante sotto il nuovo vestito.

**Tappa 1 — MVP pubblico in beta (mesi 2–3).** Editor Canva-like rifinito + le prime 3 funzioni raster (livelli, gomma magica, regolazioni colore) + AI: generazione, rimozione sfondo, upscaling. Account gratuiti illimitati con quota AI. Obiettivo: 100 utenti veri che lo usano e ci dicono cosa manca.

**Tappa 2 — Versione 1.0 con Pro (mesi 4–6).** Suite raster completa (clone stamp, inpainting "cancella oggetto", curve, filtri), template marketplace, export professionale (PNG/JPG/SVG/PDF, trasparenza, alta risoluzione), piano Pro con Stripe: AI illimitata, asset premium, brand kit. PWA installabile promossa attivamente.

**Tappa 3 — Mobile e crescita (mesi 7–12).** App Android e iOS via Capacitor, collaborazione in tempo reale (facoltativa, è il fossato di Canva ma è costosa), API pubblica, programma affiliati.

## 4-bis. Mappa "funzione Canva → come e quando la replichiamo → costo"

Riferita al menu "Crea un progetto" di Canva (luglio 2026), voce per voce. La colonna "costo vivo" indica quanto costa a NOI ogni utilizzo — è ciò che decide cosa può stare nel piano free.

| Funzione Canva | Come la replichiamo | Quando | Costo vivo per uso | Nel free? |
|---|---|---|---|---|
| Per te (suggerimenti) | Ordinamento template per storico utente | v1.0+ | ~zero | ✅ |
| Presentazioni | Progetti multi-pagina + modalità presentazione full-screen | MVP/Tappa 2 | ~zero | ✅ |
| Social (post, storie) | Cuore dell'editor Fabric.js + preset dimensioni | **MVP** | ~zero | ✅ illimitato |
| Editor di foto | Strato raster (porting miniPaint: livelli, gomma magica, curve...) | **MVP→Tappa 2** | ~zero (gira nel browser dell'utente) | ✅ base free, tool pro a pagamento |
| Video | **Integrare OpenCut (MIT, 50k★, stesso stack Next.js)** — vedi doc 05 | Tappa 3 | centesimi/minuto di export | ⚠️ quota |
| Stampe (print-on-demand) | Partnership API: Printful / Gelato / Printify (stampano in EU) | Tappa 3, quando c'è traffico | costo fisico + margine nostro | 💰 si paga il prodotto |
| Canva Docs | Editor documenti — base open: BlockNote/Plate (MIT) | post-1.0, prodotto separato | ~zero | ✅ se/quando esiste |
| Lavagne online | Base open: tldraw / Excalidraw (MIT) | post-1.0, prodotto separato | ~zero | ✅ se/quando esiste |
| Fogli Canva | Base open: Univer (Apache 2.0) | post-1.0, prodotto separato | ~zero | ✅ se/quando esiste |
| Coding (mini-app AI) | LLM via API che genera HTML/JS in sandbox | post-1.0 | centesimi/generazione | ⚠️ quota |
| Siti web | Export HTML responsive del progetto + hosting su sottodominio | Tappa 3 | ~zero export; hosting centesimi/mese | ✅ export, hosting nel Pro |
| E-mail | Export HTML compatibile client di posta | Tappa 2–3 | ~zero | ✅ |
| Dimensioni personalizzate | Banale: input larghezza×altezza | **MVP** | zero | ✅ |
| Carica (upload propri file) | Già nella base Davronov (UploadThing → poi S3/R2 nostro) | **MVP** | storage: frazioni di centesimo | ✅ con limite GB |
| Livelli magici / Canva AI | FLUX schnell (generazione), BiRefNet (sfondo), LaMa (inpainting), Real-ESRGAN (upscale), LLM (scrittura magica) | **MVP** (3 funzioni) → Tappa 2 (suite) | 0,2–3 cent/operazione | ⚠️ ~20 op/mese free, illimitate nel Pro |

**Le tre regole che escono da questa tabella:** (1) tutto ciò che gira nel browser dell'utente ci costa ~zero → free illimitato; (2) tutto ciò che consuma GPU o rendering server → free a quota, illimitato nel Pro (stessa logica di Canva: è matematica, non avarizia); (3) Docs/Fogli/Lavagne/Coding sono *prodotti aggiuntivi*, non funzioni: nessuno di essi entra prima della v1.0, pena non lanciare mai.

## 5. Costi stimati (fase MVP, al mese)

| Voce | Costo | Note |
|---|---|---|
| Hosting frontend+backend (Vercel Pro o VPS Hetzner) | 20–50 € | il VPS scala meglio nel prezzo |
| Postgres gestito (Neon/Supabase) | 0–25 € | tier gratuito all'inizio |
| Storage immagini (S3/R2) | 5–20 € | Cloudflare R2: zero costi di egress |
| AI a consumo (Replicate) | 10–100 € | ~0,003 €/immagine generata con FLUX schnell; rimozione sfondo ~0,002 € |
| Dominio + email | ~2 € | |
| Apple Developer (solo da Tappa 3) | 99 $/anno | Google Play: 25 $ una tantum |
| **Totale MVP** | **~40–200 €/mese** | cresce solo se crescono gli utenti (buon problema) |

Il costo vero non è il denaro: è il tempo. Con l'AI a scrivere codice insieme a te (queste sessioni), la Tappa 0–1 è realistica in 2–3 mesi di lavoro costante.

## 6. Modello di business (specchio di Canva, semplificato)

**Free:** editor completo, funzioni raster base, 20 operazioni AI/mese, export standard, progetti illimitati con watermark discreto opzionale sui template premium.
**Pro (~9–12 €/mese):** AI illimitata (fair use), tutti gli strumenti raster, export HD/PDF/SVG, brand kit, template premium, nessun watermark, priorità sulle code AI.
**Regola d'oro:** il free deve essere davvero utile (è il marketing), il Pro deve far risparmiare tempo a chi lavora con le immagini.

## 7. Rischi principali e contromisure

1. **Scope infinito** ("può fare tutto") → la roadmap sopra è l'antidoto: ogni tappa spedisce qualcosa di usabile. Non si passa alla tappa dopo senza aver chiuso la precedente.
2. **Prestazioni raster nel browser** su immagini grandi → WebGL + OffscreenCanvas + worker; in futuro moduli WASM (lezione di Graphite/Photopea).
3. **Costi AI fuori controllo** → quote per utente free, cache dei risultati, modelli schnell/distilled.
4. **Concorrenza (Canva stessa, Photopea)** → il nostro angolo è "open, potente E bello, a prezzo onesto". E la nicchia italiana/europea come primo mercato è tutt'altro che presidiata.
5. **Un solo fondatore** → il progetto open core può attirare contributor; e ogni sessione qui vale come un piccolo team di sviluppo.

## 8. Prossime azioni concrete

1. ✅ Analisi repo (fatta — vedi documento Fase 1)
2. ▶ Prototipo nel workspace: vedere con i nostri occhi la base e la "miniera" raster (Fase 3, in corso)
3. Scegliere nome e dominio
4. Fork privato di Davronov + primo redesign
5. Definire la lista esatta delle 10 funzioni raster della Tappa 1, in ordine

---

*Nota: non sono un consulente legale né finanziario — per la scelta della licenza definitiva e la struttura societaria (necessaria prima di incassare abbonamenti) vale la pena un parere professionale una tantum.*
