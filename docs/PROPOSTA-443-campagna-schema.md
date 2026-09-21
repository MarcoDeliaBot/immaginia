# PROPOSTA 443 — LO SCHEMA PER SALVARE LA PROVENIENZA (ARRESTO DELLA LETTERA)
*Voce 89 — la proposta di schema che accompagna la cattura (16/9). Zero codice di prodotto toccato.*

---

## PERCHÉ È UN ARRESTO

La tabella `user` (`src/db/schema.ts:22-39`) ha: `id, name, email,
emailVerified, image, password` (+ `handle` e `betaStorico` nate raw via
`/admin/migrate`). **Non esiste nessun campo jsonb o di metadati** che possa
ospitare i valori della campagna senza una migrazione — verificato su tutto
`src/db/schema.ts` (i jsonb esistenti sono di licenze, libro collaborativo,
opzioni versionate: tabelle altre).

La lettera ferma qui la costruzione: sotto, la proposta di schema per chi
deciderà di accenderla.

## LA PROPOSTA — tabella laterale, non colonna su `user`

```sql
CREATE TABLE IF NOT EXISTS "user_campagna" (
  "userId" text PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
  "sorgente" text,
  "medio" text,
  "campagna" text,
  "riferimento" text,
  "creatoIl" timestamp NOT NULL DEFAULT now()
);
```

Perché una tabella e non una colonna jsonb su `user`:
- **il riquadro Admin chiede un GROUP BY** («iscritti per sorgente, ultimi 30
  giorni»): con la tabella laterale è una query di aggregazione diretta
  (`SELECT "sorgente", COUNT(*) FROM "user_campagna" WHERE "creatoIl" > now()
  - interval '30 days' GROUP BY 1 ORDER BY 2 DESC`);
- una colonna jsonb su `user` costringerebbe a estrarre e raggruppare in SQL
  su jsonb per lo stesso risultato;
- la tabella cresce con gli iscritti (una riga per iscritto), non con le
  visite: nessun peso;
- il nome dei campi è già il mapping dei valori del cookie (`s`→sorgente,
  `m`→medio, `c`→campagna, `r`→riferimento).

## I DUE PUNTI DI AGGANCIO (dichiarati, fuori da questo consegna)

1. **La cattura alla prima visita**: `campagna-cattura.ts` è pronto e provato;
   manca UNA chiamata nel middleware (`src/middleware.ts`, fuori dal
   territorio di questa lettera): leggere `request.nextUrl.searchParams`,
   chiamare `catturaCampagna`, e se torna non-null scrivere
   `intestazioneCookieCampagna(...)` tra i cookie della risposta.
2. **La registrazione**: `users.ts:249` (l'INSERT di chi si iscrive con
   password) e il `createUser` dell'adapter OAuth (`auth.ts` — chi entra con
   Google/GitHub ha pure una provenienza): leggere il cookie
   `immaginia.campagna` con `leggiCampagna`, e scrivere la riga
   `user_campagna` accanto all'utente appena creato. Best-effort come
   `betaStorico`: se la scrittura fallisce la registrazione non fallisce.

## COSA COMPRA LA SEQUENZA

Cookie (questa consegna) + colonna/tabella (migrazione futura) + i due
agganci (riga del middleware, riga di scrittura alla registrazione) = il
riquadro Admin «Da dove arrivano» diventa una SELECT già descritta in questa
proposta.

---

*Il modulo di cattura è la SOLA parte consegnata in codice, come autorizza
l'arresto della lettera.*
