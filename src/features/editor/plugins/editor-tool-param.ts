// ─────────────────────────────────────────────────────────────────────────────
// IL NOME DEL PARAMETRO `?strumento=`, DA SOLO (7/8, voce 82).
//
// ── PERCHÉ È IN UN FILE SUO ──
// È una costante di una riga, e stava in `editor-tool-link.ts` insieme a tutto
// il resto. Ma `editor-tool-link.ts` importa `EDITOR_PLUGIN_MANIFEST`, cioè
// l'elenco dei quaranta strumenti dell'editor con le loro etichette — e
// `card-quick-actions.tsx`, che è **della Dashboard**, importava quel modulo
// solo per leggere questa stringa.
//
// Quindi la pagina che ogni persona apre per prima aveva una dipendenza sul
// manifesto dell'editor per una parola di dieci caratteri. Non è un disastro —
// il compilatore probabilmente ne buttava via la maggior parte — ma è una
// dipendenza che non ha nessuna ragione di esistere, e finché c'era nessun
// controllo poteva distinguere «la Dashboard nomina le chiavi dei pannelli
// perché le mostra» da «le nomina perché ha preso una costante dal file
// sbagliato».
//
// `editor-tool-link.ts` la ri-esporta, quindi chi la importava da lì continua a
// funzionare senza cambiare una riga.
// ─────────────────────────────────────────────────────────────────────────────

/** Il nome del parametro nell'indirizzo: `/demo?strumento=collage`. */
export const TOOL_PARAM = "strumento";
