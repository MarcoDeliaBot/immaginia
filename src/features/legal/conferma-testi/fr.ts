import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// FRANCESE — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · s6* : j'ai repris la formulation officielle française du modèle de l'annexe I partie B de la directive 2011/83/UE (version FR du JO), qui vouvoie et emploie un registre administratif. Elle jure avec le tutoiement du reste de l'e-mail, mais c'est un texte réglementaire : je ne l'ai pas retutoyé. Un r
//  · s6Destinatario : le modèle officiel dit « À l'attention de : [insérer ici le nom, l'adresse géographique et, lorsqu'ils sont disponibles, le numéro de télécopieur et l'adresse électronique du professionnel] ». Comme l'italien réduit à « Destinatario: {venditore} », j'ai gardé « À l'attention de : » 
//  · s8Garanzia : « Codice del Consumo » est resté en italien (c'est la norme applicable) avec une glose française entre parenthèses. Alternative défendable : ne pas gloser du tout. J'ai gloséparce que « Codice del Consumo » seul ne dit rien à un consommateur français, et que le lecteur français pourrait
//  · s5ConSpunta : j'ai écrit « nous ne te facturons qu'un montant proportionnel » plutôt que la formule légale « un montant proportionnel à ce qui lui a été fourni jusqu'au moment où il a informé le professionnel de sa rétractation ». Le sens juridique (art. L221-25 c. conso. FR / art. 14 §3 de la direc
//  · « Formule » a été préféré à « plan » pour {piano}/{livello}, sauf dans les noms de produit « Immaginia Pro » / « Immaginia Ultra » qui restent intacts. « Plan » est un calque courant en SaaS mais reste un anglicisme ; si la marque l'utilise déjà ailleurs en français, il faut uniformiser.
//  · s4Disdetta / s4Durata* : « résilier » plutôt que « annuler ». Pour un abonnement à durée indéterminée reconduit tacitement, « résiliation » est le terme exact ; « annulation » désignerait l'anéantissement rétroactif du contrat.
// ───────────────────────────────────────────────────────────────────────────
export const fr: TestiConferma = {
  oggetto: "Confirmation de commande — {piano} {periodo}",
  periodoMensile: "mensuel",
  periodoAnnuale: "annuel",
  titolo: "Ta commande est confirmée",
  salutoCon: "Salut {nome},",
  salutoSenza: "Salut,",
  intro: "{saluto} merci. Tu trouveras ci-dessous la confirmation du contrat que tu viens de conclure. Conserve-la : elle contient les informations que la loi nous oblige à te donner sous une forme que tu peux relire quand tu veux, et les Conditions que tu as acceptées sont jointes à cet e-mail.",
  pulsante: "Ouvrir Immaginia",
  piede: "Tu reçois cet e-mail parce que tu as acheté un abonnement sur Immaginia : c'est la confirmation de ta commande, pas un message publicitaire. Les Conditions de Service, dans la version que tu as acceptée, sont jointes à cet e-mail.",
  s1Titolo: "Ce que tu as acheté",
  s1Cosa: "{piano}, abonnement {periodo}.",
  s1Descrizione: "Immaginia est un éditeur graphique qui fonctionne dans le navigateur. La formule {livello} comprend : {caratteristiche}.",
  carSpazio: "{valore} d'espace pour tes projets",
  carAi: "{valore} opérations d'intelligence artificielle par mois",
  carBrand: "{valore} kits de marque",
  carMusica: "{valore} morceaux de musique par mois",
  s2Titolo: "Combien ça coûte",
  s2Prezzo: "{importo} € {perPeriodo}, TVA comprise. Il n'y a pas de frais supplémentaires.",
  perPeriodoMensile: "par mois",
  perPeriodoAnnuale: "par an",
  s2OggiZero: "Aujourd'hui nous ne t'avons rien débité : tu utilises les mois que tu as gagnés avec les récompenses. Le prix ci-dessus est celui que tu paieras quand ils seront épuisés.",
  s2OggiMeno: "Aujourd'hui nous t'avons débité {importo} €, parce que tu as utilisé une réduction. Le prix ci-dessus est celui du contrat.",
  s2Rincaro: "Après douze mois, le prix de renouvellement passe à {importo} € {perPeriodo}. Nous te le disons dès maintenant parce que cela fait partie du contrat : ce n'est pas une augmentation décidée après coup.",
  s2Primi500: "Tu fais partie des 500 premiers clients : ce prix reste le tien aussi aux renouvellements, tant que tu n'interromps pas l'abonnement.",
  s3Titolo: "Quand ça commence et comment tu as payé",
  s3Data: "Commande du {data}.",
  s3Pagamento: "Tu as payé par carte ou avec PayPal via Stripe, qui gère le paiement pour nous : les données de ta carte ne passent pas par nos serveurs.",
  s3Attivo: "Le service est actif immédiatement : tu peux te connecter et utiliser toutes les fonctions de ta formule dès que tu reçois cet e-mail.",
  s3Rinnovo: "Le prochain renouvellement est prévu pour le {data}.",
  s4Titolo: "Durée, renouvellement et résiliation",
  s4DurataMensile: "Le contrat dure un mois et se renouvelle automatiquement chaque mois, tant que tu ne le résilies pas.",
  s4DurataAnnuale: "Le contrat dure un an et se renouvelle automatiquement chaque année, tant que tu ne le résilies pas.",
  s4NessunVincolo: "Il n'y a aucune durée minimale : tu n'es engagé pour aucune période.",
  s4Disdetta: "Tu peux résilier quand tu veux depuis les réglages de ton compte ({url}), en un clic et sans avoir à te justifier. La résiliation prend effet à la fin de la période que tu as déjà payée : jusqu'à ce jour-là, tu continues à tout utiliser.",
  s5Titolo: "Ton droit de rétractation",
  s5Diritto: "Si tu achètes en tant que consommateur, tu disposes de 14 jours à compter de la conclusion du contrat pour changer d'avis, sans avoir à donner de motif.",
  s5Come: "Pour l'exercer, il suffit d'une déclaration explicite de ta part : écris à {email} avant la fin des 14 jours. Aucun formulaire particulier n'est nécessaire — n'importe quelle phrase dont il ressort que tu veux te rétracter convient.",
  s5Rimborso: "Nous te remboursons dans les 14 jours suivant ta communication, avec le même moyen de paiement que celui que tu as utilisé, sans aucun frais pour toi.",
  s5ConSpunta: "Tu as demandé que le service soit activé immédiatement, avant la fin des 14 jours. Si tu te rétractes pendant ce délai, nous ne te facturons qu'un montant proportionnel aux jours pendant lesquels tu as eu le service, calculé sur la base du prix total convenu : le reste, nous te le rendons.",
  s5SenzaSpunta: "Tu ne nous as pas demandé d'activer le service avant la fin des 14 jours. Nous l'avons activé quand même, parce qu'il nous semble injuste de te faire attendre deux semaines après que tu as payé — mais la conséquence est en ta faveur : si tu te rétractes dans les 14 jours, nous te rendons la totalité du montant, sans rien retenir pour les jours que tu as utilisés.",
  s5Continuativo: "Notre service est un service numérique continu, et non un fichier qui se télécharge une seule fois : le droit de rétractation ne se perd pas du fait que le service est déjà actif.",
  s6Titolo: "Formulaire de rétractation type",
  s6Avvertenza: "(veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat)",
  s6Destinatario: "À l'attention de : {venditore}",
  s6Dichiarazione: "Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la prestation du service ci-dessous :",
  s6Ordinato: "Commandé le (*) / reçu le (*) :",
  s6Nome: "Nom du (des) consommateur(s) :",
  s6Indirizzo: "Adresse du (des) consommateur(s) :",
  s6Firma: "Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :",
  s6Data: "Date :",
  s6Nota: "(*) Rayez la mention inutile.",
  s7Titolo: "Ce que tu as coché, et quand",
  s7Spunta1: "Le {data} tu as coché : « {spunta} »",
  s7Spunta2Si: "Et tu as coché aussi : « {spunta} »",
  s7Spunta2No: "Tu n'as pas coché la demande d'activation immédiate : la case était vide et tu l'as laissée vide.",
  s7Termini: "Tu as accepté les Conditions de Service, version {versione}. Tu les trouves jointes à cet e-mail sous forme de fichier texte : conserve-les avec cet e-mail, car c'est la version applicable à ton contrat.",
  s7TerminiAltraLingua: "Tu as accepté les Conditions de Service, version {versione}. Tu les trouves jointes à cet e-mail sous forme de fichier texte, en {lingua} : le contrat n'existe qu'en italien et en anglais, et c'est la version italienne qui fait foi. Si tu as besoin d'une explication dans ta langue, écris-nous et nous te la donnons.",
  s8Titolo: "La garantie légale de conformité",
  s8Garanzia: "Comme pour tout service numérique vendu à un consommateur, tu as droit à la garantie légale de conformité prévue par les articoli 135-octies e seguenti del Codice del Consumo (articles 135-octies et suivants du Code de la consommation italien) : si le service ne fonctionne pas comme promis, tu peux nous demander de le rétablir et, si nous n'y arrivons pas, obtenir une réduction du prix ou la fin du contrat avec le remboursement de la partie dont tu n'as pas profité.",
  s8Aggiornamenti: "Les mises à jour nécessaires pour maintenir le service conforme sont comprises dans le prix, pendant toute la durée de l'abonnement.",
  s9Titolo: "Comment ça marche et avec quoi",
  s9Browser: "Immaginia fonctionne dans un navigateur à jour (Chrome, Edge, Firefox ou Safari), sur ordinateur, tablette et téléphone : il n'y a rien à installer et aucun système d'exploitation particulier n'est nécessaire.",
  s9Export: "Tu peux exporter tes projets en PNG, JPG, WebP, SVG et PDF, et enregistrer le fichier de travail pour le recharger. Nous ne mettons pas de filigrane sur les exports de ta formule et nous ne bloquons pas le téléchargement.",
  s9Fine: "Si un jour tu résilies ou tu passes à la formule gratuite, tes projets restent les tiens : tu peux toujours les ouvrir, les modifier et les télécharger. Les limites de la formule gratuite s'appliquent à nouveau, mais nous ne mettons rien sous clé.",
  s10Titolo: "Réclamations et assistance",
  s10Reclami: "Pour tout problème ou toute réclamation, écris à {email}, ou ouvre une demande depuis {url}. Nous répondons sous deux jours ouvrables.",
  s10Indirizzo: "L'adresse pour les réclamations écrites est la même que celle du siège : {indirizzo}.",
  s11Titolo: "Qui t'a vendu le service",
  s11Societa: "{riga}.",
  s11Contatti: "Courrier électronique : {email}. Code destinataire pour la facturation électronique : {sdi}.",
};
