import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// UNGHERESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 2 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Magázás (Ön-forma) végig, az olasz tegezés helyett. Magyarul egy ismeretlen fogyasztónak küldött szerződéses e-mailben a tegezés hiteltelen, és a hivatalos nyilatkozatminta maga is magázó („töltse ki és juttassa vissza”): a kettő keverése ütközne. A mondatok rövidek maradtak, hivatalnoknyelv nélkül.
//  · s6*: a 2011/83/EU irányelv I. melléklet B. részének magyar hivatalos szövegét használtam, beleértve a „(*) A nem kívánt rész törlendő.” zárómondatot. A magyar átültetés (45/2014. (II. 26.) Korm. rendelet 2. melléklete) ennél egyszerűsített mintát közöl, csillagos változatok nélkül; mivel az olasz er
//  · ordine.pulsante: „Fizetési kötelezettséggel járó megrendelés” — a 45/2014. Korm. rendelet 15. §-ának szó szerinti fordulata. Egy lektor javasolhatná a felszólító változatot („Megrendelem fizetési kötelezettséggel”), amit a piac szintén használ; a jogszabály betű szerinti szövegét választottam, mert 
//  · s5: végig „elállás”. A magyar jog folyamatos szolgáltatásnál a teljesítés megkezdése után technikailag „felmondás”-t emleget, és a hivatalos jogosultság neve „elállási/felmondási jog”; a fogyasztó felé az „elállás” érthetőbb, ezért a mintában (s6) meghagytam a hivatalos kettős alakot, a folyószövegb
//  · s8: „garanzia legale di conformità” → „jogszabályon alapuló kellékszavatosság”. Pontos magyar megfelelő nincs: a digitális szolgáltatásokra vonatkozó 373/2021. Korm. rendelet „szerződésszerűség”-ről és kellékszavatosságról beszél, „megfelelőségi garancia” nem használatos. A hivatkozott norma olasz m
//  · „Termini di Servizio” → „Általános Szerződési Feltételek”, mert magyar fogyasztói szerződésnél ez a felismerhető megnevezés (ÁSZF); a szó szerinti „Szolgáltatási Feltételek” idegenül hatna.
// ───────────────────────────────────────────────────────────────────────────
export const hu: TestiConferma = {
  oggetto: "Rendelés visszaigazolása — {piano}, {periodo} előfizetés",
  periodoMensile: "havi",
  periodoAnnuale: "éves",
  titolo: "Visszaigazoltuk a rendelését",
  salutoCon: "Kedves {nome},",
  salutoSenza: "Üdvözöljük,",
  intro: "{saluto} köszönjük. Alább megtalálja az imént megkötött szerződés visszaigazolását. Őrizze meg: azokat az információkat tartalmazza, amelyeket a törvény szerint olyan formában kell megadnunk, hogy bármikor újra elolvashassa őket. Az elfogadott Általános Szerződési Feltételeket csatoltuk ehhez az e-mailhez.",
  pulsante: "Immaginia megnyitása",
  piede: "Azért kapja ezt az e-mailt, mert előfizetést vásárolt az Immaginián: ez a rendelése visszaigazolása, nem reklámüzenet. Csatolva megtalálja az Általános Szerződési Feltételeket abban a verzióban, amelyet elfogadott.",
  s1Titolo: "Mit vásárolt",
  s1Cosa: "{piano}, {periodo} előfizetés.",
  s1Descrizione: "Az Immaginia böngészőben működő grafikai szerkesztő. A {livello} csomag tartalma: {caratteristiche}.",
  carSpazio: "{valore} tárhely a projektjeihez",
  carAi: "havi {valore} mesterséges intelligencia művelet",
  carBrand: "{valore} arculati készlet",
  carMusica: "havi {valore} zeneszám",
  s2Titolo: "Mennyibe kerül",
  s2Prezzo: "{importo} € {perPeriodo}, áfával együtt. Nincsenek további költségek.",
  perPeriodoMensile: "havonta",
  perPeriodoAnnuale: "évente",
  s2OggiZero: "Ma semmit nem számítottunk fel: azokat a hónapokat használja, amelyeket a jutalmakkal szerzett. A fenti ár az, amit akkor fizet majd, amikor ezek elfogynak.",
  s2OggiMeno: "Ma {importo} €-t számítottunk fel, mert kedvezményt vett igénybe. A fenti ár a szerződés szerinti ár.",
  s2Rincaro: "Tizenkét hónap után a megújítás ára {importo} € {perPeriodo} lesz. Most mondjuk el, mert a szerződés része: nem utólag eldöntött emelés.",
  s2Primi500: "Ön az első 500 ügyfél között van: ez az ár a megújításokkor is az Öné marad, amíg meg nem szakítja az előfizetést.",
  s3Titolo: "Mikor indul és hogyan fizetett",
  s3Data: "Rendelés dátuma: {data}.",
  s3Pagamento: "Kártyával vagy PayPallal fizetett a Stripe-on keresztül, amely a fizetést kezeli nekünk: a kártyaadatai nem jutnak el a szervereinkig.",
  s3Attivo: "A szolgáltatás azonnal aktív: amint megkapja ezt az e-mailt, beléphet, és használhatja a csomagja összes funkcióját.",
  s3Rinnovo: "A következő megújítás várható időpontja: {data}.",
  s4Titolo: "Időtartam, megújítás és lemondás",
  s4DurataMensile: "A szerződés egy hónapra szól, és havonta magától megújul, amíg le nem mondja.",
  s4DurataAnnuale: "A szerződés egy évre szól, és évente magától megújul, amíg le nem mondja.",
  s4NessunVincolo: "Nincs minimális időtartam: semmilyen időszakra nem kötelezi el magát.",
  s4Disdetta: "Bármikor lemondhatja a fiókja beállításaiban ({url}), egyetlen kattintással, indokolás nélkül. A lemondás a már kifizetett időszak végén lép hatályba: addig a napig mindent tovább használhat.",
  s5Titolo: "Az Ön elállási joga",
  s5Diritto: "Ha fogyasztóként vásárol, a szerződés megkötésétől számított 14 napon belül meggondolhatja magát, indokolás nélkül.",
  s5Come: "Ehhez elég egy kifejezett nyilatkozat: írjon a(z) {email} címre, mielőtt a 14 nap letelik. Nincs szükség külön űrlapra — bármilyen mondat megfelel, amelyből kiderül, hogy el kíván állni.",
  s5Rimborso: "A közlésétől számított 14 napon belül visszatérítjük az összeget, ugyanazzal a fizetési móddal, amelyet használt, minden költség nélkül.",
  s5ConSpunta: "Ön azt kérte, hogy a szolgáltatást azonnal, a 14 nap letelte előtt indítsuk el. Ha ezekben a napokban eláll, csak azoknak a napoknak az arányos díját számítjuk fel, amelyeken a szolgáltatás a rendelkezésére állt; ezt az arányos díjat a megállapodás szerinti teljes ár alapján számítjuk ki, a többit pedig visszafizetjük.",
  s5SenzaSpunta: "Nem kérte tőlünk, hogy a szolgáltatást a 14 nap letelte előtt indítsuk el. Mi mégis elindítottuk, mert helytelennek tartanánk, hogy fizetés után két hetet várjon — de a következmény az Ön javára szól: ha 14 napon belül eláll, a teljes összeget visszafizetjük, és semmit nem tartunk vissza a felhasznált napokért.",
  s5Continuativo: "A miénk folyamatos digitális szolgáltatás, nem egyszer letölthető fájl: az elállási jog nem szűnik meg attól, hogy a szolgáltatás már aktív.",
  s6Titolo: "Elállási/felmondási nyilatkozatminta",
  s6Avvertenza: "(csak a szerződéstől való elállási/felmondási szándék esetén töltse ki és juttassa vissza)",
  s6Destinatario: "Címzett: {venditore}",
  s6Dichiarazione: "Alulírott/ak (*) kijelentem/kijelentjük (*), hogy gyakorlom/gyakoroljuk (*) elállási/felmondási jogomat/jogunkat (*) az alábbi szolgáltatás nyújtására irányuló szerződés tekintetében:",
  s6Ordinato: "Szerződéskötés időpontja (*) / átvétel időpontja (*):",
  s6Nome: "A fogyasztó(k) neve:",
  s6Indirizzo: "A fogyasztó(k) címe:",
  s6Firma: "A fogyasztó(k) aláírása (kizárólag papíron tett nyilatkozat esetén):",
  s6Data: "Kelt:",
  s6Nota: "(*) A nem kívánt rész törlendő.",
  s7Titolo: "Mit pipált ki, és mikor",
  s7Spunta1: "{data} napon ezt pipálta ki: „{spunta}”",
  s7Spunta2Si: "És ezt is kipipálta: „{spunta}”",
  s7Spunta2No: "Az azonnali aktiválás kérését nem pipálta ki: a négyzet üres volt, és üresen is hagyta.",
  s7Termini: "Elfogadta az Általános Szerződési Feltételek {versione} verzióját. Szöveges fájlként csatoltuk ehhez az e-mailhez: őrizze meg az e-maillel együtt, mert ez az a verzió, amely a szerződésére alkalmazandó.",
  s7TerminiAltraLingua: "Elfogadta az Általános Szerződési Feltételek {versione} verzióját. Szöveges fájlként csatoltuk ehhez az e-mailhez, ezen a nyelven: {lingua}. A szerződés csak olaszul és angolul létezik, és az olasz változat az irányadó. Ha a saját nyelvén kér magyarázatot, írjon nekünk, és megadjuk.",
  s8Titolo: "A jogszabályon alapuló kellékszavatosság",
  s8Garanzia: "Mint minden fogyasztónak értékesített digitális szolgáltatás esetén, Önt megilleti a Codice del Consumo (az olasz fogyasztóvédelmi törvénykönyv) 135-octies. és az azt követő cikkeiben előírt, jogszabályon alapuló kellékszavatosság: ha a szolgáltatás nem a megígért módon működik, kérheti tőlünk a helyreállítását, és ha ez nem sikerül, árleszállítást kérhet, vagy a szerződés megszüntetését az igénybe nem vett rész visszatérítésével.",
  s8Aggiornamenti: "A szolgáltatás szerződésszerűségének fenntartásához szükséges frissítések benne vannak az árban, az előfizetés teljes időtartama alatt.",
  s9Titolo: "Hogyan működik, és mivel",
  s9Browser: "Az Immaginia naprakész böngészőben működik (Chrome, Edge, Firefox vagy Safari), számítógépen, tableten és telefonon: nincs mit telepíteni, és nem kell hozzá külön operációs rendszer.",
  s9Export: "A projektjeit PNG, JPG, WebP, SVG és PDF formátumban exportálhatja, és elmentheti a munkafájlt is, hogy később újra betöltse. A csomagjából származó exportokra nem teszünk vízjelet, és nem tiltjuk le a letöltést.",
  s9Fine: "Ha egy nap lemondja az előfizetést, vagy átvált az ingyenes csomagra, a projektjei az Önéi maradnak: bármikor megnyithatja, szerkesztheti és letöltheti őket. Az ingyenes csomag korlátai lépnek újra érvénybe, de semmit nem zárunk el.",
  s10Titolo: "Panaszok és ügyfélszolgálat",
  s10Reclami: "Bármilyen problémával vagy panasszal írjon a(z) {email} címre, vagy nyisson kérelmet itt: {url}. Két munkanapon belül válaszolunk.",
  s10Indirizzo: "Az írásbeli panaszok címe megegyezik a székhely címével: {indirizzo}.",
  s11Titolo: "Ki adta el Önnek a szolgáltatást",
  s11Societa: "{riga}.",
  s11Contatti: "Elektronikus levélcím: {email}. Az elektronikus számla címzetti kódja: {sdi}.",
};
