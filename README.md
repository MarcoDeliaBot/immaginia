<p align="center"><h1 align="center">✨ IMMAGINIA</h1></p>
<p align="center"><b>La magia delle immagini.</b><br/>
Editor grafico web: la semplicità di un design tool moderno, la potenza del fotoritocco professionale, un'AI che lavora con te.<br/>
<i>Web-first · beta aperta · privacy-first · immaginia.com</i></p>

---

## Visione
Un unico strumento per tutto ciò che riguarda le immagini: template e design drag-and-drop, strumenti raster professionali (livelli, gomma magica, clone stamp, curve), e una suite AI (generazione, rimozione sfondo, inpainting, upscaling) basata su modelli open.

## Cosa include

- editor Fabric.js con template, livelli, PSD, barcode vettoriali, filigrane
  creative volontarie, export, presentazioni e command layer serializzabile;
- AI locale/self-hosted per scontorno, OCR Paddle e Livelli Magici;
- community visuale con profili, feed, like, commenti, raccolte e messaggi;
- supporto tracciabile con ticket e risposta utente ↔ team;
- revisione privata, commenti appuntati, approvazione e versioni recuperabili;
- bridge MCP locale per leggere i propri progetti e applicare comandi editor
  atomici tramite token revocabili;
- interfaccia in 32 lingue europee.

## Stack

Next.js 15 · React · TypeScript · Fabric.js · TailwindCSS · Hono · Drizzle ORM / PostgreSQL · Auth.js · ONNX Runtime Web.

## Stato

🧪 Beta pubblica gratuita. Build, controlli statici e suite end-to-end girano
in GitHub Actions a ogni push. Vedi [ROADMAP.md](ROADMAP.md) e
[CONTINUA.md](CONTINUA.md) per stato e verifiche dettagliate.

## MCP per assistenti AI

Il bridge MCP privacy-first permette a un assistente compatibile di ispezionare
un riepilogo redatto del canvas e accodare modifiche validate. Il token non entra
nel client web né nei log e il JSON Fabric completo non viene inviato al modello.
Configurazione, strumenti e modello di sicurezza sono in [docs/MCP.md](docs/MCP.md).

## Origini e licenze
Basato su codice Apache 2.0 e MIT — vedi `NOTICE` e `LICENSE`. Grazie alla community open source: questo progetto esiste perché altri hanno condiviso il loro lavoro.
