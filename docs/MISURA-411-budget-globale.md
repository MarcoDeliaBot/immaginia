# MISURA 411 — IL BUDGET MENSILE DI TUTTO IL PRODOTTO
*Tranche 0 (lettera 411, 16/9). Zero codice. Ramo `gemello2/411-misura-budget-globale`, main `2deb813c`.*

---

## ARRESTO VERIFICATO

Cercato in tutto `src/` (budget, tetti di prodotto, limiti globali di spesa):
**non esiste nessun tetto di prodotto.** L'unico «globale» del codice è
`tettoGlobaleRaggiunto(userId)` (`lib/server/tetto-ai.ts:138`) che è globale
**per persona**: somma le rotte AI di UNA persona, non del prodotto. La
lettera serve.

## 1. LA QUERY — il costo in euro di tutto il prodotto, mese corrente

I pesi sono i valori di `COSTI_STIMATI_EURO` (`features/ai/tetto.ts:36-66`).
Scritta per intero, gira su produzione così com'è:

```sql
SELECT COALESCE(SUM(c."n" * p.euro), 0)::numeric(10,4) AS "euro_prodotto"
FROM "consumo_ai" c
JOIN (VALUES
  ('generate-image',      0.015),
  ('magic-eraser',        0.015),
  ('remove-bg',           0.02),
  ('ingrandisci',         0.01),
  ('schizzo',             0.03),
  ('voce',                0.04),
  ('outpaint',            0.05),
  ('livelli',             0.06),
  ('vettoriale',          0.08),
  ('segmenta',            0.0008),
  ('trascrivi-audio',     0),
  ('traduzione-immagine', 0),
  ('canvas-ai',           0)
) AS p(operazione, euro) ON p.operazione = c."operazione"
WHERE c."mese" = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
```

Sui numeri veri di produzione (`2deb813c`: 0,26 € settembre, 0,71 € agosto)
questa query oggi torna centesimi. La valvola serve a quando non sarà più così.

## 2. DOVE VA IL CONTROLLO — i punti sono tanti, il funnel è uno

Misurato: `tettoGlobaleRaggiunto` è chiamata in **18 punti** — 10 in
`ai.ts` (277, 379, 592, 867, 904, 934, 963, 1007, 1065, 1133) e 8 nelle rotte
fal (`outpaint.ts:142`, `ingrandisci.ts:108`, `livelli.ts:127`,
`vettoriale.ts:100`, `voce.ts:98`, `ricostruisci.ts:115`,
`genera-da-schizzo.ts:121`, `traduzione-immagine.ts:93`). Più le nove rotte che
passano da `bloccoQuota` (`quotaEsaurita` in `ai.ts:103`).

**Ma tutti e 18 i punti passano da una sola funzione: `statoTetto`**
(`tetto-ai.ts:92`) — è lì che piano, tetto e consumo si incontrano e da lì
esce la decisione. **La valvola di prodotto sta dentro `statoTetto`**, un solo
posto: dopo aver letto `usate` del mese, legge (dalla memoria breve, §3) il
totale euro del prodotto e se il budget è pieno **porta la decisione a
«gratuito» per i non paganti**. Zero rotte toccate: chi oggi chiama
`tettoGlobaleRaggiunto` o `bloccoQuota` eredita la valvola senza cambiare riga.

## 3. QUANTO COSTA CHIEDERLO — e come non pagarlo a ogni chiamata

La query §1 è una `SUM` con join su VALUES: su una tabella con una riga per
utente×operazione×mese costamicrosecondi oggi, ma cresce con gli utenti e
sarebbe pagata a **ogni** chiamata AI. Proposta: **memoria breve nel
processo** — il totale si chiede al database una volta a scandenza (es. ogni
60 secondi, lazily alla prima chiamata che serve), fra una scansione e l'altra
si usa il valore in memoria e `segnaConsumo` aggiunge in locale il proprio
delta.

**Rischio dichiarato**: fra due letture il budget può sforare della spesa di
60 secondi di traffico — è una valvola soffusa, non un interruttore; con più
istanze server ognuna ha la sua memoria, quindi il ritardo è per istanza, non
globale. Per una valvola che **non tocca i paganti** (§4) il rischio è
accettabile; se un giorno il budget dovesse fermare anche i paganti, una
memoria non basterebbe più.

## 4. QUANDO IL BUDGET È PIENO — il comportamento proposto in cinque righe

1. `statoTetto` legge il totale euro (memoria, §3): sotto budget, tutto come oggi.
2. A budget raggiunto, chi è **gratis** e chi è **non pagante** riceve il
   motore **gratuito**: la degradazione gentile che esiste già
   (`decidiTetto`, `EsitoTetto` con `ripiego: true, motivo: "tetto-di-uso"`) —
   nessun errore nuovo, nessuna schermata nuova.
3. Chi **paga** (Pro/Ultra in regola col proprio tetto personale) **prosegue
   col motore premium**: il budget di prodotto non lo ferma mai.
4. Se il proprio tetto personale è pieno, il ripiego personale resta quello
   che già c'è: il budget di prodotto non aggiunge nulla per lui.
5. Il prodotto **non si spegne mai**: nessun 503, nessun manutenzione — peggio
   il gratuito che il niente, che è la legge scritta in `tetto.ts:4-9`.

## 5. COME MARCO LO CAMBIA

Il numero non sta nel codice: sta nella **configurazione governata
dall'Admin** che esiste già — `limiti-piani.ts` (`CHIAVE_LIMITI
= "limiti.piani.v1"`, `leggiLimiti()`:177, modificabile da
`admin-limiti-piani.ts` senza deploy, pannello `use-piani.ts`). Si aggiunge al
documento dei limiti un campo unico di prodotto (es. `budgetMensileEuro`,
accanto agli override per piano): Marco lo cambia dal pannello Admin, la
memoria di §3 lo rilegge alla scansione dopo. Il valore lo decidi tu; qui non
è proposto.

## 6. COSA VIDE L'UTENTE QUANDO RIPiega

**Nulla di nuovo.** Il ripiego di budget riusa il percorso esistente del
tetto personale: l'esito porta `motore: "gratuito"` con `motivo:
"tetto-di-uso"` e le interfacce mostrano le note che mostrano già oggi quando
un tetto è pieno (es. la riga che parla dell'espansione,
`ai.expand.quotaEsaurita` — 36 lingue). **Traduzioni nuove richieste: zero**
se il motivo è lo stesso; **una chiave × 36** solo se vorrai distinguere «per
economia di prodotto» da «per il tuo tetto» — decisione di marca, tua. I
paganti non vedono nulla.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
