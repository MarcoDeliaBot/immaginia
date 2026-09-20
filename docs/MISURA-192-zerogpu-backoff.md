# MISURA 192 — Un backoff intelligente per la coda ZeroGPU delle foto template (voce 258)

**Misurata**: 5/9/2026, base `origin/main`@`262a200c`, esecutore Gemello 2 (glm 5.3).

**Verdetto in una riga**: il probe è TROVATO e la cura è APPLICATA nello
stesso giro — `ritenta()` in `scripts/foto-template-258.mjs` era un metronomo a
pausa fissa di 15' (24 giri = 6 ore senza mai vedere la finestra); ora è un
backoff esponenziale con tetto (base 15' → 30' → 60' → 120', poi 2 ore di
tetto, reset al primo progresso), numeri dichiarati, provato a secco 5/5 con
la sola funzione pura. Nessuna prova dorme ore vere.

## 1 · La posizione esatta (trovata con la ricerca indicata)

`git grep -i "huggingface"` in `src/lib/server/` restituisce due file:
`flux-space.ts` (il CLIENT di generazione, 922 righe: accoda/ritira sullo
Space gradio, non decide nessun ritmo di retry) e `musica.ts`. Il probe NON è
lì: è lo **script** che guida la corsa della voce 258,
**`scripts/foto-template-258.mjs`**, azione `ritenta` — la funzione
`ritenta()` (righe ~183-209 nella base), nata con pausa fissa:

```js
const MAX_GIRI = Number(process.argv[3] ?? 60);
const PAUSA_MS = Number(process.argv[4] ?? 900_000); // 15 minuti, sempre
...
if (restano > 0 && giro < MAX_GIRI) {
  await new Promise((r) => setTimeout(r, PAUSA_MS));
}
```

## 2 · Come decide oggi (decideva) quando ritentare

Ritmo FISSO: un tentativo per giro (giusto: «se la quota è chiusa, inutili
altre richieste»), poi la stessa pausa di 15' a prescindere da quanto a lungo
la finestra resta chiusa. **L'ultima corsa nota della lettera**: 24 giri su 24
(~6 ore, uno ogni 15') senza mai rivedere la finestra aperta. E la storia è
ancora più esplicita: il commit `5949a376` aveva GIÀ rallentato la sonda una
volta (da 5' a 15': «60 giri ogni 5' in 5 ore non hanno visto la finestra nemmeno
una volta») — cioè il ritmo fisso era già stato corretto una volta a mano, e
il passo successivo della stessa curva è proprio un backoff.

## 3 · La cura (isolata, come chiedeva la lettera)

La modifica è confinata alla logica di attesa: il resto dello script (tetto 50,
contatore, manifesto, applicazione) non è sfiorato. Il ritmo è estratto in un
modulo puro nuovo, `scripts/backoff-foto-258.mjs` — moduletto separato perché
importare lo script dal test eseguirebbe il suo dispatcher (effetti collaterali
a import), e perché la regola del progetto è UNA copia provata, non due.

### I numeri, dichiarati

| parametro | valore | perché |
| --- | --- | --- |
| base | **15'** (900.000 ms) | l'attesa già decisa da `5949a376`; la prima finestra chiusa aspetta la base |
| raddoppio | ×2 per finestra chiusa di fila | 15' → 30' → 60' → 120': la probabilità di riapertura a breve scende a ogni fallimento, l'attesa lo segue |
| tetto | **2 ore** (7.200.000 ms) | la sonda non sparisce: se la finestra si apre, la cattura al giro dopo — ma smette di consumare tentativi a ritmo inutile |
| reset | al primo progresso | una foto nuova = finestra aperta: la coda torna a 15', pronta se HF la richiude al giro dopo |

Stesso giro di 24 tentativi tutti chiusi: prima 24 × 15' = 6 ore di probe;
ora 15'+30'+60'+120'×21 ≈ 44 ore — con il tetto che tiene la sonda viva e il
reset che la rende reattiva al segno di vita. Se la finestra si apre presto,
il comportamento nei primi giri è IDENTICO a ieri (15').

### La prova (orologio finto, zero sleep)

`tests/sonda-foto-backoff-192.test.ts` — 5 prove, tutte sulla funzione pura
`prossimaAttesa(prima, dopo, chiusi, base?, max?)`:

1. i numeri dichiarati: base 900.000, tetto 7.200.000;
2. otto finestre chiuse di fila → `15' → 30' → 60' → 120'` e poi il tetto
   tiene (niente esponenziale scriteriato);
3. il reset: quattro chiuse portano al tetto, UNA foto nuova (mancanti 5 → 4)
   riporta la coda alla base;
4. base e tetto sono parametri (sonda più paziente 10'/30' provata: 10' → 20' → 30');
5. controllo strutturale dello script: `ritenta()` decide con
   `prossimaAttesa`, la `PAUSA_MS` del metronomo non esiste più, e il ritmo
   viene dal modulo unico (import, non copia).

**Controprova vera e propria**: la prima stesura della funzione raddoppiava
GIÀ al primo fallimento (15' → 30' come prima attesa chiusa) — è la prova
stessa che l'ha beccato (attesa di apertura 30' invece di 15'), e la semantica
è stata corretta prima del commit: la prima finestra chiusa aspetta la BASE,
il raddoppio parte dal secondo.

## 4 · Gate

typecheck 0, lint 0, unit completa in giro singolo (numeri sotto), prova
nuova 5/5, e fumo dello script reale: `node scripts/foto-template-258.mjs
report` gira con il nuovo import (contatore 3/50 intatto, nessun chiamante
rompito — il default di `azione` resta `report`).
