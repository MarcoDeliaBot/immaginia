# LETTERA D'INCARICO 212 — musiche libere: l'ultimo collaudo, l'export sentito (voce 238, chiusura; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 238 è PARZIALE per «il collaudo sul vivo». Tre criteri su quattro sono già
  stati collaudati il 29/8 dalla gemella (ricerca, ascolto, traccia con licenza in pagina);
  manca il quarto: la traccia che «si sente nell'export». E non c'è nessuna prova in browser.
- **Cosa si fa**: una e2e senza rete (Openverse finto) che copre ricerca → Usa → traccia con
  crediti → salvataggio; e il collaudo MANUALE dell'export, documentato con schermate e sonda
  sul file MP4. Cure solo se il collaudo trova un difetto.
- **Chi**: Gemello 1, ramo `claude/212-musiche-libere-collaudo`, 1-2 commit.
- **Fatto quando**: e2e verde a 1440/390 nei due temi; MP4 con la traccia e il credito nei
  metadati, documentato; nessuna chiave, nessuna rete nelle prove automatiche.
- **Non si tocca**: le rotte (`musica-libera.ts`, indurite dalla 272/282), il pannello Media
  dell'editor (voce 252/278), `package.json`, i registri.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce 238
> (ROADMAP.md:1129): Marco 26/8; regola: «solo CC0 e CC-BY filtrate a monte»; criteri: «ricerca
> che trova, ascolto che parte, traccia sulla timeline che si sente nell'export, licenza
> mostrata». Commit `46dbedc50` (29/8): «collaudo sul vivo eseguito (browser reale su /video)
> … resta solo l'export sentito (orecchio di Marco)». Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote`: `gemella/lavoro` (0283a19c, origine della 238, già fusa); `gemello/278-musica-player`
  (b2a930ee, voce 278: riga viva nel pannello Media dell'editor — altra superficie). Nessun 212.
- `docs/`: nessuna lettera su 238. Se trovi un'e2e su `musica-libera-*`: fermati e scrivilo.
- Non impostare `OPENVERSE_API_KEY` (route :142-143 la legge se c'è): le prove girano anonime.

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| cancello licenze (puro) | `src/features/musica/musica-libera.ts` | `costruisciUrlRicerca` 28-37 (`license=cc0,by`, 20 per pagina), `BranoLibero` :41, `pulisciRisposta` :87, `rigaAttribuzione` :130, `hostRispettabile` :225, `scaricaConSalti` :258 |
| prove pure | `tests/musica-libera.test.ts` | 2 blocchi: «#238 cancello delle licenze» :32, «#272·M2 13 sonde» :163; più `tests/musica-libera-ssrf.test.ts` |
| rotte | `src/app/api/[[...route]]/musica-libera.ts` | `ricerca` (anonimo 20/min, 200/giorno :4-5; 429 → `limite-openverse` :151), `scarica` firmata; montate `route.ts:139` |
| pannello Studio Video | `src/features/musica/musica-libera-pannello.tsx` | debounce 300 ms :84-90 (aggiunto il 29/8); `usa` :92-118 → `/api/musica-libera/scarica?u=&s=` → `onBrano(File, {crediti, licenza})`; testid `musica-libera(-cerca/-vai/-errore/-risultati/-licenza/-usa/-altra/-nessuna)` |
| in pagina | `src/app/video/page.tsx` | `MetaMusica` :364; `addMusicaLibera` :1647; `<MusicaLibera onBrano>` :3115; `music-crediti` :3024-3029; export `-metadata comment=<crediti>` :2205-2206; `video-out-crediti` dopo l'export :2932-2939 |
| nel documento | `src/features/durata/audio.ts:56-64` | `crediti?`, `licenza?` viaggiano col documento e con l'export |
| **nessuna e2e** | `e2e/` | 0 file su musica libera (`smoke-musica-ai.mjs` è GeneraMusica) |
| export non automatizzabile | `e2e/smoke-video-transizioni.mjs:25-28` | «Non esporta un mp4. xfade gira dentro ffmpeg.wasm, che in questo ambiente…» |
| la ROADMAP è indietro | ROADMAP.md:1129 vs `46dbedc50` | la riga dice «resta il collaudo sul vivo»; il commit del 29/8 ne ha chiusi tre pezzi su quattro |

«Collaudo sul vivo» qui vuol dire: Openverse vero, byte veri dalla CDN, MP4 vero. Senza chiave si
fa (Openverse non ne vuole), ma non in una prova automatica: la ricerca è rete e l'MP4 è ffmpeg.

## 2. La cura (in ordine)

1. **E2E senza rete** `e2e/smoke-musica-libera-238.mjs` (da `smoke-audio-160.mjs`):
   `page.route("**/api/musica-libera/ricerca**")` risponde una lista di `BranoLibero` finti
   (forma da :41: uno CC BY 4.0 con attribuzione, uno CC0 senza) e
   `page.route("**/api/musica-libera/scarica**")` risponde il WAV di 4 s costruito come in
   `smoke-audio-160.mjs:31-40` con `content-type: audio/wav`. Nessun byte esce dal box.
2. Flusso: `/video`, clip immagine (dà durata), scrivi in `musica-libera-cerca`, aspetta
   `musica-libera-risultati` (arriva dopo il debounce di 300 ms), leggi i due
   `musica-libera-licenza`, clic `musica-libera-usa` del CC-BY: `music-name`, `music-crediti`
   col testo dell'attribuzione, una barra `tl-audio-*`; `video-save`, ricarica: crediti ancora
   in pagina (audio.ts:56-64). Poi il CC0: `music-replace` chiede, `music-replace-no` tiene.
   **Controllo positivo**: fixture senza `attribuzione` → il controllo sui crediti arrossisce.
   Schermate: pannello con risultati e badge licenza a 1440 e 390 px, tema chiaro e scuro.
3. **Collaudo manuale documentato** (non una prova automatica, e la ricevuta lo dice così):
   browser vero contro la produzione o `next start` con rete; al massimo 5 ricerche (limite
   anonimo 20/min, 200/giorno); Usa su un CC-BY; export MP4; `video-out-crediti` visibile.
   Sonda sul file: `ffprobe -show_streams movie.mp4` se c'è sul box (non misurato); altrimenti
   `strings movie.mp4 | grep -F "<attribuzione>"` e `grep -c mp4a movie.mp4` (traccia aac).
   L'ascolto lo fai tu se hai audio; se no scrivi «ascolto rimandato a Marco» — non inventare.
4. **Cure solo se il collaudo le trova** (esempi: credito assente dai metadati, `scarica` che
   rifiuta un host CDN legittimo, 429 mostrato male). Ogni cura porta la sua prova.

Fuori territorio: `musica-media.tsx` del pannello Media (voce 252, chiama api.openverse.org
DIRETTAMENTE dal browser :27,45 — altra strada, voce 278 in coda), le rotte, l'i18n
(13 chiavi già ×36), la multi-traccia (165), la ROADMAP (la chiude il cervello).

## 3. Le prove (prima rosse, poi verdi)

1. **In browser** `e2e/smoke-musica-libera-238.mjs`: ≥ 10 controlli, con il controllo positivo
   della fixture senza attribuzione eseguito e riportato (rosso atteso, poi verde).
2. **Collaudo manuale** documentato nella ricevuta: le query usate, i risultati (numero, licenze
   viste), il nome del file MP4, l'uscita della sonda (streams o `grep`), le schermate.
3. **Non regressione**: `tests/musica-libera.test.ts` e `-ssrf` verdi, `e2e/smoke-audio-160.mjs`
   verde, `npm run test:unit`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets     # nessun sorgente cambia se il collaudo non trova difetti
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit (e2e + eventuali cure) con: i controlli col numero, il controllo positivo, il
collaudo manuale documentato (query, sonda, schermate, «sentito» sì/no/da Marco), i cancelli
con l'uscita. Se l'export con la traccia libera NON porta il credito nei metadati o esce muto:
questa non è una ricevuta di chiusura, è un difetto misurato — scrivilo e cura (punto 4).
Se Openverse risponde 429 o 502 durante il collaudo: l'interfaccia deve dirlo con
`musicaLiberaLimite`/`musicaLiberaErrore` (:64-66); riporta la schermata, non riprovare a raffica.
