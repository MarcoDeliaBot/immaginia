# CENSIMENTO VOCE 246 — servizi esterni gratuiti che potrebbero entrare nell'editor

*Gemello 1, 6/9/2026 — ricerca pura, zero codice. Unico contenuto del ramo `claude/312-censimento-app`. Regola della lettera rispettata: dove non ho letto i termini d'uso è scritto «da verificare» — nessuna licenza assunta.*

**Criterio di ordine**: facilità di integrazione decrescente = prima ciò che gira **nel browser senza server e senza chiave** (un npm e basta), poi le **API con chiave gratuita** (una rotta server, il calco di `images.ts`), poi i casi con condizioni.

## LA TABELLA

| # | Servizio | Che cosa fa | Piano gratuito | Licenza / termini | Integrazione |
|---|---|---|---|---|---|
| 1 | **apca-w3** (npm) | Contrasto/accessibilità colore secondo APCA/WCAG: controlla che testo e fondo restino leggibili nelle palette utente | tutto locale, illimitato | W3C Software and Document License (software di standard web) — da verificare il file LICENSE della versione presa | **lib client-side**, nessuna rotta: si aggancia al pannello stili/riempimento |
| 2 | **@squoosh/codecs** (npm, da Squoosh di GoogleChromeLabs) | Compressione/ricompressione immagini client-side (mozjpeg, webp, avif) prima dell'upload/export | tutto locale, illimitato | Apache-2.0 (repo GoogleChromeLabs/squoosh) | **WASM client-side**: export più leggero, zero costi |
| 3 | **imagetracerjs** (npm) | Raster→vettore (tracciamento di sagome) nel browser | tutto locale, illimitato | MIT (repo da verificare sul vivo prima dell'adozione) | **lib client-side**: il ponte naturale verso la vectorizza esistente e verso la fustella (voce 72/308: il DXF parte da qui, non da un modello AI) |
| 4 | **Pixabay API** | Stock photo/vettori/video aggiuntivi | chiave gratuita immediata; **100 richieste/60 s**; cache obbligatoria 24 h | **uso commerciale royalty-free**, attribuzione non richiesta (Pixabay Content License, verificata su pixabay.com/api/docs) | **API diretta server-side** con chiave: la stessa forma di `images.ts` (Pexels già in casa) |
| 5 | **Unsplash API** | Stock photo premium | demo **50 richieste/h**; produzione **5.000/h** dopo approvazione, gratuita | commerciale consentito con **attribution + hotlink obbligatorî** (Unsplash License/API guidelines, unsplash.com/documentation) | API diretta server-side; serve il flusso di attivazione download per le linee guida |
| 6 | **Openverse API** (WordPress) | Ricerca di contenuti **Creative Commons** (foto, audio) | senza chiave: ~20 richieste/min, 200/giorno; con chiave gratuita di più | la licenza è **quella di ogni singola opera CC** — va mostrata all'utente (api.openverse.org) | API diretta server-side; utile per un pannello «CC sicuro» con la licenza in schermo |
| 7 | **DeepL API Free** | Traduzione automatica deterministica di qualità | **500.000 caratteri/mese** gratuiti | **uso commerciale: da verificare** nei termini (deepl.com/en/pro-license; il piano free è documentato su support.deepl.com) | API diretta server-side con chiave: il **ripiego stabile** della traduzione immagini (voce 156) accanto a OpenRouter, e il motore della voce 151 |
| 8 | **Iconify** (@iconify-json/* o API pubblica) | 300k+ icone di 150+ set, con licenza dichiarata per set | pacchetti npm gratuiti (offline) o API pubblica fair-use (URL ≤500 caratteri) | il **software è MIT**; le **icone restano con la licenza del proprio set** — stessa disciplina del catalogo icone già in casa (voce 275) | npm **bundled** (consigliato: zero rete) o API; ricerca/anteprima nel pannello Elementi |
| 9 | **Freesound API** | Suoni/musica CC | chiave gratuita (OAuth) | ogni suono ha la **sua licenza CC** (da filtrare: solo CC0/BY) | API server-side; l'app ha già un pannello musica — estensione, non duplicazione |

## SCARTATI (e perché)

| Servizio | Motivo dello scarto |
|---|---|
| **@imgly/background-removal** | **AGPL**: in un prodotto non-sorgente-aperto serve licenza commerciale a pagamento (verificato su npm/img.ly). La casa già rimuove sfondi con i motori suoi (fal + BiRefNet locale): nessun buco da colmare |
| **remove.bg / Photoroom API** | Nessun piano gratuito utilizzabile in prodotto: a chiamata, con costi per immagine — ciò che già fa fal a costo minore |
| **Open-Meteo** (meteo per poster di eventi) | Gratuito **solo non-commerciale** (10k chiamate/giorno, CC BY 4.0); l'uso commerciale richiede piano a pagamento — e il beneficio è marginale |
| **Coolors / fontpair** | Nessuna API: solo web app/redirect — niente da integrare |
| **Hugging Face Inference** | Già in uso (`ai.ts` parla con `router.huggingface.co`): non è un censimento, è inventario esistente |

## NOTE

- Tutto ciò che è **lib client-side** (righe 1–3) non tocca la privacy e non ha costi ricorrenti: sono i candidati più rapidi, ma vanno presi con licenza verificata **dal file LICENSE del pacchetto effettivamente installato**, non dalla pagina npm.
- Le API con chiave (4–7) entrano con lo stesso cancelllo delle rotte esistenti (auth → piano → quota → freno); i limiti gratuiti citati vanno rispettati con cache server-side (Pixabay l'obbliga: 24 h).
- Voce 273: non letta, non cercata, come da territorio.
