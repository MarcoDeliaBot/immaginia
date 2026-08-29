# PROMPT — VOCE 264: Admin, stili di testo — anteprima in tempo reale + sezione collassabile

> IMPORTANTISSIMO per Marco (30/8, con screenshot). Da ZCode a chi prende la
> voce. Regole fisse: worktree tuo, branch tuo (Regola 20), commit
> **MarcoDeliaBot**, push del branch PRIMA della ricevuta (Regola 23), MAI
> fondere o pushare su main — verifica e pubblicazione sono di ZCode.
> Zero dipendenze nuove; solo token del tema; `data-testid` su tutto;
> etichette nuove in 36 dizionari (traduzioni vere); budget peso invariato.

---

## LO STATO OGGI (file e righe verificate)

`src/app/admin/admin-text-styles-section.tsx`:
- la sezione è un `<section className="rounded-xl border bg-card p-4" data-testid="admin-text-styles">` — **non collassabile**;
- la LISTA degli stili ha già una mini-anteprima (riga ~127: span con
  `fontFamily: dati.titleFont, fontWeight: dati.titleWeight, color: dati.titleColor`);
- l'EDITOR di uno stile (riga ~182) è un **textarea JSON nudo** con
  `JSON.parse(riga.json)`: si scrive
  `{"id":"bold","titleFont":"Anton","bodyFont":"Roboto","titleWeight":400,...}`
  a mano, si preme «Salva modifiche» e si prega. Marco: «devi aggiungere un
  anteprima in tempo reale» + «Stili di testo deve essere collaps come tutti
  gli altri».

## CURA A — ANTEPRIMA IN TEMPO REALE NELL'EDITOR

1. Accanto (o sopra) il textarea, un **riquadro di anteprima** che mostra:
   - il TITOLO di esempio reso con `titleFont`, `titleWeight`, `titleColor`;
   - una riga di CORPO di esempio con `bodyFont`, `bodyWeight`, `bodyColor`;
   - un accento con `accent` (una parola evidenziata o un elemento decorativo);
   - l'allineamento `align` applicato.
2. L'anteprima si aggiorna **a ogni battitura** nel textarea: prova `JSON.parse`
   a ogni input con try/catch — JSON invalido = l'anteprima resta all'ultimo
   stato valido e un messaggio discreto dice «JSON non valido» (mai un crash).
3. I font si rendono con le famiglie **self-hosted** già in `fonts.css`: se il
   JSON nomina una famiglia non dichiarata, l'anteprima lo dice («font non
   tra i nostri») invece di fingere.
4. **Meglio ancora (la cura vera)**: sopra il JSON, i **campi strutturati** —
   select del font titolo e del font corpo (solo le 155 famiglie
   self-hosted con i pesi dichiarati in fonts.css), select pesi, color picker
   nativi per titleColor/bodyColor/accent, select allineamento. I campi
   scrivono nel JSON (una sola sorgente di verità: lo stato dell'oggetto
   stile, serializzato nel textarea). Il JSON resta visibile come «vista
   avanzata» per chi lo vuole.
5. `data-testid`: `admin-style-preview`, `admin-style-preview-title`,
   `admin-style-preview-body`, `admin-style-font-title`, ecc.

## CURA B — SEZIONE COLLAGGABILE

6. «Stili di testo» si apre/chiude come le altre sezioni di Admin: riusa lo
   STESSO componente/pattern di collasso delle sezioni sorelle della pagina
   `/admin` (guarda come fanno AdminLimitiSection/AdminTemplatesSection o il
   wrapper della pagina) — nessuna invenzione.
7. Lo stato aperto/chiuso può ricordarsi in localStorage come fanno le altre
   superfici (`admin.textStyles.collapsed`), senza mai nascondere il pulsante
   «Aggiungi stile» quando la sezione è aperta.
8. `data-testid="admin-text-styles-toggle"` sul comando di collasso.

## I18N

Eventuali etichette nuove (anteprima, vista avanzata, font non dichiarato,
JSON non valido) in **36 dizionari** con traduzioni vere — `test:i18n` a 0
difetti.

## PROVE (la lista di ZCode)

1. `e2e/smoke-admin-stili-anteprima.mjs` (agganciata alla catena smoke in
   package.json): apri /admin → sezione Stili di testo → collassa e riapri →
   «Aggiungi stile» → modifica il titleFont nel JSON → l'anteprima cambia
   fontFamily → scrivi JSON rotto → messaggio, nessun crash → color picker →
   il colore dell'anteprima cambia.
2. Unit: la funzione che normalizza il JSON dello stile (campi mancanti,
   pesi non numerici, font non dichiarato) provata per intero.
3. typecheck 0, lint 0, i18n 0, budget peso PASS (nessun font aggiunto),
   coerenza e `npm run lista` verdi.

## DEFINIZIONE DI FINITO

Marco apre /admin, collassa «Stili di testo» come le altre sezioni; apre uno
stile, cambia il font del titolo da un menu: l'anteprima mostra il titolo
reso con quel font **mentre** sceglie; salva e l'editor dell'app lo mostra
identico. Consegna sul TUO branch, spinta, ricevuta nella voce 264 — poi
pubblica ZCode.
