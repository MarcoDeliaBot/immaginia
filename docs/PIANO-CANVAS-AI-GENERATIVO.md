# PIANO — Canvas AI generativo: il prompt che compone il foglio (voce 153→148)

**Scritto da ZCode il 13/9/2026 su misura di Marco («facciamola», massima cura).**
**Decisione che resta a Marco: solo il VAI.** Tutte le scelte tecniche sono qui,
prese e motivate.

---

## 1. COSA VEDRA L'UTENTE (in una frase)

Nel pannello dell'assistente (che esiste già) appare un campo di testo:
l'utente scrive *«manifesto per un concerto di rock»*, preme **Chiedi
all'AI**, e riceve delle proposte di layout (titolo, sottotitolo, zone
immagine) da **confermare o scartare** — come già fa l'assistente di oggi,
mai automatico, un solo Annulla.

---

## 2. COSA ESISTE GIÀ E VIENE RIUSATO (la regola del cantiere: non duplicare)

| pezzo | dove | stato |
|---|---|---|
| Lo schema della proposta (TelaAI, OggettoAI, LivelloProposto) | `src/features/editor/utils/ai-canvas.ts` | ✅ esiste, provato 10/0 |
| Il pannello proponi→conferma/scarta | `pannello-assistente-tela.tsx`, montato in ai-sidebar | ✅ esiste |
| Il canale LLM con tre posizioni (pagamento/gratuito/locale) | `src/lib/server/assistente-llm.ts`, `chiediAlModello()` | ✅ esiste, usato da planner-ai, blog-ai, assistenza |
| La catena dei modelli GRATUITI per i testi dell'editor | `src/lib/server/openrouter.ts` (`openrouterChat`) | ✅ esiste, in produzione (gli slogan: «fammi uno slogan per una pizzeria») |
| Il freno condiviso della quota | `bloccoQuota` (259), `OPERAZIONI_CARE`, `aiGiorno` dell'admin (269) | ✅ esiste |
| Il registro delle generazioni con opzioni | `registro-generazioni.ts` + opzioni (288) | ✅ esiste |

**Non si scrive nessun nuovo motore AI. Non si tocca il database.**

---

## 3. LE SCELTE TECNICHE (prese, con il perché)

### 3.1 Il motore: la catena GRATUITA, come gli slogan dell'editor
Il prompt del canvas è un testo innocuo («manifesto per un concerto») — la
stessa categoria degli slogan che già girano sulla catena gratuita di
OpenRouter (`openrouterChat`, zero costo per noi, modelli verificati vivi con
meccanismo di ricontrollo). **Costo per uso: 0 €.**
⚠️ Se un domani Marco vuole qualità superiore, l'interruttore esiste già
(`assistente-llm.ts` posizione «pagamento»): è una configurazione, non un
lavoro nuovo.

### 3.2 Il contratto: l'AI riempie LO SCHEMA CHE ESISTE
La rotta chiede al modello **solo JSON conforme a `TelaAI`/`OggettoAI`**
(titolo, sottotitolo, corpo, forma, immagine — con x/y/larghezza/altezza e
testo). Poi la rotta:
- estrae il primo blocco JSON dalla risposta (i modelli parlano prima del JSON),
- lo valida con uno schema zod STRICT: massimo 12 oggetti, tutti dentro i
  bordi del foglio (clamp), testi ≤ 200 caratteri, tipi solo dell'elenco;
- **qualsiasi difetto → non si applica niente**: la rotta risponde con i
  suggerimenti deterministici (`suggerisciPer`) e un flag `origine:
  "deterministica"` — il pannello lo dice onestamente («proposta locale, l'AI
  non ha risposto»).

### 3.3 Il freno: è una operazione cara normale
`"canvas-ai"` entra in `OPERAZIONI_CARE` con costo stimato **0** (catena
gratuita, precedente: la 286 con i modelli :free). Quindi: la quota
mese+giorno del piano si applica da sola, e **l'interruttore `aiGiorno`
dell'admin la spegne come tutte le altre** (269). Freno di raffica: 10/60 s.
Ogni chiamata riuscita si registra nel registro generazioni con
`opzioni: { prompt }` (idioma 288).

### 3.4 Il prompt di sistema (bozza, in `prompt-italiani.ts`)
«Sei un assistente di layout per un editor grafico. Ricevi il formato del
foglio e la descrizione di ciò che l'utente vuole. Rispondi SOLO con un JSON
valido, nessun testo fuori dal JSON, conforme a: {schema}. Regole: massimo 12
oggetti; il titolo in alto, grande; i testi brevi e veri (mai Lorem); tutto
dentro i bordi; usa solo i tipi ammessi.» Temperature 0,4 (serve varietà tra
le proposte; la lezione 0,2 dell'assistenza vale per le bozze ripetibili, non
qui). Max token 1500.

