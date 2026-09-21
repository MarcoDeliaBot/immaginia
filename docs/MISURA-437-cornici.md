# MISURA 437 — Le cornici: i rami, il costo, la strada verso 40

**Tranche 0 · solo misura · nessun codice, nessun merge, nessun cherry-pick.**
Scritta il 22/9/2026 su `origin/main` @ `09b20a3e`.

**Esito in una riga**: entrambi i rami citati sono GIÀ ANCESTRI di main (zero
commit avanti, diff vuoto) e **nessuno dei due aggiunge forme a `BASE_FRAMES`**
— le otto forme di oggi nascono tutte nel commit `737cdb18` e lì restano.
Non c'è lavoro da recuperare: le 32 forme mancanti vanno costruite.

---

## 1. I due rami (fetch con refspec espliciti, come ordinato)

⚠️ Confermato l'avviso della lettera: `git branch -r` in questo clone non
elenca i rami remotei; il fetch con
`git fetch origin +refs/heads/<ramo>:refs/remotes/origin/<ramo>` li porta
comunque (entrambi esistono su origin).

| ramo | commit avanti su main | diff `main...ramo` | forme aggiunte a `BASE_FRAMES` | si applica pulito? |
|---|---|---|---|---|
| `origin/gemello/188-forme` | **0** | vuoto | **0** | non c'è nulla da applicare |
| `origin/claude/195-anteprime-cornici` | **0** | vuoto | **0** | non c'è nulla da applicare |

Verifica aggiuntiva oltre al conteggio: `git merge-base --is-ancestor` dà
**sì** per entrambi — le punte dei rami sono antenati di `09b20a3e`.

**Da dove vengono le otto forme di oggi**: il file nasce intero in
`737cdb18` («Cornici porta-immagine, forme+linee estese, preset testo, QR con
cornici (parità LidoJS)») con **già 8 forme**, e `f7970a41` («C1 — maschere
pronte») aggiunge solo l'export (4 righe): `git show` su entrambi i commit
conta `id: "` × 8. Nessun altro commit ha mai toccato il conteggio.

## 2. Il criterio conta bene, ma il nodo è un altro

Il criterio `voce-188` misura giusto (`BASE_FRAMES` a `frame-shapes.ts:66`:
8 forme: circle, rounded, blob, brush, arch, star, heart, hexagon) e cita
«la strada LidoJS». Il rosso è REALE (8 < 40) — ma non c'è lavoro nascosto
nei rami: le 32 forme mancanti non sono mai state scritte.

## 3. «La strada LidoJS» in tre righe

**LidoJS** è una libreria commerciale React per costruire editor grafici tipo
Canva (fonte: https://www.lidojs.com — «Graphic Design Editor. Create Canva
clone with ReactJS»); non è open source e il sito non pubblica un listino
aperto — la licenza è commerciale da verificare col venditore.
**«Parità LidoJS»** in questo repo (#75 forme, #76 cornici, #78 QR, #79
template) significa: **quelle funzioni devono esistere anche da noi, con lo
stesso livello di comodità** — è un metro di confronto, non una dipendenza.
**Comportamento**: nessun codice o asset LidoJS può essere copiato (licenza
commerciale, assente dal repo — le otto forme sono disegnate in casa, con
costruttori parametrici o path letterali); la parità si persegue ridisegnando.

## 4. Il piano per arrivare a 40 (+32 forme), col costo in byte

**Il costo reale di oggi, misurato:**

| sorgente | costo per forma | prova |
|---|---|---|
| costruttori parametrici in `frame-shapes.ts` (circle, rounded, blob, brush, arch, star, heart, hex) | **media 203 byte** (min 71 arch, max 377 star) | le 8 definizioni = 1.622 byte |
| percorso JSON delle lettere (`frame-letters.json`) | **545 byte** per voce | 19.619 byte ÷ 36 lettere |

**Proiezione per +32 forme:**
- tutte come costruttori parametrici nel file (la strada delle forme
  geometriche): 32 × ~200 B ≈ **6,5 KB sorgente**;
- tutte come path letterali in JSON (la strada delle lettere, giusta per le
  forme organiche disegnate): 32 × ~545 B ≈ **17,4 KB**;
- mista realistica (metà e metà): **~12 KB**.

**Il tetto che le fermerebbe**: il modulo finisce nel bundle dell'editor
(`editor-shape-factories` lo importa), sotto i budget di
`check-quality-budgets.mjs:1446/1448` — moduli client della rotta editor:
**409.000 B raw / 147.000 B gzip**. Le 32 forme costano ~4 % del tetto raw in
formato JSON (meno coi costruttori): non lo sfondano da sole, ma se il margine
residuo è più corto del costo, vale la regola dei tetti (lettera 406: scende
da solo / sale solo motivato con la riga `tetto:`), e la strada JSON ha il
precedente delle lettere che non è mai stato un problema di peso.

**Il piano consigliato (ordine di lavoro, non codice)**:
1. forme geometriche (12-16) come costruttori parametrici: la strada più
   economica, stessa forma delle 8 di oggi;
2. forme organiche/disegnate (16-20) come JSON in un file accanto a
   `frame-letters.json`: stessa strada già battuta, 545 B a forma;
3. ogni forma entra con la sua etichetta e il suo `w/h` — il catalogo
   (`FRAME_CATALOG`) le assorbe senza cambiamenti, come ha assorbito le
   lettere.

---

*Misura chiusa: zero merge, zero cherry-pick, zero forme nuove — i rami sono
vuoti di novità e il costo delle 32 mancanti è adesso un numero, non
un'impressione.*
