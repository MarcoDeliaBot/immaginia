# CONTINUA.md — Stato del progetto Immaginia (per riprendere il lavoro)

> Aggiornato: 16 luglio 2026. Questo file È la memoria del progetto.
> Chi riprende (umano o AI) legga questo prima di toccare qualsiasi cosa.

## Cos'è
**Immaginia** (immaginia.vercel.app → futuro immaginia.com): editor grafico web
gratuito. Canva per facilità + strumenti Photoshop/GIMP + AI integrata.
Proprietario: Marco (marco.delia@gmail.com, login anche marco.roma@gmail.com).

## Regole vincolanti (NON negoziabili)
1. **Solo AI gratuite**: immagini via Hugging Face router (FLUX.1-schnell),
   testo via OpenRouter modelli `:free`. Mai API a pagamento.
2. **Licenze**: MIT/Apache/BSD = codice riutilizzabile ("Arsenio Lupin del
   codice"). GPL/AGPL/CC-NC = SOLO ispirazione, mai codice.
3. **Un punto per volta**, con verifica playwright e progressi visibili.
   Ogni funzione mancante ha un task numerato: MAI perdere pezzi.
4. Marco decide grafica/prodotto; la tecnologia la decide chi sviluppa.
5. Rispondere in italiano. Business: Free generoso + Pro 9,90€/mese
   (early adopter 4,90€ a vita, primi 500). Email: info@immaginia.com.

## Stack
Next.js 14.2.4 (App Router) + React 18 + TS · Fabric.js 5.3 · Hono API ·
Drizzle + Neon Postgres · NextAuth · UploadThing · Tailwind/shadcn · bun.
Deploy: push su `main` → Vercel automatico. **Il remoto è la fonte di verità.**
Verifica locale: `bun run build` → `bun run start -p 3000` → playwright
(executablePath /opt/pw-browsers/chromium-*/chrome-linux/chrome) su /demo.
GOTCHA: textbox JSON richiede `"styles":{}` · `name` interno riservato
(clip/guide/group/table/chart/vignette) — i nomi utente vanno in `label` ·
pkill del server: usare pattern `next[-]server` (altrimenti uccide se stesso).

## Fatto (16/7/2026) — copertura Canva dal 26% al 52%
Griglia/retine + righelli + guide (#55) · calamita e allinea/distribuisci (#56)
· raggruppa/blocca (#60) · ritocco foto: slider, crop flip-aware, specchia (#59)
· effetti testo 8 + curva (#57) · tipografia: spaziatura/interlinea/AA + 12
font fontsource (#58) · 48 icone vettoriali (#63) · duotone+vignetta (#66) ·
resize magico (#47) · traduci (#29) · riscrivi (#34) · OCR tesseract CDN (#26)
· upscale Swin2SR in-browser (#64) · SVG VERO + PNG trasparente gratis (#65)
· Magic Design v1 con fallback locale (#43 parziale) · recupero password con
token HMAC monouso (#71) · rinomina livelli + rotazione Shift+badge (#72) ·
grafici vettoriali barre/torta/linee (#62) · cornici clipPath (#61) · PWA base
(#49 parziale) · tabelle + collage automatico (#73) · fix duplicate race,
fix gradient crash (getActiveFillColor), fix contextTop null in export.
Il file `immaginia-audit-canva.html` (consegnato a Marco in chat) è la mappa
punto-per-punto vs Canva: 70 fatte · 15 parziali · 50 mancanti.

## Prossimi task (in ordine consigliato)
- **#28 Apri PDF sul foglio** — CODICE FATTO (File → Apri PDF, input nativo,
  src/lib/pdf-import.ts con pdf.js da CDN). DA VALIDARE SUL SITO LIVE: nel
  sandbox il browser non raggiunge jsdelivr (stesso limite di OCR/upscale,
  che in produzione funzionano). Se il toast resta su "Apro il PDF…" c'è
  da controllare la console del browser.
- **#74 FABBRICA TEMPLATE AUTONOMA via n8n** (visione di Marco, 16/7):
  Google Trends → LLM si auto-interroga sulle esigenze clienti → naviga
  siti design per ispirazione (MAI file protetti) → prompt auto-costruiti
  → Magic Design genera migliaia di template → POST /api/templates/ingest
  (endpoint da creare, protetto da chiave). n8n self-hosted = gratis;
  serve Marco per l'hosting (docker). Pezzi solo-AI: endpoint ingest,
  prompt di auto-interrogazione, workflow n8n esportabile (.json).
- **#69 Sticker/illustrazioni** (unDraw/openclipart, verificare licenze).
- **#35 Multi-pagina** (grosso: array di stati JSON + navigazione pagine).
- **#76 LIVELLI MAGICI** (Marco, 16/7): immagine piatta → livelli
  modificabili. V1: tesseract box→textbox + patch sfondo semplice;
  V2: SlimSAM (Xenova, in-browser) + inpainting condiviso col #23.
- **#23 Motore Gomma Magica** (inpainting: MI-GAN onnx ~30MB MIT oppure
  HF Space Gradio gratuito; LaMa 200MB troppo pesante in-browser).
- **#67 Echo/Glitch testo** (servono ombre multiple: override render).
- **#39-42 Business** (cartelle/team/pipeline: servono migrazioni DB —
  pattern collaudato: rotta one-shot con chiave → deploy → chiamata → rimozione).
- **#53 cronologia versioni** (tabella snapshots) · **#36 tema scuro** ·
  **#20 presentazioni** · **#9 video** (Tappa 3).

## Servono le mani di MARCO (non fare da soli)
- `RESEND_API_KEY` su Vercel → attiva le email di recupero password
  (resend.com gratuito; poi verificare dominio per info@immaginia.com).
- **#51 Stripe**: chiavi + webhook (paywall già pronto con allowlist owner in
  subscriptions.ts).
- **#52 OAuth Google/GitHub + dominio immaginia.com** (console Google, DNS).

## Credenziali/ambiente
Env su Vercel: DATABASE_URL, NEXTAUTH_*, HF_TOKEN, OPENROUTER_API_KEY,
UNSPLASH_ACCESS_KEY, UPLOADTHING_*, OWNER_EMAILS. In locale .env parziale
(no chiavi AI → le rotte AI si provano in produzione da loggati).
