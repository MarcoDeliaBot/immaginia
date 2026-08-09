import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// ESTONE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 8 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · `ordine.pulsante`: eesti VÕS § 55 lg 4 nõuab, et nupp oleks märgistatud sõnadega „tellimus koos maksekohustusega" või vastava üheselt mõistetava sõnastusega. Kasutasin imperatiivi „Esita maksekohustusega tellimus", mis on nupul loetav käsuna; kui tellija eelistab seaduse sõnastust sõna-sõnalt, tuleb
//  · `s6*`: direktiivi 2011/83/EL I lisa B osa eestikeelne ametlik tekst on „teie"-vormis ja umbisikuline, samas kui ülejäänud kiri on „sina"-vormis. Jätsin vormi ametlikuks (nt „täitke ja tagastage see vorm ainult juhul, kui…"), sest tegu on tsiteeritava tüüpvormiga — tulemuseks on teadlik tonaalne katk
//  · `s6Dichiarazione`: ametlik eestikeelne tekst on sõnastatud kauba müügi ja teenuse osutamise lepingu kohta ühes lauses („järgmise kauba müügi / järgmise teenuse osutamise"). Jätsin alles ainult teenust puudutava haru, sest Immaginia ei müü kaupa.
//  · „Codice del Consumo" jäi itaaliakeelsena sulgudesse koos eestikeelse seletusega „tarbijaseadustik", et lugeja mõistaks, millest jutt, aga viidatud norm jääks tuvastatavaks.
//  · `s2Prezzo` jt: „IVA inclusa" on tõlgitud kui „käibemaks sisaldub hinnas" — eesti kaubanduskeeles tavalisem kui „koos käibemaksuga", kuid mõlemad on korrektsed.
//  · `periodoMensile`/`periodoAnnuale`: itaalia keeles on need omadussõnad, mis liituvad sõnaga „abbonamento". Eesti keeles tegin neist liitnimisõnad („kuutellimus", „aastatellimus"), sest {piano} {periodo} jaoks („Immaginia Pro kuutellimus") on see ainus loomulik käänamata konstruktsioon. Sama tõttu on 
// ───────────────────────────────────────────────────────────────────────────
export const et: TestiConferma = {
  oggetto: "Tellimuse kinnitus — {piano} {periodo}",
  periodoMensile: "kuutellimus",
  periodoAnnuale: "aastatellimus",
  titolo: "Sinu tellimus on kinnitatud",
  salutoCon: "Tere, {nome}!",
  salutoSenza: "Tere!",
  intro: "{saluto} Aitäh! Allpool on kinnitus lepingu kohta, mille just sõlmisid. Hoia see alles: siin on teave, mille peame sulle seaduse järgi andma kujul, mida saad igal ajal uuesti lugeda, ja tingimused, millega nõustusid, on selle kirja manuses.",
  pulsante: "Ava Immaginia",
  piede: "Said selle kirja, sest ostsid Immaginias tellimuse: see on sinu tellimuse kinnitus, mitte reklaam. Manuses on teenusetingimused selles versioonis, millega nõustusid.",
  s1Titolo: "Mida sa ostsid",
  s1Cosa: "{piano}, {periodo}.",
  s1Descrizione: "Immaginia on graafikaredaktor, mis töötab brauseris. Pakett {livello} sisaldab: {caratteristiche}.",
  carSpazio: "{valore} ruumi sinu projektide jaoks",
  carAi: "{valore} tehisintellekti toimingut kuus",
  carBrand: "{valore} brändikomplekti",
  carMusica: "{valore} muusikapala kuus",
  s2Titolo: "Kui palju see maksab",
  s2Prezzo: "{importo} € {perPeriodo}, käibemaks sisaldub hinnas. Lisatasusid ei ole.",
  perPeriodoMensile: "kuus",
  perPeriodoAnnuale: "aastas",
  s2OggiZero: "Täna me sinult midagi ei võtnud: praegu kasutad auhindadega teenitud kuid. Ülal olev hind hakkab kehtima siis, kui need otsa saavad.",
  s2OggiMeno: "Täna võtsime sinult {importo} €, sest kasutasid soodustust. Ülal olev hind on lepingujärgne hind.",
  s2Rincaro: "Kaheteistkümne kuu pärast muutub uuendamise hinnaks {importo} € {perPeriodo}. Ütleme seda sulle juba praegu, sest see on osa lepingust: tegu ei ole hiljem otsustatud tõusuga.",
  s2Primi500: "Oled esimese 500 kliendi seas: see hind jääb sinu jaoks kehtima ka uuendamistel, kuni sa tellimust ei katkesta.",
  s3Titolo: "Millal see algab ja kuidas maksid",
  s3Data: "Tellimus {data}.",
  s3Pagamento: "Maksid kaardi või PayPaliga Stripe'i kaudu, kes haldab makset meie eest: sinu kaardiandmed ei liigu läbi meie serverite.",
  s3Attivo: "Teenus on kohe aktiivne: võid sisse logida ja kasutada kõiki oma paketi funktsioone niipea, kui selle kirja kätte saad.",
  s3Rinnovo: "Järgmine uuendamine on kavas {data}.",
  s4Titolo: "Kestus, uuendamine ja lõpetamine",
  s4DurataMensile: "Leping kestab ühe kuu ja uueneb ise iga kuu, kuni sa selle üles ütled.",
  s4DurataAnnuale: "Leping kestab ühe aasta ja uueneb ise igal aastal, kuni sa selle üles ütled.",
  s4NessunVincolo: "Minimaalset kestust ei ole: sa ei ole seotud ühekski perioodiks.",
  s4Disdetta: "Võid tellimuse igal ajal üles öelda oma konto seadetest ({url}), ühe klõpsuga ja midagi selgitamata. Ülesütlemine jõustub juba makstud perioodi lõpus: selle päevani saad kõike edasi kasutada.",
  s5Titolo: "Sinu taganemisõigus",
  s5Diritto: "Kui ostad tarbijana, on sul lepingu sõlmimisest alates 14 päeva aega meelt muuta, ilma et peaksid seda kuidagi põhjendama.",
  s5Come: "Selle kasutamiseks piisab sinu selgest avaldusest: kirjuta aadressil {email} enne 14 päeva möödumist. Erilist vormi ei ole vaja — sobib iga lause, millest on arusaadav, et soovid lepingust taganeda.",
  s5Rimborso: "Maksame raha tagasi 14 päeva jooksul alates sinu teatest, sama maksevahendiga, mida kasutasid, ja ilma igasuguse kuluta sinu jaoks.",
  s5ConSpunta: "Palusid teenuse kohe aktiveerida, enne 14 päeva möödumist. Kui taganed lepingust nende päevade jooksul, võtame sinult ainult võrdelise osa nende päevade eest, mil teenus sul oli — see arvutatakse kokkulepitud koguhinna alusel. Ülejäänu maksame sulle tagasi.",
  s5SenzaSpunta: "Sa ei palunud meil teenust enne 14 päeva möödumist aktiveerida. Aktiveerisime selle siiski, sest meie meelest ei ole õige panna sind pärast maksmist kaks nädalat ootama — aga tagajärg on sinu kasuks: kui taganed lepingust 14 päeva jooksul, maksame sulle kogu summa tagasi ega pea kasutatud päevade eest midagi kinni.",
  s5Continuativo: "Meie teenus on pidevalt osutatav digiteenus, mitte ühekordselt allalaaditav fail: taganemisõigus ei kao selle tõttu, et teenus on juba aktiivne.",
  s6Titolo: "Taganemisavalduse tüüpvorm",
  s6Avvertenza: "(täitke ja tagastage käesolev vorm üksnes juhul, kui soovite lepingust taganeda)",
  s6Destinatario: "Kellele: {venditore}",
  s6Dichiarazione: "Käesolevaga taganen/taganeme (*) lepingust, mille esemeks on järgmine teenus:",
  s6Ordinato: "Tellimuse esitamise kuupäev (*) / kättesaamise kuupäev (*):",
  s6Nome: "Tarbija(te) nimi:",
  s6Indirizzo: "Tarbija(te) aadress:",
  s6Firma: "Tarbija(te) allkiri (ainult juhul, kui vorm esitatakse paberkandjal):",
  s6Data: "Kuupäev:",
  s6Nota: "(*) Mittevajalik maha tõmmata.",
  s7Titolo: "Mille sa märkisid ja millal",
  s7Spunta1: "{data} märkisid: „{spunta}”",
  s7Spunta2Si: "Ja märkisid ka: „{spunta}”",
  s7Spunta2No: "Sa ei märkinud kohese aktiveerimise taotlust: ruut oli tühi ja jätsid selle tühjaks.",
  s7Termini: "Nõustusid teenusetingimustega, versioon {versione}. Leiad need selle kirja manusest tekstifailina: hoia neid koos selle kirjaga alles, sest need on sinu lepingule kohalduv versioon.",
  s7TerminiAltraLingua: "Nõustusid teenusetingimustega, versioon {versione}. Leiad need selle kirja manusest tekstifailina, keeles {lingua}: leping on olemas ainult itaalia ja inglise keeles ning kehtiv on itaaliakeelne versioon. Kui vajad selgitust oma keeles, kirjuta meile ja me anname selle.",
  s8Titolo: "Seadusjärgne vastavusgarantii",
  s8Garanzia: "Nagu iga tarbijale müüdud digiteenuse puhul, on sul õigus seadusjärgsele vastavusgarantiile, mis on ette nähtud tarbijaseadustiku (Codice del Consumo) artiklites 135-octies ja järgnevates: kui teenus ei tööta lubatud viisil, võid nõuda meilt selle korda tegemist ja, kui meil see ei õnnestu, saada hinnaalanduse või lepingu lõpetamise koos kasutamata osa tagasimaksega.",
  s8Aggiornamenti: "Uuendused, mis on vajalikud teenuse vastavuse säilitamiseks, sisalduvad hinnas kogu tellimuse kestuse jooksul.",
  s9Titolo: "Kuidas see töötab ja millega",
  s9Browser: "Immaginia töötab ajakohases brauseris (Chrome, Edge, Firefox või Safari) arvutis, tahvelarvutis ja telefonis: midagi ei ole vaja installida ega ole vaja mingit kindlat operatsioonisüsteemi.",
  s9Export: "Võid oma projekte eksportida PNG-, JPG-, WebP-, SVG- ja PDF-vormingus ning salvestada tööfaili, et see hiljem uuesti laadida. Me ei pane sinu paketi eksportidele vesimärke ega blokeeri allalaadimist.",
  s9Fine: "Kui ühel päeval tellimuse üles ütled või lähed üle tasuta paketile, jäävad sinu projektid sinu omaks: võid neid alati avada, muuta ja alla laadida. Kehtima hakkavad jälle tasuta paketi piirid, aga me ei pane midagi luku taha.",
  s10Titolo: "Kaebused ja klienditugi",
  s10Reclami: "Iga mure või kaebuse korral kirjuta aadressil {email} või esita taotlus siin: {url}. Vastame kahe tööpäeva jooksul.",
  s10Indirizzo: "Kirjalike kaebuste aadress on sama mis asukoha aadress: {indirizzo}.",
  s11Titolo: "Kes sulle teenuse müüs",
  s11Societa: "{riga}.",
  s11Contatti: "E-post: {email}. E-arve saaja kood: {sdi}.",
};
