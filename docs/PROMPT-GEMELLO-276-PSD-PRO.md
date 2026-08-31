# PROMPT — VOCE 276: Export PSD solo PRO con la corona (+ soppressione della riga doppia)

> Assegnato al **Gemello 1** il 30/8 (riassegnato da ZCode la sera stessa: il lavoro non richiede ChatGPT — le decisioni sono chiuse nel prompt, resta esecuzione accurata). Presa scritta nella tavola PRESE
> di `ROADMAP.md`. Lavori su un ramo nuovo partendo da `origin/main` fresco:
> `gemello/276-psd-pro`. Consegni con commit pushati (Regola 23 di CLAUDE.md:
> la ricevuta è il commit ispezionabile, non la descrizione di ciò che avresti
> fatto). NON fondere su `main`: la fusione la fa ZCode dopo la verifica.

## 1. Il fatto (perché questa voce esiste)

Il menu Esporta dell'editor ha **DUE righe «File di Photoshop (.psd)»** con la
medesima etichetta e descrizione (`t("navbar.download.psd")` /
`t("navbar.download.psd.desc")`), in `src/features/editor/components/navbar.tsx`:

- **RIGA A — da TOGLIERE**: `icon={FileImage}`, `bg="bg-purple-100"`, chiamata
  nuda `onClick={async () => { await editor?.savePsd(name); }}` — senza toast,
  senza caricamento pigro. È il relitto della fusione della voce 240 (commit
  `40c66881`: si adottò il motore della gemella ma la sua riga di menu restò).
  Sta fra la riga «Generazione in serie» e «Documento PDF».
- **RIGA B — da TENERE**: `icon={Layers3}`, `bg="bg-violet-100"`, con toast
  loading/success/error e caricamento pigro (commento «Voce 240» nel codice).
  Sta dopo «PowerPoint (.pptx)». **Questa è la riga buona e resta quella.**

Entrambe chiamano lo stesso `editor?.savePsd(name)` →
`src/features/editor/utils/editor-exporters.ts` → `src/features/editor/utils/psd-export.ts`
(ag-psd, lato client). Il motore NON si tocca.

## 2. Le decisioni di Marco (30/8) — non sono negoziabili

1. **Resta una sola riga PSD**, quella con l'icona a livelli (RIGA B).
2. **L'export PSD diventa funzione PRO** (solo utenti paganti), con la **nostra
   corona** in stile Canva.

## 3. Le decisioni tecniche prese da ZCode (già chiuse, non riaprirle)

### 3.1 Il permesso è `puoAprire`, NON `shouldBlock`

Usa `usePaywall()` da `@/features/subscriptions/hooks/use-paywall` — leggine
l'intestazione: è la legge del blocco morbido (30/7, decisione di Marco). Chi è
«in ritardo» col pagamento «può aprire, modificare e **scaricare** quello che ha
già fatto». L'export PSD è esattamente questo: **scaricare** il progetto aperto.
Quindi:

```ts
const { isLoading, puoAprire, triggerPaywall } = usePaywall();
const bloccato = !isLoading && !puoAprire;
```

⚠️ NON usare `shouldBlock`: mentre l'abbonamento carica vale `true` (la corona
sballeggerebbe a ogni apertura) e per i «in ritardo» varrebbe `true` contro la
legge scritta nell'hook. ⚠️ I permessi li decide il SERVER
(`permessiAbbonamento`): qui si LEGGONO, non si ricalcolano — è scritto
apposta nell'hook, non introdurre controlli locali sul piano.

