import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// ISLANDESE — tradotto dall'italiano il 9 agosto 2026.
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
//  · ordine.pulsante: Ísland er ekki ESB-ríki en tilskipun 2011/83/ESB var tekin upp í EES-samninginn og innleidd með lögum nr. 16/2016 um neytendasamninga. Orðalagið á hnappinum er ekki fast bundið í einni opinberri þýðingu; ég valdi nafnorðsmyndina „Pöntun með greiðsluskyldu“ (sama bygging og þýska „Za
//  · s6*: þar sem íslenska er ekki opinbert ESB-tungumál þýddi ég úr ítölsku eins og beðið var um, en stillti orðalagið að fyrirmyndareyðublaðinu í fylgiskjali laga nr. 16/2016 (Ég/við (*) tilkynni/tilkynnum … fell/föllum frá samningi mínum/okkar (*)). Ef eyðublaðið á að vera stafrétt eftir lagatextanum 
//  · s8: „garanzia legale di conformità“ á sér engan fastan íslenskan samsvarandi frasa — íslensk neytendalöggjöf talar um „galla“ frekar en „samræmi við samning“. Ég notaði „lögbundin ábyrgð á samræmi við samning“ af því að hún er gagnsæ og fylgir orðalagi tilskipana 2019/770 og 2019/771; „lögbundin áby
//  · salutoCon/salutoSenza: hefðbundna íslenska kveðjan „Sæll/Sæl“ er kynbundin og hér er kyn viðtakandans óþekkt. Ég valdi „Hæ“, sem er hlutlaust og passar við „tu“-tóninn; formlegri lausn væri „Góðan dag“. Af sömu ástæðu umorðaði ég setningar þar sem ítalskan kallaði á lýsingarorð um viðtakandann (t.d.
//  · {periodo}: íslensk lýsingarorð beygjast eftir nafnorði, en segulorðið stendur eitt og sér í efnislínunni („{piano} {periodo}“). Ég þýddi því periodoMensile/periodoAnnuale sem samsettu nafnorðin „mánaðaráskrift“/„ársáskrift“ í stað lýsingarorða; þess vegna er orðið „áskrift“ ekki endurtekið í s1Cosa 
//  · „piano“ er þýtt sem „(áskriftar)leið“ og s1Descrizione notar „{livello}-leiðin“ með bandstriki, því Pro/Ultra beygjast ekki í íslensku og „Pro leiðin“ án bandstriks væri óíslenskt. Gjaldmiðilstáknið stendur eftir tölunni („{importo} €“) eins og í frumtextanum, sem er líka íslensk venja.
// ───────────────────────────────────────────────────────────────────────────
export const is: TestiConferma = {
  oggetto: "Pöntunarstaðfesting — {piano} {periodo}",
  periodoMensile: "mánaðaráskrift",
  periodoAnnuale: "ársáskrift",
  titolo: "Pöntunin þín er staðfest",
  salutoCon: "Hæ {nome},",
  salutoSenza: "Hæ,",
  intro: "{saluto} takk fyrir. Hér að neðan er staðfesting á samningnum sem þú varst að gera. Geymdu hana: í henni eru upplýsingarnar sem okkur ber samkvæmt lögum að gefa þér á formi sem þú getur lesið aftur hvenær sem er, og skilmálarnir sem þú samþykktir fylgja þessum tölvupósti.",
  pulsante: "Opna Immaginia",
  piede: "Þú færð þennan tölvupóst af því að þú keyptir áskrift hjá Immaginia: þetta er staðfesting á pöntuninni þinni, ekki auglýsing. Í viðhengi eru þjónustuskilmálarnir í þeirri útgáfu sem þú samþykktir.",
  s1Titolo: "Hvað þú keyptir",
  s1Cosa: "{piano}, {periodo}.",
  s1Descrizione: "Immaginia er grafískur ritill sem keyrir í vafranum. {livello}-leiðin inniheldur: {caratteristiche}.",
  carSpazio: "{valore} af plássi fyrir verkefnin þín",
  carAi: "{valore} gervigreindaraðgerðir á mánuði",
  carBrand: "{valore} vörumerkjasett",
  carMusica: "{valore} tónlistarlög á mánuði",
  s2Titolo: "Hvað það kostar",
  s2Prezzo: "{importo} € {perPeriodo}, virðisaukaskattur innifalinn. Enginn aukakostnaður bætist við.",
  perPeriodoMensile: "á mánuði",
  perPeriodoAnnuale: "á ári",
  s2OggiZero: "Við skuldfærðum ekkert í dag: þú ert að nota mánuðina sem þú vannst þér inn með verðlaunum. Verðið hér að ofan er það sem þú borgar þegar þeir klárast.",
  s2OggiMeno: "Við skuldfærðum {importo} € í dag, því þú notaðir afslátt. Verðið hér að ofan er samningsverðið.",
  s2Rincaro: "Eftir tólf mánuði verður endurnýjunarverðið {importo} € {perPeriodo}. Við segjum þér það núna af því að það er hluti af samningnum: þetta er ekki hækkun sem er ákveðin seinna.",
  s2Primi500: "Þú ert í hópi fyrstu 500 viðskiptavinanna: þetta verð helst þitt líka við endurnýjun, þangað til þú hættir í áskrift.",
  s3Titolo: "Hvenær þetta byrjar og hvernig þú borgaðir",
  s3Data: "Pöntun dagsett {data}.",
  s3Pagamento: "Þú borgaðir með korti eða PayPal í gegnum Stripe, sem sér um greiðsluna fyrir okkur: kortaupplýsingarnar þínar fara aldrei í gegnum okkar netþjóna.",
  s3Attivo: "Þjónustan er virk strax: þú getur skráð þig inn og notað allt sem fylgir leiðinni þinni um leið og þú færð þennan tölvupóst.",
  s3Rinnovo: "Næsta endurnýjun er áætluð {data}.",
  s4Titolo: "Lengd, endurnýjun og uppsögn",
  s4DurataMensile: "Samningurinn gildir í einn mánuð og endurnýjast sjálfkrafa í hverjum mánuði, þangað til þú segir honum upp.",
  s4DurataAnnuale: "Samningurinn gildir í eitt ár og endurnýjast sjálfkrafa á hverju ári, þangað til þú segir honum upp.",
  s4NessunVincolo: "Það er enginn lágmarkstími: þú skuldbindur þig ekki til neins tímabils.",
  s4Disdetta: "Þú getur sagt upp hvenær sem er í stillingum reikningsins þíns ({url}), með einum smelli og án þess að þurfa að útskýra neitt. Uppsögnin tekur gildi í lok tímabilsins sem þú hefur þegar greitt fyrir: fram að þeim degi notarðu allt áfram.",
  s5Titolo: "Réttur þinn til að falla frá samningnum",
  s5Diritto: "Ef þú kaupir sem neytandi hefurðu 14 daga frá því að samningurinn var gerður til að skipta um skoðun, án þess að þurfa að gefa neina ástæðu.",
  s5Come: "Til að nýta réttinn nægir skýr yfirlýsing frá þér: sendu póst á {email} áður en 14 dagarnir eru liðnir. Það þarf ekkert sérstakt eyðublað — hvaða orðalag sem er dugar, svo lengi sem það kemur fram að þú viljir falla frá samningnum.",
  s5Rimborso: "Við endurgreiðum þér innan 14 daga frá því að þú lætur okkur vita, með sömu greiðsluleið og þú notaðir, án nokkurs kostnaðar fyrir þig.",
  s5ConSpunta: "Þú baðst um að þjónustan yrði virkjuð strax, áður en 14 dagarnir væru liðnir. Ef þú fellur frá samningnum á þeim dögum rukkum við þig aðeins um hlutfallslega greiðslu fyrir þá daga sem þú hafðir þjónustuna, reiknaða út frá heildarverðinu sem samið var um: afganginn færðu endurgreiddan.",
  s5SenzaSpunta: "Þú baðst okkur ekki um að virkja þjónustuna áður en 14 dagarnir væru liðnir. Við virkjuðum hana samt, því okkur finnst rangt að láta þig bíða í tvær vikur eftir að þú hefur greitt — en afleiðingin er þér í hag: ef þú fellur frá samningnum innan 14 daga færðu alla upphæðina endurgreidda, án þess að við höldum eftir neinu fyrir dagana sem þú notaðir.",
  s5Continuativo: "Okkar þjónusta er samfelld stafræn þjónusta, ekki skrá sem er sótt í eitt skipti: rétturinn til að falla frá samningnum fellur ekki niður þótt þjónustan sé þegar virk.",
  s6Titolo: "Fyrirmynd að eyðublaði til að falla frá samningi",
  s6Avvertenza: "(fylltu það út og sendu okkur það aðeins ef þú vilt falla frá samningnum)",
  s6Destinatario: "Viðtakandi: {venditore}",
  s6Dichiarazione: "Ég/við (*) tilkynni/tilkynnum hér með að ég/við (*) fell/föllum frá samningi mínum/okkar (*) um eftirfarandi þjónustu:",
  s6Ordinato: "Pantað þann (*) / móttekið þann (*):",
  s6Nome: "Nafn neytanda/neytenda:",
  s6Indirizzo: "Heimilisfang neytanda/neytenda:",
  s6Firma: "Undirskrift neytanda/neytenda (aðeins ef eyðublaðið er sent á pappírsformi):",
  s6Data: "Dagsetning:",
  s6Nota: "(*) Strikið yfir það sem ekki á við.",
  s7Titolo: "Hvað þú hakaðir við, og hvenær",
  s7Spunta1: "Þann {data} hakaðirðu við: „{spunta}“",
  s7Spunta2Si: "Og þú hakaðir líka við: „{spunta}“",
  s7Spunta2No: "Þú hakaðir ekki við beiðnina um tafarlausa virkjun: reiturinn var auður og þú skildir hann eftir auðan.",
  s7Termini: "Þú samþykktir þjónustuskilmálana, útgáfu {versione}. Þeir fylgja þessum tölvupósti sem textaskrá: geymdu þá með honum, því þetta er sú útgáfa sem gildir um samninginn þinn.",
  s7TerminiAltraLingua: "Þú samþykktir þjónustuskilmálana, útgáfu {versione}. Þeir fylgja þessum tölvupósti sem textaskrá, á {lingua}: samningurinn er aðeins til á ítölsku og ensku, og ítalska útgáfan er sú sem gildir. Ef þú þarft skýringu á þínu tungumáli, skrifaðu okkur og við gefum hana.",
  s8Titolo: "Lögbundin ábyrgð á samræmi við samning",
  s8Garanzia: "Eins og með alla stafræna þjónustu sem seld er neytanda áttu rétt á lögbundinni ábyrgð á því að þjónustan sé í samræmi við samninginn, samkvæmt greinum 135-octies og áfram í ítölsku neytendalögunum (Codice del Consumo): ef þjónustan virkar ekki eins og lofað var geturðu krafist þess að við lögum hana og, ef okkur tekst það ekki, fengið verðlækkun eða slitið samningnum og fengið endurgreitt fyrir þann hluta sem þú naust ekki.",
  s8Aggiornamenti: "Uppfærslur sem þarf til að halda þjónustunni í samræmi við samninginn eru innifaldar í verðinu, allan áskriftartímann.",
  s9Titolo: "Hvernig þetta virkar og með hverju",
  s9Browser: "Immaginia virkar í uppfærðum vafra (Chrome, Edge, Firefox eða Safari), í tölvu, spjaldtölvu og síma: það er ekkert að setja upp og ekkert sérstakt stýrikerfi sem þarf.",
  s9Export: "Þú getur flutt verkefnin þín út í PNG, JPG, WebP, SVG og PDF, og vistað vinnuskrána til að hlaða henni inn aftur. Við setjum ekki vatnsmerki á útflutning í þinni leið og við lokum ekki á niðurhal.",
  s9Fine: "Ef þú segir einhvern tíma upp eða ferð yfir á ókeypis leiðina eru verkefnin þín áfram þín: þú getur alltaf opnað þau, breytt þeim og sótt þau. Takmörk ókeypis leiðarinnar taka aftur gildi, en við læsum engu.",
  s10Titolo: "Kvartanir og aðstoð",
  s10Reclami: "Ef eitthvað kemur upp á eða þú vilt kvarta, skrifaðu á {email} eða sendu inn beiðni á {url}. Við svörum innan tveggja virkra daga.",
  s10Indirizzo: "Heimilisfangið fyrir skriflegar kvartanir er það sama og starfsstöðin: {indirizzo}.",
  s11Titolo: "Hver seldi þér þjónustuna",
  s11Societa: "{riga}.",
  s11Contatti: "Tölvupóstur: {email}. Viðtakandakóði fyrir rafræna reikninga: {sdi}.",
};
