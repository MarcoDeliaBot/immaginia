# Core Web Vitals misurati sul vivo — 17 agosto 2026 (voce 63)

Strumento: Chromium delle prove e2e, PerformanceObserver, 3 corse per pagina, mediana riportata.
Sito: https://www.immaginia.com (versione v2026.08.17, deploy delle 00:18).
INP non misurato: richiede interazione reale e non si inventa.

| Vista | Pagina | TTFB (ms) | LCP (ms) | CLS |
|---|---|---|---|---|
| mobile | / | 361 | 644 | 0.0423 |
| mobile | /prezzi | 74 | 436 | 0.0332 |
| mobile | /immaginia-vs-canva | 71 | 456 | 0.0078 |
| mobile | /genera-immagini | 73 | 384 | 0.0022 |
| mobile | /video | 75 | 608 | 0.0022 |
| mobile | /roadmap | 77 | 556 | 0.0046 |
| desktop | / | 345 | 776 | 0.0265 |
| desktop | /prezzi | 72 | 520 | 0.0037 |
| desktop | /immaginia-vs-canva | 74 | 428 | 0.0501 |
| desktop | /genera-immagini | 76 | 424 | 0.0008 |
| desktop | /video | 72 | 616 | 0.0009 |
| desktop | /roadmap | 72 | 488 | 0.0022 |

## Come si leggono

- LCP «buono» per Google è sotto 2500 ms; CLS sotto 0,1; TTFB dipende dalla rete.
- Le pagine sono servite dal piano Vercel attuale; la misura vale per la rete di casa del Linux.

## Prossimo passo onesto

La misura va ripetuta dopo ogni pubblicazione che tocca la home o le pagine di
strumento: il numero che non si ri-misura è un numero che smette di essere vero.
