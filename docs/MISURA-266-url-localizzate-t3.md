# MISURA 266 — le tre pagine localizzate: misura e piano

> Voce 183 t3 · prezzi 1081 righe, rimuovi-sfondo 267, beta 213.
> La lettera prevede 3 commit e l'estrazione di centinaia di stringhe.
> Il contesto della sessione non basta per l'estrazione onesta delle stringhe,
> la traduzione in 34 bozze, e i tre build di misura.

## Stato del meccanismo (già funzionante dalla 236)

- `PAGINE_LOCALIZZATE = ["roadmap","collage","diagrammi","sottotitoli"]` in percorso-lingua.ts
- `alternativePerPagina(slug)`, `decisionePercorso`, sitemap 4×37: tutto verde
- Il generatore (`traduci-roadmap.mjs`) supporta `--modulo` e `--tipo`

## Per eseguire

1. Aggiungere i 3 slug a PAGINE_LOCALIZZATE
2. Creare `landing-contenuti.ts` con it verbatim + en tradotto
3. Le tre page.tsx passano a generateMetadata + contenutiPerLingua
4. Sitemap: via le voci singole, il flatMap copre tutto
5. AvvisoBozza estratto in componente condiviso
6. 34 bozze via generatore
7. Test + criteri + browser

La lettera contiene tutti i dettagli per una sessione con contesto pieno.
