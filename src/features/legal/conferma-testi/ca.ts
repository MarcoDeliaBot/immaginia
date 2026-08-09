import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// CATALANO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · `ordine.pulsante`: el català no és llengua oficial de la UE i no hi ha una traducció oficial de l'art. 8 §2. He fet servir «Comanda amb obligació de pagament», calc de la fórmula francesa/italiana. Un revisor podria preferir la forma verbal «Fes la comanda amb obligació de pagament» o «Encarrega amb
//  · `s6*`: no existeix versió oficial catalana de l'annex I part B de la directiva 2011/83/UE (només castellana). He traduït fidelment de l'italià, però he mantingut el tractament de vós/impersonal dins del formulari («Ratlleu el que no correspongui»), perquè és un text que el consumidor copia i adreça 
//  · «Recesso» → «desistiment» (terme del dret de consum català i del TRLGDCU); no he fet servir «rescissió» ni «resolució», que en català jurídic designen figures diferents. Coherentment, «receti/recedi» → «desisteixis».
//  · «Disdetta/disdire» → «baixa/donar-se de baixa» en tot el text, per tenir el registre planer que demana el to. L'equivalent tècnic seria «denúncia del contracte», que aquí sonaria fora de lloc i es podria confondre amb una denúncia en sentit penal.
//  · `s8Garanzia`: he deixat «articoli 135-octies e seguenti del Codice del Consumo» sense traduir, com demana la consigna. Un revisor podria voler-hi afegir un aclariment entre parèntesis («la llei italiana del consum»), que no he inclòs per no afegir text al contracte.
//  · `s7Termini`: l'italià diu «conservali insieme a lei» (a l'email); ho he explicitat com «juntament amb aquest missatge» perquè en català el pronom quedaria ambigu.
// ───────────────────────────────────────────────────────────────────────────
export const ca: TestiConferma = {
  oggetto: "Confirmació de comanda — {piano} {periodo}",
  periodoMensile: "mensual",
  periodoAnnuale: "anual",
  titolo: "La teva comanda està confirmada",
  salutoCon: "Hola {nome},",
  salutoSenza: "Hola,",
  intro: "{saluto} gràcies. Aquí sota tens la confirmació del contracte que acabes de subscriure. Guarda-la: conté la informació que per llei t'hem de donar en un format que puguis rellegir quan vulguis, i els Termes que has acceptat van adjunts a aquest correu.",
  pulsante: "Obre Immaginia",
  piede: "Reps aquest correu perquè has comprat una subscripció a Immaginia: és la confirmació de la teva comanda, no un missatge publicitari. A l'adjunt hi trobaràs els Termes de Servei en la versió que has acceptat.",
  s1Titolo: "Què has comprat",
  s1Cosa: "{piano}, subscripció {periodo}.",
  s1Descrizione: "Immaginia és un editor gràfic que funciona al navegador. El pla {livello} inclou: {caratteristiche}.",
  carSpazio: "{valore} d'espai per als teus projectes",
  carAi: "{valore} operacions d'intel·ligència artificial al mes",
  carBrand: "{valore} kits de marca",
  carMusica: "{valore} peces musicals al mes",
  s2Titolo: "Quant costa",
  s2Prezzo: "{importo} € {perPeriodo}, IVA inclòs. No hi ha costos addicionals.",
  perPeriodoMensile: "al mes",
  perPeriodoAnnuale: "a l'any",
  s2OggiZero: "Avui no t'hem cobrat res: estàs fent servir els mesos que has guanyat amb els premis. El preu d'aquí sobre és el que pagaràs quan s'acabin.",
  s2OggiMeno: "Avui t'hem cobrat {importo} €, perquè has fet servir un descompte. El preu d'aquí sobre és el del contracte.",
  s2Rincaro: "Al cap de dotze mesos el preu de renovació passa a ser {importo} € {perPeriodo}. T'ho diem ara perquè forma part del contracte: no és un augment decidit després.",
  s2Primi500: "Ets entre els primers 500 clients: aquest preu continua sent el teu també a les renovacions, mentre no interrompis la subscripció.",
  s3Titolo: "Quan comença i com has pagat",
  s3Data: "Comanda del {data}.",
  s3Pagamento: "Has pagat amb targeta o PayPal a través de Stripe, que gestiona el pagament per nosaltres: les dades de la teva targeta no passen pels nostres servidors.",
  s3Attivo: "El servei està actiu des d'ara mateix: pots entrar i fer servir totes les funcions del teu pla tan bon punt rebis aquest correu.",
  s3Rinnovo: "La propera renovació està prevista per al {data}.",
  s4Titolo: "Durada, renovació i baixa",
  s4DurataMensile: "El contracte dura un mes i es renova tot sol cada mes, mentre no el donis de baixa.",
  s4DurataAnnuale: "El contracte dura un any i es renova tot sol cada any, mentre no el donis de baixa.",
  s4NessunVincolo: "No hi ha cap durada mínima: no quedes lligat per cap període.",
  s4Disdetta: "Pots donar-te de baixa quan vulguis des de la configuració del teu compte ({url}), amb un clic i sense haver de donar explicacions. La baixa té efecte al final del període que ja has pagat: fins aquell dia continues fent servir tot.",
  s5Titolo: "El teu dret de desistiment",
  s5Diritto: "Si compres com a consumidor tens 14 dies des de la subscripció del contracte per canviar d'opinió, sense haver de donar cap motiu.",
  s5Come: "Per exercir-lo n'hi ha prou amb una declaració teva explícita: escriu a {email} abans que s'acabin els 14 dies. No cal cap formulari concret — serveix qualsevol frase de la qual s'entengui que vols desistir.",
  s5Rimborso: "Et retornem l'import en un termini de 14 dies des de la teva comunicació, amb el mateix mitjà de pagament que has fet servir, sense cap cost per a tu.",
  s5ConSpunta: "Has demanat activar el servei de seguida, abans que s'acabin els 14 dies. Si desisteixes durant aquests dies només et cobrem la part proporcional als dies en què has tingut el servei, calculada sobre el preu total acordat: la resta te la tornem.",
  s5SenzaSpunta: "No ens has demanat activar el servei abans que s'acabin els 14 dies. L'hem activat igualment, perquè ens sembla malament fer-te esperar dues setmanes després d'haver pagat — però la conseqüència et va a favor: si desisteixes dins dels 14 dies et tornem l'import sencer, sense retenir res pels dies que has fet servir.",
  s5Continuativo: "El nostre és un servei digital continuat, no un fitxer que es descarrega un cop: el dret de desistiment no es perd pel fet que el servei ja estigui actiu.",
  s6Titolo: "Formulari de desistiment tipus",
  s6Avvertenza: "(omple'l i envia'ns-el només si vols desistir del contracte)",
  s6Destinatario: "Destinatari: {venditore}",
  s6Dichiarazione: "Per la present jo/nosaltres (*) us comunico/comuniquem (*) el desistiment del meu/nostre (*) contracte de prestació del servei següent:",
  s6Ordinato: "Demanat el (*) / rebut el (*):",
  s6Nome: "Nom del consumidor o dels consumidors:",
  s6Indirizzo: "Domicili del consumidor o dels consumidors:",
  s6Firma: "Signatura del consumidor o dels consumidors (només si aquest formulari es presenta en paper):",
  s6Data: "Data:",
  s6Nota: "(*) Ratlleu el que no correspongui.",
  s7Titolo: "Què has marcat, i quan",
  s7Spunta1: "El {data} vas marcar: «{spunta}»",
  s7Spunta2Si: "I també vas marcar: «{spunta}»",
  s7Spunta2No: "No vas marcar la sol·licitud d'activació immediata: la casella era buida i la vas deixar buida.",
  s7Termini: "Has acceptat els Termes de Servei, versió {versione}. Els trobaràs adjunts a aquest correu com a fitxer de text: guarda'ls juntament amb aquest missatge, perquè són la versió aplicable al teu contracte.",
  s7TerminiAltraLingua: "Has acceptat els Termes de Servei, versió {versione}. Els trobaràs adjunts a aquest correu com a fitxer de text, en {lingua}: el contracte només existeix en italià i en anglès, i la versió italiana és la que fa fe. Si necessites una explicació en la teva llengua, escriu-nos i te la donem.",
  s8Titolo: "La garantia legal de conformitat",
  s8Garanzia: "Com per a qualsevol servei digital venut a un consumidor, tens dret a la garantia legal de conformitat prevista pels articoli 135-octies e seguenti del Codice del Consumo: si el servei no funciona com s'ha promès, ens pots demanar que el restablim i, si no ho aconseguim, obtenir una reducció del preu o la fi del contracte amb el reemborsament de la part no gaudida.",
  s8Aggiornamenti: "Les actualitzacions necessàries per mantenir el servei conforme estan incloses en el preu, durant tota la durada de la subscripció.",
  s9Titolo: "Com funciona i amb què",
  s9Browser: "Immaginia funciona en un navegador actualitzat (Chrome, Edge, Firefox o Safari), a l'ordinador, la tauleta i el telèfon: no hi ha res per instal·lar i no cal cap sistema operatiu concret.",
  s9Export: "Pots exportar els teus projectes en PNG, JPG, WebP, SVG i PDF, i desar-ne el fitxer de treball per tornar-lo a carregar. No posem filigranes a les exportacions del teu pla i no bloquegem la descàrrega.",
  s9Fine: "Si un dia et dones de baixa o passes al pla gratuït, els teus projectes continuen sent teus: sempre els pots obrir, modificar i descarregar. Tornen a valer els límits del pla gratuït, però no tanquem res amb clau.",
  s10Titolo: "Reclamacions i assistència",
  s10Reclami: "Per a qualsevol problema o reclamació escriu a {email}, o obre una sol·licitud des de {url}. Responem en un termini de dos dies feiners.",
  s10Indirizzo: "L'adreça per a les reclamacions escrites és la mateixa que la de la seu: {indirizzo}.",
  s11Titolo: "Qui t'ha venut el servei",
  s11Societa: "{riga}.",
  s11Contatti: "Correu electrònic: {email}. Codi de destinatari per a la factura electrònica: {sdi}.",
};
