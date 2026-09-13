# LETTERA 373 — cm/DPI Fase 2: l'editor lo rispetta (voce 288/184)

**A:** l'esecutore in sessione fresca · **Da:** ZCode, 13/9 · **Base:** main CON
la LETTERA-372 già fusa (se `project.unitaMisura`/`project.dpi` non esistono
in schema.ts, fermati: la 372 non è ancora fusa).

## Premessa

Dalla 372 il progetto sa la propria unità di misura (`unitaMisura`,
default `px`) e la propria qualità (`dpi`, default 96; i preset di stampa
nascono a 300). Questa fase fa rispettare quelle due cose al pannello
Ridimensiona e apre l'angolo per tecnici. La parola DPI compare SOLO lì.

## Passo 0

1. Verifica su main che la 372 sia fusa (le colonne in `schema.ts`, il modulo
   `misura-fisica.ts` presente). Se mancano: arresto.
2. Misura il pannello Ridimensiona: dove converte px/cm/in/mm oggi usa la
   tavola fissa 96 di `unita-misura.ts` —annota le righe.

## La cura

1. **Ridimensiona col DPI del documento**: le conversioni in vivo (il «8.5 in»
   → «21.59 cm») passano da `misura-fisica.ts` con il `dpi` del progetto. Per
   i progetti schermo (96) il comportamento è identico a oggi — zero
   regressione; per i fogli di stampa i numeri diventano veri (l'A4 da 2480 px
   legge 21 × 29,7 cm).
2. **L'angolo per tecnici** (nel pannello Ridimensiona, sezione richiudibile
   «Unità e qualità»): tendina unità del progetto (px|mm|cm|in) e campo DPI
   (96/150/300 e libero, 72–1200). **La semantica è quella di Canva**: la
   misura fisica è la verità — cambi il DPI, i pixel si riscalano perché la
   carta resta quella (a 300 DPI un A4 è 2480 px; a 150 è 1240). L'avviso
   onesto: «i pixel cambiano, la misura in cm no». Pro anagrafica: il campo è
   visibile a tutti ma disabilitato ai free con il SegnoPro? NO: la misura è
   di tutti — il DPI libero è di tutti (deciso: niente paywall qui).
3. **Ogni etichetta di misura dell'editor** che usa la tavola fissa legge il
   documento (misura i chiamanti di `unita-misura.ts` uno per uno: chi è
   schermo resta 96, chi è foglio segue il progetto).
4. Le versioni del progetto ereditano l'intenzione attuale (dichiarato:
   `project_version` non cresce in questa fase).

## Prove (uscite reali)

- Unitarie: Ridimensiona su foglio stampa (cm veri), su foglio schermo (px
  come oggi — controllo di non-regressione), cambio DPI → px riscalati e cm
  fermi.
- Browser: A4 stampato nel pannello; cambio 300→150 nel pannello tecnico; un
  undo rimette tutto; i progetti vecchi (px/96) si comportano come ieri.
- Cancelli: typecheck 0, lint 0, suite 0 rosse, i18n 0 difetti (chiavi nuove
  ×36), coerenza intatta.

## Condizioni di arresto

- La 372 non è fusa.
- Il Ridimensiona non usa la tavola fissa dove misurato (forma diversa):
  misura e riporta.
- Cambiare DPI rompe il documento in un modo non previsto dalla semantica
  «la carta resta quella»: arresto con la misura.

## Fuori territorio

L'esportatore e il pannello Scarica (Fase 3, dopo il 275), `project_version`,
`unita-misura.ts` (i suoi chiamanti schermo possono cambiare il CHIAMANTE,
non il modulo), i preset del «Nuovo» (già cura della 372).
