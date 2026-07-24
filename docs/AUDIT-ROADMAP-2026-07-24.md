# Audit degli stati della roadmap — 24 luglio 2026

Questo documento registra il confronto fra roadmap, memoria, cronologia Git,
codice corrente e test. Serve a evitare che una fotografia storica venga
scambiata per la coda operativa attuale.

## Regola usata

L’ordine delle prove è:

1. codice presente su `main`;
2. test automatici e quality gate;
3. commit che ha introdotto il lavoro;
4. release correnti in cima a `ROADMAP.md` e `CONTINUA.md`;
5. blocchi storici, utili come memoria ma non come stato attuale.

Un task è **completato** quando il risultato richiesto esiste nel prodotto e ha
una prova ripetibile. È **parziale** quando il nucleo esiste ma la stessa voce
comprende esplicitamente ulteriori risultati non ancora costruiti.

## Risultato richiesto: copia/incolla fra progetti

**Stato corretto: ✅ completato.**

- Commit di introduzione: `920275f`.
- Implementazione: `src/features/editor/hooks/use-clipboard.ts`.
- La copia conserva un clone Fabric veloce in memoria e un payload
  `__immaginia_clipboard_v1` in `localStorage`.
- Il payload usa `JSON_KEYS`, quindi conserva proprietà custom, immagini,
  gruppi, gradienti, effetti, link e metadati.
- Una seconda istanza dell’editor, priva del ref React della prima, usa
  `fabric.util.enlivenObjects` per reidratare l’elemento.
- Nuova regressione durevole:
  `e2e/test-clipboard-cross-project.mjs`, **6/6**.
- Il test apre due editor distinti e verifica versione del payload, metadati,
  forma/colore, proprietà custom e offset degli incolli successivi.
- Il test è collegato alla suite Editor eseguita dalla CI.

La roadmap principale e quella pubblica lo indicavano già tra i lavori
consegnati. L’incoerenza era in un paragrafo storico di `CONTINUA.md`, che
descriveva ancora la situazione precedente al commit, e nell’assenza di un test
automatico dedicato. Entrambi i punti sono stati corretti.

## Confronto aperti/chiusi

| Voce trovata come aperta in una sezione vecchia | Evidenza corrente | Stato corretto | Parte che resta davvero aperta |
|---|---|---|---|
| Auth.js da aggiornare | dipendenze patchate; audit runtime 0 | ✅ Chiuso | OAuth/SMTP reali e pentest sono task diversi |
| Coverage e smoke non collegati | coverage ranking e 10 smoke nel workflow Quality | ✅ Chiuso | DB staging e smoke live non mutanti |
| Lista Dashboard legge tutto il JSON | selezione metadata, `pageCount` DB, endpoint miniatura | ✅ Chiuso | storage esterno e migrazione asset |
| Telemetria S5.0 tutta da fare | impression, posizione/versione, KPI, funnel, errori, performance | 🟡 Nucleo fatto | feedback esplicito e lineage |
| Root autenticata e route locali | `/`→Dashboard per autenticati; quattro route mercato e fallback | ✅ Chiuso | editoriale completo e nuovi alfabeti |
| Homepage/hreflang/sitemap | canonical, hreflang, `x-default`, OpenGraph e sitemap | 🟡 Nucleo fatto | traduzione integrale delle sezioni lunghe |
| MUSA V0 da fare | `musa-v1.0`, A/B stabile, telemetria e replay Admin | ✅ V1 chiusa | V2 visuale/personalizzata e calibrazione reale |
| Quest V1 da fare | 37 traguardi server-side, livelli, percorsi, XP e trofei | ✅ V1 chiusa | challenge, attestati e notifiche V2 |
| Secondo refactoring Editor/Properties | importatori e sezioni estratti, budget bloccanti | ✅ Chiuso | terzo split progressivo |
| Snapping/guide/history da confrontare | hardening + test history 10/10 e guide 12/12 | ✅ Chiuso | command-history V2 |
| Modello plugin da fare | manifesto tipizzato e gate contratto/UI | ✅ Fondazione chiusa | SDK/marketplace terzi |
| Pannello Stili da fare | `styles-sidebar.tsx`, 14 palette e font pairing | ✅ Chiuso | nuove collezioni editoriali |
| Pannello Sfondi da fare | `background-sidebar.tsx`, colori/foto/recenti e test 11/11 | ✅ Chiuso | espansioni, non il pannello base |
| Condivisione e versioni da fare | C1–C3: link, ruoli, commenti, approvazione, snapshot/restore | ✅ Nucleo chiuso | team, inviti email, Kanban, realtime C4 |
| MUSA/Quest ancora mancanti per app | entrambe presenti nella Dashboard/PWA | ✅ Quella parte è chiusa | QA fisica, touch rapido e Capacitor/store |

## Coda canonica rimasta

Questi non sono falsi aperti: non risultano implementati integralmente.

1. DB di staging e smoke produzione non mutanti.
2. Terzo split Editor/Social/Admin e ulteriore riduzione dei tipi deboli.
3. Rate-limit distribuito e console antifrode/moderazione.
4. MUSA V2 e calibrazione A/B con dati beta reali.
5. Quest V2: challenge, notifiche e attestati.
6. Traduzione editoriale completa; poi arabo/RTL e CJK.
7. Team, Kanban professionale e approvazioni.
8. Sottotitoli temporizzati nello Studio Video.
9. Preparazione Capacitor e checklist store.
10. Portfolio, critica strutturata, opportunità e automazioni n8n.

## Protezioni contro nuove divergenze

- `scripts/check-roadmap-consistency.mjs` confronta la versione fra roadmap
  principale, route pubblica, `STATO.html`, archivi ed E2E.
- Lo stesso controllo verifica gli stati canonici di clipboard, root,
  MUSA/Quest, guide/plugin, Stili/Sfondi e versioni.
- `e2e/test-roadmap.mjs` verifica che la roadmap pubblica esponga la nuova
  versione e mostri il riallineamento.
- `e2e/test-clipboard-cross-project.mjs` rende ripetibile il caso specifico che
  ha originato questo audit.
