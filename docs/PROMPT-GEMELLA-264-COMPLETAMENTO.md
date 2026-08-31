# PROMPT — VOCE 264 COMPLETAMENTO: l'anteprima live manca sui Preset di effetto

> Marco ha aperto un **Preset di effetto** (BEACH) in Admin → Stili di testo e
> ha visto ZERO anteprima. Il tuo lavoro di ieri (`af09a56e`) ha consegnato
> l'anteprima live SOLO per le «Coppie tipografiche»: il codice dice
> `{forma.tipo === "coppia" && parsed && (` — per i preset il blocco non
> parte. Regole: branch tuo, MarcoDeliaBot, push prima della ricevuta
> (Regola 23), fusi e pubblicati da ZCode.

## LA CURA (piccola e precisa)

Nel file `src/app/admin/admin-text-styles-section.tsx`, il blocco anteprima
(~riga 305, `data-testid="admin-style-preview"`) oggi parte solo se
`forma.tipo === "coppia"`. Estendilo ai preset:

1. Per `forma.tipo === "preset"` renderizza l'anteprima usando i dati CHE IL
   JSON HA GIÀ — non serve inventare nulla. Il JSON di un preset porta:
   `text` (il testo), `fontFamily`, `fontWeight`, `fontSize`, `fill` (colore)
   e `previewCss` (fontFamily, fontWeight, fontSize, color, textShadow,
   letterSpacing). Renderizza uno span con `previewCss` intero + fallback a
   `fontFamily/fontWeight/fill` se `previewCss` manca.
2. JSON malformato: comportamento identico alle coppie (resta l'ultimo stato
   valido + messaggio discreto) — riusa la stessa funzione, non duplicare.
3. `data-testid="admin-style-preview-preset"` per l'anteprima dei preset.
4. La smoke `e2e/smoke-admin-stili-anteprima.mjs` (se il nome è diverso,
   quella che esiste): estendila — apri un PRESET di effetto, modifica
   `previewCss.color` o `fill` nel JSON, pretendedi che l'anteprima segua; poi
   JSON rotto → nessun crash.

## CANCELLI

Solo il componente Admin + la sua smoke. Nessuna dipendenza nuova. Il peso
non cresce (è rendering di dati già presenti).

## FINITO

Marco apre un preset di effetto, tocca il JSON (o i campi), e vede il testo
reso con bagliore/colore/font aggiornarsi a ogni battitura — per ENTRAMBI i
tipi. Push prima della ricevuta (Regola 23), ricevuta nella voce 264 che resta
🟡 finché ZCode non verifica e pubblica.
