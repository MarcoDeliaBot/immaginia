# LETTERA 335 — Il gemello si verifica senza aprire il browser

Destinatario: **Gemello 1**, in coda dopo la 334.

## Stato reale — voce di puro backlog, MAI misurata

Nessuna misura precedente. **Ipotesi Cervello, NON confermata**: oggi la verifica del lavoro degli esecutori passa spesso da un browser reale (Playwright/Chromium) — questa voce chiede un modo di verificare SENZA aprirlo, probabilmente test più rapidi (unit/integration) dove il rendering visivo non è necessario.

## Cosa chiedo

1. **Passo 1, obbligatorio**: misura come si verifica oggi (leggi — NON modificare — gli script in `package.json`: «test», «e2e», «playwright»; misura quanto impiega oggi un giro di verifica browser tipico).
2. Capisci COSA della verifica richiede davvero il browser (rendering visivo, interazione con il canvas Fabric.js) e cosa potrebbe essere verificato senza (risposte API, stato dei dati, logica pura). Proponi quali test esistenti potrebbero migrare a un livello più leggero.
3. **Non è richiesto eliminare la verifica browser per tutto** — solo dove è oggi usata per cose che non hanno bisogno del rendering visivo. Dichiara la portata reale prima di migrare qualunque test.

## Nota di territorio

Infra/tooling di sviluppo interno, non tocca il prodotto rivolto agli utenti — nessuna sovrapposizione nota con le altre lettere di questo giro.

## Territorio — tocca SOLO

- La suite di test/verifica interna (non i file applicativi che testa, salvo estrarne asserzioni in una forma più leggera)

## Non toccare

- `package.json` — VIETATO modificarlo, solo lettura per misurare gli script esistenti
- `scripts/tabellone-criteri.mjs`, `scripts/check-roadmap-consistency.mjs` — nella lista permanente, non toccarli nemmeno se la migrazione dei test ti sembra collegata

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se la portata reale supera un fix incrementale (es. richiederebbe riscrivere l'intera suite di test): fermati, riporta la stima, non procedere senza conferma.
- Se modificare `package.json` risultasse necessario per qualunque motivo: fermati, dichiara, non farlo comunque — è vietato in permanenza.

## Ricevuta attesa

- Cosa verifica oggi via browser (elenco) e quanto impiega.
- Cosa hai migrato e a quale livello, con tempo di verifica prima/dopo.
- Diff completo.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
