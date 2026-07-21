# Third-party notices

## Davronov-Alimardon/canva-clone (Apache License 2.0)

I template built-in "Flash Sale", "Car Sale", "Travel" e "Coming Soon"
(`src/features/editor/data/templates/davronov-*.json` e relative anteprime
`public/templates/davronov-*.png`) derivano dai file `public/*.json` del
progetto open source:

- Repository: https://github.com/Davronov-Alimardon/canva-clone
- Copyright: Davronov Alimardon e contributori
- Licenza: Apache License 2.0 — http://www.apache.org/licenses/LICENSE-2.0

Modifiche apportate (17/7/2026): nel template "Car Sale" l'immagine di
sfondo, hostata su un bucket UploadThing privato dell'autore originale, è
stata sostituita con una cornice porta-foto nativa di Immaginia; alle
immagini remote è garantito `crossOrigin: "anonymous"`. I file JSON sono
serviti nel bundle dell'applicazione senza ulteriori modifiche.

Come richiesto dalla licenza, una copia integrale del testo Apache 2.0 è
disponibile all'indirizzo sopra; questo avviso adempie all'obbligo di
attribuzione e di indicazione delle modifiche (§4).

## ag-psd 31.0.2 (MIT)

L'importazione locale dei documenti Photoshop usa `ag-psd`, caricato nel
browser soltanto quando viene scelto un file PSD.

- Repository: https://github.com/Agamnentzar/ag-psd
- Copyright: Agamnentzar e contributori
- Licenza: MIT — il testo integrale è incluso in `node_modules/ag-psd/LICENSE`
- Dipendenze runtime transitive: `base64-js` (MIT) e `pako` (MIT/Zlib)

Immaginia non incorpora codice da vue-fabric-editor: quel progetto ha fornito
soltanto l'idea di prodotto. Il parser `ag-psd` viene usato tramite la sua API
pubblica; validazione di sicurezza, conversione in oggetti Fabric, UX e test
sono implementazioni originali di Immaginia.

## JsBarcode 3.12.3 (MIT)

Il generatore locale di codici a barre vettoriali usa `jsbarcode`, caricato
nel browser soltanto quando viene aperta la scheda Barcode.

- Repository: https://github.com/lindell/JsBarcode
- Copyright: Johan Lindell e contributori
- Licenza: MIT — il testo integrale è incluso in
  `node_modules/jsbarcode/MIT-LICENSE.txt`

La libreria non effettua chiamate di rete: Immaginia genera un elemento SVG
nel browser e lo converte in oggetti Fabric modificabili.

## Model Context Protocol TypeScript SDK 1.29.0 (MIT)

Il server MCP locale usa l’SDK TypeScript ufficiale del Model Context Protocol
per il trasporto `stdio`, la negoziazione del protocollo e la validazione degli
strumenti.

- Repository: https://github.com/modelcontextprotocol/typescript-sdk
- Copyright: Anthropic, PBC e contributori
- Licenza: MIT — il testo integrale è incluso in
  `node_modules/@modelcontextprotocol/sdk/LICENSE`

Il PAT Immaginia non viene gestito dall’SDK: resta una credenziale applicativa
locale usata dal bridge soltanto verso l’API HTTPS di Immaginia.
