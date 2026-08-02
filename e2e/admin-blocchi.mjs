// ─────────────────────────────────────────────────────────────────────────────
// APRIRE UN BLOCCO DEL PANNELLO DI AMMINISTRAZIONE (29/7)
//
// Dal 28/7 `/admin` non è più una colonna di dodici sezioni tutte aperte: ogni
// sezione rara vive in un `<details>` CHIUSO, col titolo sempre leggibile
// (`admin-blocco.tsx`). È una scelta voluta e giusta — la pagina diventa un
// indice invece di venti schermate da scorrere.
//
// Ma tre suite ci sono cadute dentro tutte insieme, e vale la pena scrivere
// PERCHÉ, perché il sintomo inganna: i pannelli sono ancora nel DOM. Quello che
// manca è la VISIBILITÀ, ed è esattamente ciò che `waitForSelector` aspetta per
// difetto (`state: "visible"`). Quindi il selettore esiste, la pagina è a
// posto, e la prova sta ferma venti secondi per poi morire in timeout senza
// dire niente di utile. `test-pages-editor`, `test-admin-smtp` e
// `test-abuse-console` sono rimaste rosse tre corse di CI di fila.
//
// Il commit che ha introdotto i blocchi diceva «verificato: `npm run check`
// verde» — ed era vero. Ma `npm run check` non apre nessuna pagina nel
// browser: le suite che aprono davvero `/admin` girano in un altro passo. È la
// regola già scritta in CLAUDE.md, pagata un'altra volta: una funzione senza
// prova in browser non è consegnata.
//
// Qui si CLICCA il titolo, come farebbe una persona, invece di forzare
// l'attributo `open` da JavaScript: React possiede quell'attributo tramite la
// prop `apertoDiDefault`, e un ridisegno se lo riprenderebbe. E se un giorno il
// pannello tornasse fuori da un `<details>`, questa funzione non fa nulla e le
// prove restano verdi: non conosce la struttura, la cerca.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Rende visibile il pannello `testid`, aprendo il blocco che lo contiene.
 * Sostituisce la `waitForSelector` che c'era prima: aspetta comunque, ma
 * aspetta la cosa giusta.
 */
export const apriBlocco = async (page, testid, timeout = 20_000) => {
  const pannello = page.locator(`[data-testid="${testid}"]`);
  // `attached` e non `visible`: dentro un blocco chiuso è nel DOM ma nascosto,
  // ed è proprio quello lo stato in cui dobbiamo trovarlo per poterlo aprire.
  await pannello.waitFor({ state: "attached", timeout });

  // `ancestor-or-self` e non `ancestor` (2/8): dal giro di oggi certe sezioni
  // NON stanno dentro un blocco, sono diventate il blocco — `admin-templates`
  // è il `<details>` stesso. Con `ancestor` la ricerca non trovava niente, la
  // funzione non apriva nulla e l'attesa passava lo stesso, perché un blocco
  // chiuso il suo titolo lo mostra: verde, col contenuto ancora invisibile.
  // Esattamente il tipo di verifica che mente invece di mancare.
  const blocco = pannello.locator("xpath=ancestor-or-self::details[1]");
  if ((await blocco.count()) > 0 && !(await blocco.evaluate((d) => d.open))) {
    await blocco.locator("summary").click();
  }

  // Il controllo vero resta questo: alla fine il pannello si deve VEDERE.
  await pannello.waitFor({ state: "visible", timeout: 5_000 });
};