⚠️ Con la **beta aperta** il server dice «attivo» a tutti (lo dice il
documento dell'hook): la corona non si vede e il PSD resta aperto per tutti —
come già per i template Pro. È voluto, non è un difetto. Quando la beta si
chiude, il cancello si stringe da solo. Scrivilo nel commento del codice.

### 3.2 La corona (stile Canva) quando `bloccato`

- Icona `Crown` di `lucide-react`, stile già in casa:
  `className="size-5 fill-yellow-500 text-yellow-500"` (è quella di
  `src/app/(dashboard)/template-card.tsx:109`; nel menu va bene `size-4`).
- Va **aggiunta alla riga PSD quando `bloccato`**, dopo il titolo, con
  `data-testid="psd-pro-crown"` e un `title` accessibile con la chiave i18n
  nuova (§3.4). Nascosta per chi è dentro (`aria-hidden` non serve se
  non la renderizzi: non renderizzarla proprio).
- Estendi `MenuRow` con una prop opzionale `corona?: boolean` (il componente è
  nello stesso `navbar.tsx`, attorno alle righe 195–235, accanto a
  `BADGE_STYLES`): `corona && bloccato` → renderizzi la corona. Il punto di
  render è dopo il titolo, prima della descrizione. NON usare lo slot
  `badge` (è una pillola di testo, la corona di Canva è un'icona).

### 3.3 Il clic

- `bloccato` → `triggerPaywall()` (apre la finestra d'abbonamento esistente,
  stessa usata dalle sei superfici che già la usano) e **non** chiamare
  `savePsd`.
- `!bloccato` → il percorso attuale della RIGA B intatto (toast + caricamento
  pigro).
- `isLoading` → il clic è un no-op (eviti l'effetto scala sulla corona e la
  corsa: un abbonato che clicca prima dell'idratazione non deve vedere il
  paywall).

### 3.4 i18n — UNA chiave nuova ×37

`"navbar.download.pro"`:
- en: `"Pro feature"` — it: `"Funzione Pro"`
- Aggiungila a TUTTI i 37 dizionari in `src/lib/i18n/` (i 36 file delle lingue
  + `en.ts`; i file `en-*.ts` a tema e `chiavi.ts`/`extra.ts` non la vogliono —
  lo dice il cancello). Traduzioni vere, non inglese di ripiego: il gate
  `test:i18n` se ne accorge e l'alfabeto sbagliato è rosso.

### 3.5 Peso

`navbar` è nel bundle iniziale. `Crown` è un'icona lucide tree-shaken, ma la
regola è misurare: gira `npm run test:budgets` e riporta il numero nel commit.
Se il tetto gzip salta, **FERMATI e segnala** (la decisione del tetto è di
Marco/ZCode, non alzi il tetto da solo).

## 4. Le prove che devi scrivere (prima il rosso, poi il verde)

Nuovo file `e2e/test-psd-pro-276.mjs` (parte col solito impianto di
`e2e/run.mjs`, `BASE_URL` da `e2e-base.mjs`):

1. **Doppione sparito**: aperto il menu Esporta su `/demo`, il conteggio delle
   righe con l'etichetta PSD è **esattamente 1**. (Seleziona per testo del
   titolo della riga — la prova può nominare il testo SOLO se fissa la lingua:
   vedi sotto.)
2. **Bloccato**: con l'abbonamento mockato a «non attivo» (copia l'idioma di
   mock di `/api/subscription` da una prova esistente che prova il paywall dei
   template Pro — cerca in `e2e/` chi route-a l'endpoint della sottoscrizione),
   la corona `[data-testid="psd-pro-crown"]` è visibile; il clic sulla riga PSD
   apre la finestra d'abbonamento (testid della modal) e **non** parte alcun
   download.
3. **Dentro**: con l'abbonamento mockato attivo, niente corona; il clic fa
   partire l'export (basta intercettare l'URL blob/download, non serve il file
   vero — per il file vero c'è già `smoke-psd-export.mjs`, che NON si tocca:
   passa da `window.__ed.savePsd` e verifica il motore, per contratto ignora il
   menu).

⚠️ Regola del cancello `test:prove-tradotte`: una prova non deve dipendere da
una parola tradotta. Se ti serve nominare l'etichetta della riga (punto 1),
fissa la lingua con `localStorage.setItem("immaginia.lang", "it")` in
`addInitScript` (idioma in `e2e/smoke-account-limitato.mjs:39-44`). Meglio
sempre agganciarti a `data-testid`: se `MenuRow` non ne ha uno per il titolo,
aggiungi `data-testid="export-psd-riga"` alla riga PSD e usa quello.

## 5. I cancelli da fare girare prima di dichiarare consegnato

```
npm run typecheck            # 0 errori
npm run lint                 # 0 warning
npm run test:i18n            # 0 difetti (chiave nuova ×37)
npm run test:prove-tradotte  # 3/3
npm run test:budgets         # riporta i numeri, non alzare tetti
npm run test:roadmap-consistency
node e2e/run.mjs e2e/test-psd-pro-276.mjs   # 3/3
node e2e/run.mjs e2e/smoke-psd-export.mjs   # resta verde (motore intatto)
```

## 6. Registri — cosa scrivi TU e cosa NON toccare

- NON toccare `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md` né
  `scripts/check-roadmap-consistency.mjs`: la voce 276 è GIÀ registrata
  (ordine posizione 113, CODA_CANONICA, coda di STATO). La ricevuta di
  consegna la scrive ZCode alla fusione.
- NON toccare gli 8 test unitari rossi pre-esistenti (sono debito noto,
  esistono identici su `origin/main`).
- NON indebolire alcun gate, nessuna prova esistente.

## 7. Ricevuta attesa

Commit (o commit) sul ramo `gemello/276-psd-pro`, pushati su `origin`, col
messaggio che nomina: la voce 276, la riga tolta e quella tenuta, il permesso
scelto (`puoAprire`) col motivo in una riga, i numeri dei cancelli (tsc, lint,
i18n, prove-tradotte, budgets, e2e 3/3 + smoke). Poi scrivi l'esito a Marco:
hash dei commit + esito dei cancelli, verbatim.
