# Project handoff

Date (UTC): 2026-09-20T14:39:00.221202+00:00
Run: codex-staging-editor-20260920-foto-integration | Agent: Codex-staging-editor | Phase: complete
Project: C:\Users\Marco\ZCodeProject\immaginia
Authoritative source: history/20260920T143900.221202Z-1ea965c200b0.json

After an interruption, this view may be older than the checkpoint history.

## Objective

Analizzare quali parti di Immaginia siano riusabili da una app Foto autonoma offline, senza sviluppare

## Constraints

- Prodotto in sola lettura; nessun DB, test, servizio, commit, push o deploy
- Root analizza Compositor; altro agente analizza Flutter e Tauri
- Preservare le modifiche P20/P21 di root in docs/RICHIESTE-DI-MARCO.md
- Scrivere soltanto checkpoint propri distinti

## Completed

- Skill project-continuity gia letta; inspect aggiornato
- Checkout main09b20a3e; unica modifica versionata preesistente: registro richieste di root
- Ricerca iniziale conferma OAuth PKCE, bearer PAT/OAT e moduli clone, mask, PSD esistenti
- Letti OAuth PKCE S256 e rotazione refresh; redirect HTTPS o HTTP loopback esatte, risorsa protetta MCP; REST progetti usa Auth.js cookie
- Verificato aggancio createPixelTools in use-editor.ts:1468; clone su ritocco separato, gomma sul ritocco, bacchetta e clipPath non distruttivi esistono
- Letti import/export PSD: livelli e testo esistono, 8 bit import, PSB rifiutato, gruppi spianati e livelli non rappresentabili saltati; maschera export derivata dal raster gia tagliato
- Verificata PWA offline minima: cache asset e pagina offline, nessuna cache API/progetti; bozze demo IndexedDB presenti
- Verificate 36 lingue in dizionari TypeScript, non JSON pronto Dart; motore i18n React separato dai dati
- Verificati inpainting locale e BiRefNet nel browser: modello scaricato e verificato al primo uso; distinta azione cloud ricostruisci esplicita
- Conclusa verifica MCP: creazione progetto con json esiste; ispezione progetto restituisce solo summarizeProjectDocument, nessun documento completo; comandi richiedono commands:write non incluso negli ambiti OAuth concessi
- Verificata busta multipagina v2 Fabric con chiavi custom retouchOf/maskOwnerId/absolutePositioned; export JSON non incorpora tutte le risorse remote e normalizzazione file punta a /api/files
- Preparati otto punti per root con riferimenti locali verificati: OAuth/API, frontend, traduzioni, pixeltools, PSD, documento interoperabile, offline e AI

## Decisions and reasons

- Verificare moduli e chiamanti reali prima di dichiarare funzioni mancanti
- Separare riuso di contratti e algoritmi dal riuso diretto di codice React/Next/Fabric in Dart
- Proposta NON implementata: core Foto locale senza account, con accesso opzionale ai soli servizi Immaginia esplicitamente scelti
- Proposta NON implementata: scambio versionato di documento e asset incorporati, conservazione sorgente Fabric e campi non supportati; roundtrip da collaudare prima della promessa senza perdita livelli
- Proposta NON implementata: ponte nativo dedicato con accessi limitati, salvataggio a versione e conflitti; OAuth esistente da estendere con criterio, non condividere cookie o segreti server
- Proposta NON implementata: dizionari TypeScript esportati come dati JSON/ARB mantenendo chiavi, placeholder e RTL; React/Fabric/DOM non diventano Dart automaticamente
- Proposta NON implementata: AI locale distinta da AI cloud; cloud solo con azione esplicita e quote, pacchetti modelli per uso offline verificati

## In progress or planned

No items recorded.

## Changed files

- Soltanto .ai/handoff/codex-staging-editor-20260920-foto-integration/ e indice di continuita generato; nessun file prodotto o registro P20/P21

## Checks and results

- Nessuna prova eseguita; analisi statica e letture soltanto
- Letture statiche con righe; nessun test o modifica prodotto
- Prima stampa Python cp1252 ha fallito su caratteri Unicode: ripetuta con python -X utf8, letture riuscite; alcune ricerche su nomi ipotizzati mancanti corrette usando rg --files
- Analisi completata su checkout Windows main09b20a3e: nessuna esecuzione applicativa, rete, DB, build, test o deploy; funzionalita descritte come evidenza statica, non collaudo runtime

## Issues and blockers

No items recorded.

## Next steps

No items recorded.

## Git state when saved

```json
{
  "available": true,
  "repository": "C:/Users/Marco/ZCodeProject/immaginia",
  "branch": "main",
  "head": "09b20a3e78867f893186432c41bf585f28cb40e9",
  "status_available": true,
  "changed_files": [
    {
      "status": " M",
      "path": "docs/RICHIESTE-DI-MARCO.md"
    }
  ]
}
```
