# MISURA 462 — da dove vengono i byte (lettera 462, punto 2)

Misura fatta con build FRESCHE per commit, sul box Linux (Node v22.22.3) e in locale
(node v24, sola verifica incrociata: scarti ±120 B). I cinque controlli di peso letti
con `npm run test:budgets` dopo `npm run build`; inventario per-file dai manifesti
`.next/app-build-manifest.json` + `.next/react-loadable-manifest.json`
(union = iniziali pagina editor + chunk del caricamento differito del componente editor).

## I controlli nei tre commit

| Commit | Data | Peso totale editor (raw) | gzip | JS iniziale VERO editor (raw) | Dashboard iniziale (raw) | Esito |
| --- | --- | --- | --- | --- | --- | --- |
| `79887587` (giorno in cui il tetto 1.701.500 era stato fissato sul misurato) | 12/9 | 1.699.247 | 521.299 | 405.781 | 713.447 | TUTTI VERDI |
| `2443776b` (commit di riferimento della lettera) | 16/9 | 1.716.233 | 527.119 | 408.439 | 716.005 | GIÀ ROSSI (raw +14.733; gzip +2.619; JS +439; dashboard +505) |
| `6c0dc367` (base lettera, misurato dal Cervello) | 24/9 | 1.717.504 | 528.513 | 408.959 | 716.754 | ROSSI (+16.004 / +4.013 / +959 / +1.254) |

**Conclusione della data**: i tetti erano già superati il 16/9. Lo sforo è entrato fra il
12/9 e il 16/9 (322 commit); il verde dei giorni precedenti era misurato su build vecchie
(il «verde falso» registrato in `6c0dc367`).

## Da dove vengono i byte (fonte, `git diff --numstat 79887587..6c0dc367`)

| Byte (righe sorgente) | File / modulo | Commit d'origine | Voce | Serve alla prima apertura? |
| --- | --- | --- | --- | --- |
| +418 | `editor/utils/magic-start.ts` | `82120f2a` (12/9) | voce 148/249, tranche 3 | NO — parte dall'AI sidebar (già differito) |
| +314 | `editor/components/pannello-scarica.tsx` | `669a7e86` (13/9) | voce 297, Scarica V2 | NO — pannello al clic (già `next/dynamic`) |
| +309 | `editor/utils/generatore-layout.ts` | `64aa1de2` (15/9) | catalogo generato | NO — dentro il grafico dei template (già differito) |
| +274/−257 | `app/(dashboard)/dashboard-header.tsx` | `442678ae`, `0aff4b86` (15/9) | pillola del tema in barra (richiesta Marco) | SÌ — è testata, prima vernice |
| +234 | `editor/components/ai-sidebar.tsx` | fusioni 15-16/9 | traduzione immagini 446 | NO — pannello al clic (già differito) |
| +173 | `editor/utils/editor-frames.ts` (nuovo) | `40929817` (12/9) | cornici | NO — si carica al gesto cornice/menu contesto |
| +153 | `editor/utils/plugin-runtime.ts` (nuovo) | 12-13/9 | runtime plugin | NO |
| +145 | `editor/utils/forma-in-cornice.ts` (nuovo) | `40929817` (12/9) | cornici | NO |
| +134 | `editor/components/magic-layers-sidebar.tsx` | `8b697fa5` (13/9) | livelli magici | NO — pannello al clic |
| +132 | `editor/components/resize-sidebar.tsx` | `3a51dd45` (13/9) | ridimensiona | NO — pannello al clic |
| +109 | `editor/utils/fx-core.ts` | `d8598fac` (15/9) | effetti | NO |
| +125 | chunk condiviso `77586` (SelettoreTema e condivisi) | 15/9 | pillola tema | parziale |

## La scoperta che decide la cura

I cinque controlli contano il **peso totale** = iniziali + differito del componente editor
(`check-quality-budgets.mjs:1521-1560`): «differito vuol dire *dopo*, non *gratis*».
Verificato sul manifesto: l'aggregazione è **transitiva** — ogni import dinamico annidato
(pannelli, AI sidebar, scarica) resta elencato sotto la chiave
`app\editor\[projectId]\page.tsx -> components/editor` (25 file). Dunque:

- ciò che è GIÀ a caricamento differito non può essere «differito di nuovo» per i controlli
  di peso totale: i suoi byte restano contati per costruzione;
- l'unica strada che li abbassa è togliere codice dal grafico della pagina che NON serve
  ad aprire l'editor, o ridurre feature (vietato da questa lettera).

## Cosa è stato tolto davvero (cure della 462, misurate)

| Cura | Cosa esce dal grafico iniziale | Effetto misurato (build locale) |
| --- | --- | --- |
| `editor-tool-panels.tsx` a confine dinamico di seconda ondata (`editor.tsx`) | il sistema dei pannelli dall'iniziale del componente | −7,5 KB sull'unione (re-split; il differito resta contato) |
| `?strumento=` passa grezzo all'editor, che valida lui (`page.tsx` + `editor.tsx`) | `editor-plugin-manifest` (528 righe, chunk 64836 ≈ 6,7 KB) + `editor-tool-link` dall'INIZIALE della pagina | moduli client 411.943 → 397.267 (VERDE); JS VERO 409.015 → 394.339 (VERDE) |
| `TemplatesSection` a caricamento dopo-pittura (`templates-section-lazy.tsx`) | la sezione Modelli dall'iniziale della Dashboard | dashboard 716.813 → vedi ricevuta |

## Residuo (arresto onesto, decide Marco)

Peso totale editor raw e gzip restano sopra tetto rispettivamente di ~8,5 KB e ~1,1 KB
dopo le cure: sono byte di feature VERE entrate fra il 12/9 e il 16/9 (tabella sopra),
tutte già in caricamento differito — non differibili «di più», non tagliabili senza
toccare funzioni (divieto della lettera). Proposta per Marco: (a) rialzo motivato del
tetto al misurato più margine di casa, oppure (b) una lettera di dieta per feature
(scegliere cosa dimagrire fra Scarica V2, magic-start tranche 3, cornici).
Nessun tetto è stato alzato in questa consegna.
