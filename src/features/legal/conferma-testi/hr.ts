import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// CROATO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 1 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Terminologija recesso: koristio sam „jednostrani raskid ugovora”, izraz iz hrvatskog Zakona o zaštiti potrošača i pripadajućeg Pravilnika (NN 72/14), a ne „odustajanje od ugovora” iz službenog EUR-Lex prijevoda Direktive 2011/83/EU. Recenzent koji polazi od teksta direktive očekivat će „odustajanje”
//  · s6* obrazac: hrvatska transpozicija propisuje pojednostavljeni obrazac samo u jednini, bez naizmjeničnih oblika „ja/mi (*)”. Budući da zadani niz stringova traži strukturu iz Priloga I. B direktive, zadržao sam tu strukturu (uključujući „(*) Prekrižite nepotrebno.”) uz nacionalnu terminologiju — dak
//  · ordine.pulsante: upotrijebio sam zakonsku imeničku formulaciju „Narudžba s obvezom plaćanja”. U praksi hrvatski trgovci češće pišu glagolski oblik „Naruči s obvezom plaćanja” / „Naručite uz obvezu plaćanja”; oba zadovoljavaju čl. 8. st. 2., ali imenički oblik doslovno prati zakonski tekst.
//  · Oslovljavanje: cijeli tekst je u „vi” obliku (tikanje nepoznate osobe u trgovačkoj komunikaciji u Hrvatskoj zvuči neprimjereno), ali sa zamjenicama malim slovom (vas, vam, vaš). Tradicionalna norma za pismo upućeno imenovanoj osobi traži veliko „Vi”; malo slovo odabrano je zbog neformalnijeg tona pr
//  · Ime marke ne dekliniram (uputa 8), pa sam gdje god je bilo moguće upotrijebio apoziciju („pretplatu na uslugu Immaginia”, „Aktivirajte uslugu Immaginia”) da rečenica ostane gramatična. Iznimka je gumb „Otvorite Immaginia”, gdje bi hrvatska gramatika tražila akuzativ „Immaginiu”.
//  · {periodo}: preveden je kao pridjev ženskog roda („mjesečna” / „godišnja”), a imenica „pretplata” dodana je u rečenicu, jer se „mensile/annuale” u hrvatskom ne može upotrijebiti samostalno. Ako se ista varijabla drugdje kombinira s imenicom drugog roda, treba je provjeriti.
// ───────────────────────────────────────────────────────────────────────────
export const hr: TestiConferma = {
  oggetto: "Potvrda narudžbe — {piano}, {periodo} pretplata",
  periodoMensile: "mjesečna",
  periodoAnnuale: "godišnja",
  titolo: "Vaša narudžba je potvrđena",
  salutoCon: "Pozdrav, {nome},",
  salutoSenza: "Pozdrav,",
  intro: "{saluto} hvala vam. U nastavku je potvrda ugovora koji ste upravo sklopili. Sačuvajte je: sadrži podatke koje vam po zakonu moramo dati u obliku koji možete ponovno pročitati kad god želite, a Uvjeti koje ste prihvatili priloženi su ovoj poruci.",
  pulsante: "Otvorite Immaginia",
  piede: "Ovu poruku primate jer ste kupili pretplatu na uslugu Immaginia: ovo je potvrda vaše narudžbe, a ne reklamna poruka. U privitku su Uvjeti pružanja usluge u verziji koju ste prihvatili.",
  s1Titolo: "Što ste kupili",
  s1Cosa: "{piano}, {periodo} pretplata.",
  s1Descrizione: "Immaginia je uređivač grafike koji radi u pregledniku. Paket {livello} uključuje: {caratteristiche}.",
  carSpazio: "{valore} prostora za vaše projekte",
  carAi: "{valore} operacija umjetne inteligencije mjesečno",
  carBrand: "{valore} kompleta vizualnog identiteta",
  carMusica: "{valore} glazbenih podloga mjesečno",
  s2Titolo: "Koliko košta",
  s2Prezzo: "{importo} € {perPeriodo}, s uključenim PDV-om. Nema dodatnih troškova.",
  perPeriodoMensile: "mjesečno",
  perPeriodoAnnuale: "godišnje",
  s2OggiZero: "Danas vam nismo ništa naplatili: koristite mjesece koje ste osvojili nagradama. Cijena iznad je ona koju ćete plaćati kad oni isteknu.",
  s2OggiMeno: "Danas smo vam naplatili {importo} € jer ste iskoristili popust. Cijena iznad je ugovorena cijena.",
  s2Rincaro: "Nakon dvanaest mjeseci cijena obnove postaje {importo} € {perPeriodo}. Govorimo vam to već sada jer je dio ugovora: nije riječ o poskupljenju o kojem se odlučuje poslije.",
  s2Primi500: "Među prvih ste 500 kupaca: ova cijena ostaje vaša i pri obnovama, sve dok ne prekinete pretplatu.",
  s3Titolo: "Kad počinje i kako ste platili",
  s3Data: "Narudžba od {data}.",
  s3Pagamento: "Platili ste karticom ili putem usluge PayPal, a plaćanje za nas obrađuje Stripe: podaci vaše kartice ne prolaze kroz naše poslužitelje.",
  s3Attivo: "Usluga je aktivna odmah: možete se prijaviti i koristiti sve mogućnosti svojeg paketa čim primite ovu poruku.",
  s3Rinnovo: "Sljedeća obnova predviđena je za {data}.",
  s4Titolo: "Trajanje, obnova i otkaz",
  s4DurataMensile: "Ugovor traje mjesec dana i sam se obnavlja svaki mjesec, sve dok ga ne otkažete.",
  s4DurataAnnuale: "Ugovor traje godinu dana i sam se obnavlja svake godine, sve dok ga ne otkažete.",
  s4NessunVincolo: "Nema minimalnog trajanja: niste vezani ni na jedno razdoblje.",
  s4Disdetta: "Otkazati možete kad god želite, u postavkama svojeg računa ({url}), jednim klikom i bez objašnjavanja razloga. Otkaz stupa na snagu na kraju razdoblja koje ste već platili: do tog dana i dalje koristite sve.",
  s5Titolo: "Vaše pravo na jednostrani raskid ugovora",
  s5Diritto: "Ako kupujete kao potrošač, imate 14 dana od sklapanja ugovora da se predomislite, bez navođenja razloga.",
  s5Come: "Dovoljna je vaša izričita izjava: pošaljite poruku na {email} prije isteka tih 14 dana. Ne treba poseban obrazac — vrijedi svaka rečenica iz koje se razumije da želite raskinuti ugovor.",
  s5Rimborso: "Novac vam vraćamo u roku od 14 dana od vaše obavijesti, istim sredstvom plaćanja koje ste upotrijebili, bez ikakvih troškova za vas.",
  s5ConSpunta: "Zatražili ste da uslugu aktiviramo odmah, prije isteka roka od 14 dana. Ako u tom roku jednostrano raskinete ugovor, naplatit ćemo vam samo iznos razmjeran danima u kojima ste uslugu imali, izračunan na temelju ukupne ugovorene cijene: ostatak vam vraćamo.",
  s5SenzaSpunta: "Niste od nas zatražili da uslugu aktiviramo prije isteka roka od 14 dana. Ipak smo je aktivirali, jer nam se čini pogrešno da čekate dva tjedna nakon što ste platili — ali posljedica je u vašu korist: ako raskinete ugovor u roku od 14 dana, vraćamo vam cijeli iznos i ne zadržavamo ništa za dane koje ste iskoristili.",
  s5Continuativo: "Naša je usluga trajna digitalna usluga, a ne datoteka koja se preuzme jednom: pravo na jednostrani raskid ne gubi se time što je usluga već aktivna.",
  s6Titolo: "Ogledni obrazac za jednostrani raskid ugovora",
  s6Avvertenza: "(ispunite ga i pošaljite nam samo ako želite jednostrano raskinuti ugovor)",
  s6Destinatario: "Prima: {venditore}",
  s6Dichiarazione: "Ja/mi (*) ovime izjavljujem/izjavljujemo (*) da jednostrano raskidam/raskidamo (*) svoj/naš (*) ugovor o pružanju sljedeće usluge:",
  s6Ordinato: "Naručeno dana (*) / primljeno dana (*):",
  s6Nome: "Ime i prezime potrošača:",
  s6Indirizzo: "Adresa potrošača:",
  s6Firma: "Potpis potrošača (samo ako se ovaj obrazac šalje na papiru):",
  s6Data: "Datum:",
  s6Nota: "(*) Prekrižite nepotrebno.",
  s7Titolo: "Što ste označili i kada",
  s7Spunta1: "Dana {data} označili ste: „{spunta}”",
  s7Spunta2Si: "Označili ste i ovo: „{spunta}”",
  s7Spunta2No: "Niste označili zahtjev za trenutačnu aktivaciju: kućica je bila prazna i ostavili ste je praznom.",
  s7Termini: "Prihvatili ste Uvjete pružanja usluge, verzija {versione}. Priloženi su ovoj poruci kao tekstualna datoteka: sačuvajte ih zajedno s njom, jer je to verzija koja se primjenjuje na vaš ugovor.",
  s7TerminiAltraLingua: "Prihvatili ste Uvjete pružanja usluge, verzija {versione}. Priloženi su ovoj poruci kao tekstualna datoteka, na jeziku: {lingua}. Ugovor postoji samo na talijanskom i engleskom, a mjerodavna je talijanska verzija. Ako vam treba objašnjenje na vašem jeziku, javite nam i dat ćemo vam ga.",
  s8Titolo: "Zakonsko jamstvo usklađenosti",
  s8Garanzia: "Kao i kod svake digitalne usluge prodane potrošaču, imate pravo na zakonsko jamstvo usklađenosti predviđeno člancima 135-octies i sljedećima talijanskog Zakonika o zaštiti potrošača (Codice del Consumo): ako usluga ne radi kako je obećano, možete od nas tražiti da je popravimo, a ako u tome ne uspijemo, dobiti sniženje cijene ili raskid ugovora uz povrat neiskorištenog dijela.",
  s8Aggiornamenti: "Ažuriranja potrebna da usluga ostane usklađena uključena su u cijenu, za cijelo vrijeme trajanja pretplate.",
  s9Titolo: "Kako radi i s čime",
  s9Browser: "Immaginia radi u ažuriranom pregledniku (Chrome, Edge, Firefox ili Safari), na računalu, tabletu i mobitelu: nema se što instalirati i ne treba poseban operativni sustav.",
  s9Export: "Projekte možete izvesti u PNG, JPG, WebP, SVG i PDF, a možete spremiti i radnu datoteku pa je poslije ponovno učitati. Na izvoze iz vašeg paketa ne stavljamo vodeni žig i ne blokiramo preuzimanje.",
  s9Fine: "Ako jednog dana otkažete pretplatu ili prijeđete na besplatni paket, vaši projekti ostaju vaši: uvijek ih možete otvoriti, mijenjati i preuzeti. Ponovno vrijede ograničenja besplatnog paketa, ali ništa ne zaključavamo.",
  s10Titolo: "Prigovori i podrška",
  s10Reclami: "Za bilo kakav problem ili prigovor pišite na {email} ili otvorite zahtjev na {url}. Odgovaramo u roku od dva radna dana.",
  s10Indirizzo: "Adresa za pisane prigovore ista je kao adresa sjedišta: {indirizzo}.",
  s11Titolo: "Tko vam je prodao uslugu",
  s11Societa: "{riga}.",
  s11Contatti: "Elektronička pošta: {email}. Šifra primatelja za elektronički račun: {sdi}.",
};
