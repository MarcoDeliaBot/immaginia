# LETTERA 215 — ARRESTO: la presenza visibile della voce 134 è GIÀ fusa (voce 248, 3/9) con la sua prova a due browser (esecutore previsto: Gemello 1)

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. ROADMAP
> riga 1086 (voce 134): «C4 deve diventare una funzione visibile e provabile: due persone
> autorizzate aprono lo stesso progetto e vedono presenza, avatar, cursori, selezioni…».
> La prima tranche chiesta — l'indicatore «chi c'è» nell'editor, alimentato dalla presenza
> esistente, con e2e a due contesti — esiste su main. Ramo `claude/309-collaborazione-simultanea`
> su origin (fuso l'6/9 come `8938c651a`): solo architettura, zero codice.

## La misura che ferma la lettera

| cosa | dove | misura |
|---|---|---|
| l'indicatore nell'editor | `src/features/editor/components/navbar.tsx:1915-1933` | `data-testid="presenza-collaboratori"`, un cerchio per persona (`presenza-avatar`, iniziali, nome nel `title`, max 5), commento «VOCE 134: chi sta lavorando qui adesso» |
| da dove arriva | `editor.tsx:1571` (`presenti`), `:1589` (`onPresenti: setPresenti`), `:1758` (`presenti={presenti}`) | il sondaggio lo consegna a ogni giro |
| il sondaggio | `src/features/editor/utils/sondaggio-progetto.ts:68-71` (`PresenzaCollaboratore`), `:105` (`onPresenti`), passo 2,5 s (`:107`) | «senza chi guarda» |
| il server | `src/app/api/[[...route]]/collaboration.ts:1211-1240` (membri), `:1056-1090` (ospite) | upsert `projectPresence` + select degli ultimi 10 s |
| le tabelle | `src/db/schema.ts:343-345` (`project_presence`), `ensure-product-tables.ts:214` | esistono, già in produzione |
| e2e a due browser | `e2e/smoke-collab-due-sessioni.mjs:143-146` | «presenza: A vede Bruno e non se stessa» |
| e2e con l'ospite | `e2e/smoke-collab-ospite.mjs:193-194` | «il proprietario vede “Giulia (ospite)” nella presenza» |
| nel rito | `package.json:50` (`test:e2e:smoke`) | tutte e due le prove sono nel comando |
| prove server | `tests/collaborazione-ospite-rotte.test.ts:110,184` | l'upsert e la select della presenza, intercettati |
| chi l'ha portata | `514045310` (3/9, voce 248, tre tranche di Claude Code) | «presenza col nome scelto» |
| cosa manca (309) | `docs/proposta-voce-134-collaborazione-simultanea.md` §4, §6, §7 | bus in tempo reale (Ably: gratis ≤200 connessioni, poi 29 $/mese — **decisione di Marco**, §7.1) e cursori/selezione altrui come overlay HTML sul canvas (2-3 giorni) |

Una lettera «indicatore chi c'è + e2e a due contesti» avrebbe rifatto il commit del 3/9.

## Cosa resterebbe, e a chi

1. **Marco** (proposta §7): il fornitore del bus (Ably consigliato), se gli ospiti viaggiano sul
   bus, il passo del sondaggio residuo. Senza il bus i **cursori** a 2,5 s non hanno senso.
2. **Tranche visibile senza costo** (D1, da confermare da ZCode): la **selezione altrui** — chi
   tiene selezionato quale oggetto — può viaggiare nel sondaggio di oggi: una colonna
   `selezione text` su `project_presence` (Gemello 2: `admin-migrations.ts`, idioma
   `CREATE TABLE IF NOT EXISTS`, blocco nuovo numerato) + il contorno colorato nell'overlay
   (Gemello 1, proposta §4, «non oggetti Fabric»). Prova: la e2e a due sessioni estesa con
   «A seleziona, B vede il contorno di A». È l'unica tranche che si chiude in 1-3 commit
   senza la decisione sul bus. Il cervello decide se scriverla come 215-bis.
3. Registro (cervello): la riga 1086 non dice che presenza e avatar sono fatti dal 3/9.