### 3.5 La vista: tre stati, mai automatico
Il pannello assistente ha: il campo prompt (max 300 caratteri, contatore),
il bottone **Chiedi all'AI**, lo storico «Suggerisci» (deterministico) che
resta. Stati: *sta scrivendo l'AI…* (disabilita il bottone) → proposta con
l'etichetta dell'origine (AI o locale) → conferma/scarta come oggi. Ogni
applicazione = un passo di Annulla (già così).

---

## 4. LA STRUTTURA DEL LAVORO (per l'esecutore — 2 sessioni)

**Sessione 1 — la rotta:**
1. `prompt-italiani.ts`: il prompt di sistema del canvas (§3.4) + lo schema
   zod `RispostaCanvas` (strict, §3.2).
2. `src/app/api/[[...route]]/canvas-ai.ts`: factory iniettabile (idioma
   `createSegmentaRoute`/286): auth → raffica 10/60 s → `bloccoQuota(c,
   "canvas-ai")` → chiama `openrouterChat` col prompt di sistema → parse+valida
   → consegna `{ origine: "ai", suggerimenti }`; su qualunque fallimento →
   `{ origine: "deterministica", suggerimenti: suggerisciPer(tela) }` con 200.
   Il corpo porta `{ prompt (≤300 char), larghezza, altezza, pagina? }`.
   `registraGenerazione` con opzioni `{prompt}` a chiamata riuscita.
3. `ai/quota.ts`: `"canvas-ai"` in `OPERAZIONI_CARE`; `ai/tetto.ts`: costo 0
   (precedente 286).

**Sessione 2 — la vista e le prove:**
4. `pannello-assistente-tela.tsx`: il campo prompt + bottone + i tre stati
   (§3.5); l'etichetta dell'origine su ogni proposta.
5. Chiavi i18n `canvasAi.*` (placeholder, bottone, errore, origine AI/locale)
   × 36 dizionari.
6. Prove (vedi §5) + cancelli + push.

---

## 5. LE PROVE RICHIESTE (uscite reali, come sempre)

- **Unitarie**: validazione zod (JSON buono; JSON rotto; oggetto fuori bordo →
  clamp; 13 oggetti → rifiuto; prompt 301 caratteri → 400); il fallback: il
  motore torna `null` → la risposta è `origine: "deterministica"` con i
  suggerimenti di `suggerisciPer` (non mai niente).
- **Rotte** (idioma 243/286, dipendenze iniettate, flag dove serve): Free a
  muro → 429 con ZERO chiamate al motore; Ultra → 200 con UNA chiamata;
  admin con `aiGiorno: 0` → bloccato (la 269 governa anche questa); motore
  che risponde spazzatura → 200 deterministica.
- **Strutturale**: la rotta chiama `bloccoQuota` (grep); il pannello non
  applica mai senza conferma (nessun set diretto sulla tela fuori dal
  conferma).
- **Browser (e2e)**: prompt → proposta AI → conferma → oggetti sulla tela →
  un solo onUndo; scarta → nessun cambiamento; senza chiave OpenRouter →
  proposta locale dichiarata.
- **Cancelli**: typecheck 0, lint 0, i18n 0 difetti, suite 0 rosse,
  coerenza 1036/1036 (o di più, se il giro cresce), budgets coi FAIL noti.

---

## 6. I COSTI (la risposta alla domanda di Marco)

| voce | numero |
|---|---|
| Costo per uso (catena gratuita) | **0 €** |
| Se un domani attivi la posizione «pagamento» | ~0,1–0,5 centesimi per uso (stima: 1–2k token ingresso, ~1k uscita su mini-modelli) |
| Tetto mensile | non serve un tetto in euro: la catena gratuita non fattura; la QUOTA (mese/giorno del piano) è già il limite, e l'admin la governa con `aiGiorno` |
| Rischio spesa fuori controllo | **zero con la posizione predefinita gratuita** |

**Perché non usciamo mai di tasca**: la posizione predefinita usa gli stessi
modelli gratuiti che già scrivono gli slogan dell'editor. Se Marco un giorno
passa alla posizione «pagamento», lo decide lui con un interruttore che esiste
già — e allora si aggiunge il tetto in euro.

---

## 7. NON IN QUESTO PIANO (dichiarato)

- Immagini generate dentro le proposte (è la famiglia livelli/outpaint: rotte
  e costi a parte).
- Più pagine/proposte multiple in una volta (una proposta per chiamata).
- La posizione «pagamento» attiva di default (resta la gratuita; il passaggio
  è una configurazione futura di Marco).
- Memoria delle conversazioni (ogni prompt è autonomo).

## 8. CONDIZIONI DI ARRESTO PER L'ESEUTORE

- La catena gratuita non risponde su NESSUN modello (elenco morto): arresto e
  misura — non si passa alla posizione pagamento da solo.
- Il pannello o lo schema di ai-canvas non sono come descritto: misura e
  riporta.
- La coerenza non dice 1036+ (il giro cresce): arresto.
