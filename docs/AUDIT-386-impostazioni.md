# AUDIT 386 — L'AUDIT DI COMPLETEZZA DELLE IMPOSTAZIONI (voce 209-r)

**14 settembre 2026** · lettera 386 del giro 377-404 · ramo
`claude/386-audit-impostazioni` · misurato su build di produzione
(`NEXT_PUBLIC_E2E=true`, `next start`) con la passeggiata in browser
`scripts/audit-impostazioni-386.mjs`.

---

## 1 · Il censimento (quante sezioni sono, davvero)

Il pannello Impostazioni dell'editor contiene **12 sezioni** nello stesso
idioma (`CollapsibleSection`, stato per-sezione in
`localStorage["immaginia.props.collapsed.<id>"]`):

| sezione (id) | cosa contiene | backend delle preferenze |
|---|---|---|
| `sheet` | larghezza/altezza foglio, magic resize | progetto (salvataggio) |
| `rail` | la barra laterale | — (informativa) |
| `aspetto` | la pillola del tema (giorno/notte/sistema) | `localStorage["immaginia.tema"]` + cookie |
| `pannelli` | le tre schede nascoste (pagine, dock, barra) | hook `useEditorPanels` (localStorage) |
| `grid` | griglia: dimensione, bleed, snap | progetto |
| `spellcheck` | il correttore ortografico on/off | localStorage |
| `guides` | le guide | progetto |
| `stampa` | unità cm/DPI, bleed di stampa (voci 372/373) | progetto |
| `helpers` | gli aiuti visivi | progetto |
| `background` | il colore di sfondo | progetto (`editor.changeBackground`) |
| `language` | la lingua dell'interfaccia | `localStorage["immaginia.lang"]` |
| `watermark` | la filigrana (pannello dedicato) | progetto |

Il blocco del giro diceva «12+ sezioni»: **sono 12** (11 nella sidebar più il
pannello filigrana, che porta la sua `CollapsibleSection`).

## 2 · I risultati dell'audit (uscite reali)

Per ognuna delle 12 sezioni, tre verifiche: **presenza** (il pulsante-titolo
`sec-<id>` con `aria-expanded`), **apertura** (il clic apre/chiude il corpo),
**memoria** (chiusa → ricarica → resta chiusa; aperta → ricarica → resta
aperta).

```
presenza + apertura + memoria (chiusa→ricarica→chiusa, aperta→ricarica→aperta):
  ✅ su tutte e 12 le sezioni: sheet, rail, aspetto, pannelli, grid,
     spellcheck, guides, stampa, helpers, background, language, watermark
PREFERENZE PERSISTENTI (toggolo → ricarico → verifico):
  ✅ pannelli: il toggle dock sopravvive al ricaricamento (true → false)
  ✅ correttore: il toggle sopravvive (chiave localStorage dedicata)
  ✅ aspetto: la pillola cambia il tema del documento (giorno → notte)
     e la scelta è ricordata (localStorage «notte»)
ORFANI:
  ✅ nessuna chiave di collasso orfana (nessuna
     immaginia.props.collapsed.* senza la sua sezione viva)
audit impostazioni: 53 OK, 0 FAIL
```

Le preferenze legate al **progetto** (foglio, griglia, sfondo, stampa,
helpers, filigrana) vivono con il documento: sopravvivono al salvataggio del
progetto, non a un ricaricamento senza salvataggio — è il contratto di ogni
editor (lo stato del disegno non è una preferenza).

## 3 · La cura consegnata con l'audit (una, piccola)

**`aria-pressed={on}` sul Toggle delle Impostazioni** (`settings-sidebar.tsx`).
L'audit l'ha colta misurando: i toggle di sezione (pannelli, correttore,
helpers, stampa) sono controlli di stato senza stato annunciato — uno screen
reader sentiva «Pagine, pulsante» senza sapere se è attivo. Zero cambiamento
visivo; l'attribuzione booleana entra nel://DOM semantico.

## 4 · I test delle preferenze (verdi)

- `e2e/test-settings-collapse.mjs`: **15/15** ✓
- `e2e/test-props-collapse.mjs` (lo stesso idioma nel pannello proprietà): **11/11** ✓

## 5 · Scostamenti dichiarati (nessuno blocca)

- Il blocco diceva «12+ sezioni»: sono **12 esatte** (il «+» era l'approssimazione).
- `test-settings-collapse.mjs` elenca nove sezioni vecchie e non cita
  `stampa`/`aspetto`/`pannelli`: è **verde** perché quelle nove esistono tutte,
  ma la sua lista non è il censimento attuale — l'audit di questa lettera
  (scripts/audit-impostazioni-386.mjs, tavola sopra) la sostituisce come mappa.
- La prova dell'anteprima dello sfondo/thema usa le etichette tradotte
  («Chiaro»/«Scuro»): i selettori dell'audit le accettano case-insensitive.

## 6 · Fonti e strumenti

- Passeggiata: `scripts/audit-impostazioni-386.mjs` (53 verifiche, JSON in
  `docs/prove/386/audit-risultati.json`)
- Preferenze: `e2e/test-settings-collapse.mjs` 15/15 ·
  `e2e/test-props-collapse.mjs` 11/11
- Sorgente: `settings-sidebar.tsx` (12 sezioni), `collapsible-section.tsx`
  (l'idioma comune: stato in `localStorage`, aria-expanded, sommario da chiusa)
