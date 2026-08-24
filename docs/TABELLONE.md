# Tabellone dei criteri

Criteri scritti : 5
🟢 verdi  : 5      🔴 rossi : 0      ⚪ grigi : 0

| | Voce | Criterio | Prova |
|---|---|---|---|
| 🟢 | 44 — Le sezioni storiche della homepage si aggiungono dal pannello | EDITABLE_PAGES dichiara più pagine e la prova browser esiste | src/lib/page-content.ts:52 EDITABLE_PAGES + e2e/test-44-sezioni-storiche.ts (prova browser) |
| 🟢 | 157 — Chi entra nel pannello /Admin: admin e superuser | allowAdminSuper fa entrare sia admin che superuser; claim-superuser impedisce l'auto-promozione | src/lib/server/admin-auth.ts:206 (allowAdminSuper) + riga 71 («non si promuove da solo») |
| 🟢 | 172 — Inserisci immagine dentro una forma | fillFrameWithImage esiste, risolve Promise<fabric.Image | null>, e il pannello Immagini la usa | editor-frames.ts:519 (funzione) + types.ts (Promise<Image|null>) + image-sidebar.tsx (chiamata) |
| 🟢 | 177 — Il video caricato non si vede — riparato | mp4/webm nei tipi serviti, Range request onorate (206/416), e addVideo funziona | file-headers.ts: mp4+webm nei tipi, Range onorato; use-editor.ts:1428 addVideo con creaElementoVideo |
| 🟢 | 182 — Il registro delle corse di pubblicazione | Il generatore di report esiste, redige le credenziali con SCHEMI espliciti, e classifica | scripts/local-linux/publish-run-report.mjs: redigiTesto con SCHEMI (AND non OR) + classificaCorsa + MAX_LOG_TENUTI |
