# Censimento 147 voci — verificato contro il codice

Voci esaminate : 10 su 147
Pila A (fatte) : 2
Pila B (metà)  : 5
Pila C (no)    : 3
Discrepanze    : 1

---

### Voce 106 — proporzioni native dalla generazione all'editor
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/lib/server/flux-space.ts:670 — `generaConSpace` accetta width/height
                   src/app/(marketing)/genera-immagini/genera-client.tsx:90 — `ratioSize` passa le misure al preset
                   src/app/(marketing)/genera-immagini/genera-client.tsx:105 — le misure VERE dell'immagine si misurano, non si fidano del preset
Cosa manca       : la verifica autenticata 5/5 sui byte reali con il token di produzione

### Voce 132 — modalità giorno/notte unica
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/components/tema/selettore-tema.tsx:80 — SelettoreTema a tre vie
                   src/components/tema/fornitore-tema.tsx:82 — FornitoreTema con memoria nel browser e nell'account
                   src/app/admin/admin-tema.css — ruoli --adm-* per la console
                   bg-white in src/app/: SOLO 3 file (tickets, project-preview) — la migrazione delle 234 è QUASI finita
Cosa manca       : le 3 righe bg-white residue in /admin (tickets), e il comando tema nella barra marketing

### Voce 135 — rimuovi dalla raccolta e conserva nell'archivio legale
Stato dichiarato : 🟠 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: archivio legale, legal hold, ritiro+conserva in src/lib/
Cosa manca       : tutto — l'archivio separato e cifrato non esiste nel codice

### Voce 134 — collaborazione simultanea
Stato dichiarato : 🟠 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: WebSocket, presence, collaborative editing in src/
                   I file trovati (contatti-store, planner-community-db) sono per i contatti, non per la modifica simultanea
Cosa manca       : tutto — nessun trasporto in tempo reale, nessun cursore, nessuna presenza

### Voce 157 — chi entra nel pannello /Admin
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/lib/server/admin-auth.ts:206 — allowAdminSuper fa entrare admin E superuser
                   src/lib/server/admin-auth.ts:71 — claim-superuser non permette l'auto-promozione da admin
                   La decisione corretta di Marco («157 entrambi») è implementata
Nota            : la voce dice «non verificata contro il database di produzione» — ma il codice è quello

### Voce 107 — prompt italiani prima della generazione
Stato dichiarato : 🟡 parziale
Verdetto         : A
Fiducia          : ALTA
Prove            : src/features/editor/components/ai-sidebar.tsx:359 — fetch /api/ai/prompt-italiano
                   src/features/editor/components/ai-sidebar.tsx:685 — pulsante «Come lo legge l'AI (in inglese)»
                   src/app/api/[[...route]]/ai.ts:533 — endpoint con rate limit e ripiego dichiarato
                   Entrambe le superfici (genera-immagini + barra AI editor) consegnate
Cosa manca       : la verifica dal vivo con la chiave vera (il ripiego è il comportamento atteso negli staging)

### Voce 109 — salvataggio visibile su Google Drive
Stato dichiarato : 🟡 parziale
Verdetto         : C
Fiducia          : ALTA
Prove            : NESSUNA — cercato: drive, Drive, OAuth Drive, consenso separato in src/
                   I file trovati (tempo-relativo, page-content-core) contengono «drive» in altro contesto
Cosa manca       : tutto — nessun consenso Drive, nessuna cartella scelta, nessun salvataggio

### Voce 110 — qualità verificabile del preset Render 3D
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : src/lib/banco-render-3d-archivio.ts — archivio dei risultati
                   src/lib/banco-render-3d-strada.ts — gestione della strada
                   src/lib/banco-render-3d-esito.ts — esiti
Cosa manca       : raccolta fissa di scene e controllo su geometria/materiali/luce — i file esistono ma non ho verificato se contengono scene fisse o solo archiviazione

### Voce 136 — Immaginia PhotoBook
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : MEDIA
Prove            : docs/AUDIT-PHOTOBOOK.md — audit completo esiste
                   La tranche 1 (curation + geometria) è dichiarata 9/9 nel registro
Cosa manca       : famiglie estetiche, impaginazione automatica, UI, PDF — la tranche 2

### Voce 137 — versione online e data dell'ultimo aggiornamento
Stato dichiarato : 🟡 parziale
Verdetto         : B
Fiducia          : ALTA
Prove            : src/app/(marketing)/roadmap/page.tsx:39 — UPDATED_AT = "23 agosto 2026" (aggiornata a mano)
                   src/app/(marketing)/roadmap/page.tsx:778 — VERCEL_GIT_COMMIT_SHA letto dalla build
Cosa manca       : UPDATED_AT è ancora scritto a mano — dovrebbe arrivare dalla ricevuta del deploy
