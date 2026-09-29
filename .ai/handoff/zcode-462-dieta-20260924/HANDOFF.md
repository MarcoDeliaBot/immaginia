# Project handoff

Date: 2026-09-24 (sessione ZCode — LETTERA 462, la dieta)
Run: zcode-462-dieta-20260924 | Agent: ZCode | Phase: complete
NOTA 24/9 sera: la LETTERA 463 (gemello1/463-cornici-a-richiesta, base 7b33b9a4) CORREGGE la
conclusione 462 sull'aggregazione transitiva: nel conto non ci sono gli import dinamici
annidati (hanno chiavi proprie) — la 463 sfrutta proprio questo. La correzione sta in
docs/MISURA-463-cornici.md (la 462 non si tocca, è storia). Consegna 463: 3 commit
efeb2bf6/d0cbeba9/5eb43c73, pushata; dopo la cura gzip totale VERDE (522.477, tetto sceso),
moduli gzip con margine 142.220 (unico rialzo, regola 3), raw +1.087 ROSSO = arresto
(ecosistema frame-placeholder/fill fuori territorio); prove dal vivo sul box build via
tunnel ssh (senza cornici = no download ✓, primo clic = scarica ✓, trasforma ✓, riapertura ✓;
drop sintetico e pan non completati in automazione, dichiarato). unit 6842/0 fail, tsc 0,
lint 0. Banchi smontati (463t ha residuo cartella lockata Windows, registro pulito).
Project: C:\Users\Marco\ZCodeProject\immaginia
Push: gemello1/462-dieta — 6 commit, punta 7ea4345f (+297/−37 su 20 file vs 6c0dc367)
Banchi 462dt/462prima smontati, server e banco killati (462t del blocco4 INTATTO); ricevuta consegnata

## Esito finale (box ufficiale, Node v22.22.3)

- VERDI: #3 moduli raw 397.252/397.252 · #3-gzip 141.896/141.896 · #4 JS VERO 394.302/394.302 · #5 dashboard 691.126/691.126 · #6 social 1075/1075 — i tetti scesi al misurato (regola 1, passo 6)
- ROSSI RESIDUI (arresto, proposta a Marco): #1 1.709.953/1.701.500 (+8.453) · #2 525.195/524.500 (+695) — feature reali 12-16/9 già differite, non ri-differibili
- typecheck OK, lint OK, unit 6.828/6.839 (l'unico rosso = blocco-quota-259, atteso, cura 461-bis)
- Prove: 8 schermate prima/dopo + 2 pezzi + Modelli visibile, percorso-462.mjs
Worktree: C:\Users\Marco\ZCodeProject\immaginia-462dt — branch gemello1/462-dieta (base 6c0dc367, social.ts=1086 ✓)
Box Linux: marco-Inspiron-7700-AIO, node v22.22.3 ✓ — copia ZCode /home/immaginia/workspace/gemello1-462 (clonata+npm ci OK), log in /home/immaginia/lavori/log-gemello1/
⚠️ TRAPPOLA: immaginia-462t ESISTE GIÀ (worktree del blocco 4!) — per questo banco usare SOLO 462dt

## Sei controlli miei oltre limite (box, 24/9)

1. Peso totale editor raw 1.717.504/1.701.500 (+16.004) · 2. gzip 528.513/524.500 (+4.013) · 3. moduli client editor raw 412.004/409.000 (+3.004) · 4. JS iniziale VERO editor raw 408.959/408.000 (+959) · 5. JS iniziale dashboard raw 716.754/715.500 (+1.254) · 6. social.ts 1.086/1.082 (+4, cresciuta con la 460)

## Piano

1. social.ts: estrazione gestore DELETE /comment/:commentId → cancellaCommentoESueSegnalazioni() in social-segnalazioni.ts (già importa db/sql/rowsOf; rotta tiene 401+demo guard+mappatura esiti andata/not-found/non-disponibile) → tetto 1.082 → nuovo (regola 1, stesso commit, commento perché: + riga tetto: nel messaggio); prova 460 resta verde
2. MISURA (punto 2 lettera): build box del commit riferimento 2443776b (16/9) → cinque numeri → se sotto, risalire al commit che li ha alzati (poche build a mano, il box è condiviso, UNA build alla volta, NODE_OPTIONS=--max-old-space-size=6144 nice -n 10) → docs/MISURA-462-peso.md
3. Cura: caricamento differito (lazy(() => import(...)) come editor-tool-panels.tsx:98-108 o next/dynamic), nessun taglio; file toccati dichiarati in ricevuta
4. Prove dal vivo: editor e dashboard prima/dopo × desktop 1440×900 e telefono 390×844 (8 schermate docs/prove/462/) + una prova con schermata per ogni pezzo differito
5. Giro ufficiale sul box dal ramo pushato: build + test:budgets + test:unit + typecheck + lint; attesi i 6 verdi; se una misura scende sotto limite+margine (260 B raw / 2 B gzip), il tetto scende con lei (regole 1+4, righe tetto: raw e gzip)

## Arresti possibili

byte serving prima apertura non differibili → proposto rialzo motivato a Marco; byte da file 450-454 o 461-bis → fermo; limiti MAI alzati

## Stato

- Commit: 1078f9d2 (passo 1 social) · 1f6097b7 (passo 2 editor: confine tool-panels + ?strumento grezzo) · 9c685da5 (passo 3 dashboard: TemplatesSection lazy) · e09b3291 (passo 4 MISURA) · eae3f6ce (passo 5 prove) — pushati su gemello1/462-dieta
- CURE VERDE (locale): #3 moduli 397.256/409.000 · #4 JS VERO 394.352/408.000 · #5 dashboard 691.174/715.500 · #6 social 1075/1075
- ROSSI RESIDUI: #1 peso totale 1.710.003/1.701.500 (+8.503) · #2 gzip 525.222/524.500 (+722) = ARRESTO: feature reali già differite, aggregazione transitiva dei manifesti (provata), niente tagli (vietati) → proposta a Marco nel MISURA + ricevuta
- Prove dal vivo FATTE: 4 «dopo» + 4 «prima» (worktree 462prima, build base, porta 3112) + 2 pezzi (pannello forme al clic, ?strumento=templates) + Modelli visibile; percorso-462.mjs in docs/prove/462/
- Giro ufficiale sul box in corso (build+budgets+typecheck+lint+unit, log in /home/immaginia/lavori/log-gemello1/)
- PROSSIMO: tetto scendono ai misurati box (regola 1: moduli raw/gzip, JS VERO raw, dashboard raw — MAI alzare #1/#2), commit registrazione, push, teardown (462dt, 462prima, banconi, server), ricevuta
