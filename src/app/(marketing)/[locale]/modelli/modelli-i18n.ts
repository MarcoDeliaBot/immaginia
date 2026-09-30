// ─────────────────────────────────────────────────────────────────────────────
// LE SCHELETTE DELL'INTERFACCIA DEI MODELLI IN CINQUE LINGUE (voce 73,
// lettera 426 — decisione di Marco del 18/9).
//
// ⚠️ Il CATALOGO resta UNO: nomi dei modelli, categorie, FAQ e testi di
// catalogo NON si traducono (i nomi piani non si traducevano nemmeno prima) —
// qui dentro vivono solo le SCHELETTE dell'interfaccia (titoli di sezione,
// etichette, CTA, contatori, stati vuoti) per le cinque superfici. Le altre
// lingue del sito non si toccano (il resto del dizionario è un altro cantiere,
// voce 183).
//
// La lingua arriva dal segmento [locale] (generateStaticParams quaggiù):
// niente cookie, niente negoziazione a runtime — a build esistono solo le
// cinque forme canoniche.
// ─────────────────────────────────────────────────────────────────────────────

export const LINGUE_MODELLI = ["it", "en", "es", "fr", "de"] as const;
export type LinguaModelli = (typeof LINGUE_MODELLI)[number];

export interface TestiModelli {
  metaTitolo: string;
  metaDescrizione: string;
  eyebrow: string;
  hero: string;
  heroLead: string;
  tutti: string;
  modelloUno: string;
  modelloMolti: string;
  vuoto: string;
  vuotoLink: string;
  faq: string;
  altre: string;
  correlati: string;
  modifica: string;
  h1Suffisso: string;
  leadTemplate: string;
  formato: string;
  gratis: string;
  pro: string;
  why1: string;
  why2: string;
  why3: string;
  why4: string;
  metaTemplateSuffix: string;
  metaTemplateDescrizione: string;
}

const it: TestiModelli = {
  metaTitolo: "Modelli gratis da personalizzare · Immaginia",
  metaDescrizione:
    "Modelli grafici gratis da modificare online: post Instagram, storie, volantini, poster e presentazioni. Senza filigrana e senza abbonamento.",
  eyebrow: "Modelli gratis",
  hero: "Modelli gratis da personalizzare",
  heroLead:
    "Parti da un modello già pronto e rendilo tuo in pochi minuti: post, storie, volantini, poster e presentazioni. Tutto gratis, senza filigrana e senza abbonamento — modifichi online e scarichi in alta risoluzione con Immaginia.",
  tutti: "Tutti i modelli",
  modelloUno: "modello",
  modelloMolti: "modelli",
  vuoto: "Presto nuovi modelli in questa categoria. Intanto ",
  vuotoLink: "esplora tutti i modelli",
  faq: "Domande frequenti",
  altre: "Altre categorie",
  correlati: "Modelli correlati",
  modifica: "Modifica gratis",
  h1Suffisso: "modello gratis da personalizzare",
  leadTemplate:
    "Rendi tuo il modello «{nome}» in pochi minuti: cambia testi, colori e immagini nell’editor gratuito di Immaginia e scarica in alta risoluzione. Senza filigrana e senza abbonamento.",
  formato: "Formato",
  gratis: "Gratis, senza filigrana",
  pro: "Contiene elementi PRO",
  why1: "Gratis da modificare e scaricare, senza abbonamento.",
  why2: "Nessuna filigrana sul risultato finale.",
  why3: "Funziona nel browser: niente da installare.",
  why4: "Esporti in alta risoluzione (PNG, JPG, PDF).",
  metaTemplateSuffix: "modello gratis · Immaginia",
  metaTemplateDescrizione:
    "Personalizza «{nome}» ({dim}): cambia testi, colori e immagini e scarica in alta risoluzione. Senza filigrana.",
};

const en: TestiModelli = {
  metaTitolo: "Free templates to customize · Immaginia",
  metaDescrizione:
    "Free design templates to edit online: Instagram posts, stories, flyers, posters and presentations. No watermark, no subscription.",
  eyebrow: "Free templates",
  hero: "Free templates to make yours",
  heroLead:
    "Start from a ready-made template and make it yours in minutes: social posts, stories, flyers, posters and presentations. All free, no watermark and no subscription — edit online and download in high resolution with Immaginia.",
  tutti: "All templates",
  modelloUno: "template",
  modelloMolti: "templates",
  vuoto: "New templates are coming to this category. In the meantime, ",
  vuotoLink: "browse all templates",
  faq: "Frequently asked questions",
  altre: "Other categories",
  correlati: "Related templates",
  modifica: "Edit for free",
  h1Suffisso: "free template to customize",
  leadTemplate:
    "Make the «{nome}» template yours in minutes: change texts, colors and images in Immaginia’s free editor and download in high resolution. No watermark and no subscription.",
  formato: "Format",
  gratis: "Free, no watermark",
  pro: "Contains PRO elements",
  why1: "Free to edit and download, no subscription.",
  why2: "No watermark on the final result.",
  why3: "Works in your browser: nothing to install.",
  why4: "Export in high resolution (PNG, JPG, PDF).",
  metaTemplateSuffix: "free template · Immaginia",
  metaTemplateDescrizione:
    "Customize «{nome}» ({dim}): change texts, colors and images and download in high resolution. No watermark.",
};

const es: TestiModelli = {
  metaTitolo: "Plantillas gratis para personalizar · Immaginia",
  metaDescrizione:
    "Plantillas de diseño gratis para editar online: posts de Instagram, historias, flyers, pósters y presentaciones. Sin marca de agua y sin suscripción.",
  eyebrow: "Plantillas gratis",
  hero: "Plantillas gratis para hacer tuyas",
  heroLead:
    "Parte de una plantilla ya lista y hazla tuya en minutos: posts, historias, flyers, pósters y presentaciones. Todo gratis, sin marca de agua y sin suscripción — edita online y descarga en alta resolución con Immaginia.",
  tutti: "Todas las plantillas",
  modelloUno: "plantilla",
  modelloMolti: "plantillas",
  vuoto: "Pronto habrá nuevas plantillas en esta categoría. Mientras tanto, ",
  vuotoLink: "explora todas las plantillas",
  faq: "Preguntas frecuentes",
  altre: "Otras categorías",
  correlati: "Plantillas relacionadas",
  modifica: "Editar gratis",
  h1Suffisso: "plantilla gratis para personalizar",
  leadTemplate:
    "Haz tuya la plantilla «{nombre}» en minutos: cambia textos, colores e imágenes en el editor gratuito de Immaginia y descarga en alta resolución. Sin marca de agua y sin suscripción.",
  formato: "Formato",
  gratis: "Gratis, sin marca de agua",
  pro: "Contiene elementos PRO",
  why1: "Gratis para editar y descargar, sin suscripción.",
  why2: "Sin marca de agua en el resultado final.",
  why3: "Funciona en el navegador: nada que instalar.",
  why4: "Exporta en alta resolución (PNG, JPG, PDF).",
  metaTemplateSuffix: "plantilla gratis · Immaginia",
  metaTemplateDescrizione:
    "Personaliza «{nombre}» ({dim}): cambia textos, colores e imágenes y descarga en alta resolución. Sin marca de agua.",
};

const fr: TestiModelli = {
  metaTitolo: "Modèles gratuits à personnaliser · Immaginia",
  metaDescrizione:
    "Modèles de design gratuits à modifier en ligne : posts Instagram, stories, flyers, affiches et présentations. Sans filigrane et sans abonnement.",
  eyebrow: "Modèles gratuits",
  hero: "Des modèles gratuits à faire vôtres",
  heroLead:
    "Partez d’un modèle déjà prêt et appropriez-vous le en quelques minutes : posts, stories, flyers, affiches et présentations. Tout gratuit, sans filigrane et sans abonnement — modifiez en ligne et téléchargez en haute résolution avec Immaginia.",
  tutti: "Tous les modèles",
  modelloUno: "modèle",
  modelloMolti: "modèles",
  vuoto: "De nouveaux modèles arrivent bientôt dans cette catégorie. En attendant, ",
  vuotoLink: "explorez tous les modèles",
  faq: "Questions fréquentes",
  altre: "Autres catégories",
  correlati: "Modèles similaires",
  modifica: "Modifier gratuitement",
  h1Suffisso: "modèle gratuit à personnaliser",
  leadTemplate:
    "Appropriez-vous le modèle «{nome}» en quelques minutes : changez textes, couleurs et images dans l’éditeur gratuit d’Immaginia et téléchargez en haute résolution. Sans filigrane et sans abonnement.",
  formato: "Format",
  gratis: "Gratuit, sans filigrane",
  pro: "Contient des éléments PRO",
  why1: "Gratuit à modifier et télécharger, sans abonnement.",
  why2: "Aucun filigrane sur le résultat final.",
  why3: "Fonctionne dans le navigateur : rien à installer.",
  why4: "Exportez en haute résolution (PNG, JPG, PDF).",
  metaTemplateSuffix: "modèle gratuit · Immaginia",
  metaTemplateDescrizione:
    "Personnalisez «{nome}» ({dim}) : changez textes, couleurs et images et téléchargez en haute résolution. Sans filigrane.",
};

const de: TestiModelli = {
  metaTitolo: "Kostenlose Vorlagen zum Anpassen · Immaginia",
  metaDescrizione:
    "Kostenlose Designvorlagen zum Online-Bearbeiten: Instagram-Posts, Stories, Flyer, Poster und Präsentationen. Ohne Wasserzeichen und ohne Abo.",
  eyebrow: "Kostenlose Vorlagen",
  hero: "Kostenlose Vorlagen, die dir gehören",
  heroLead:
    "Starte mit einer fertigen Vorlage und mach sie in wenigen Minuten zu deiner: Posts, Stories, Flyer, Poster und Präsentationen. Alles kostenlos, ohne Wasserzeichen und ohne Abo — online bearbeiten und in hoher Auflösung mit Immaginia herunterladen.",
  tutti: "Alle Vorlagen",
  modelloUno: "Vorlage",
  modelloMolti: "Vorlagen",
  vuoto: "Bald gibt es neue Vorlagen in dieser Kategorie. In der Zwischenzeit ",
  vuotoLink: "alle Vorlagen ansehen",
  faq: "Häufige Fragen",
  altre: "Andere Kategorien",
  correlati: "Ähnliche Vorlagen",
  modifica: "Kostenlos bearbeiten",
  h1Suffisso: "kostenlose Vorlage zum Anpassen",
  leadTemplate:
    "Mach die Vorlage «{nome}» in wenigen Minuten zu deiner: Ändere Texte, Farben und Bilder im kostenlosen Immaginia-Editor und lade in hoher Auflösung herunter. Ohne Wasserzeichen und ohne Abo.",
  formato: "Format",
  gratis: "Kostenlos, ohne Wasserzeichen",
  pro: "Enthält PRO-Elemente",
  why1: "Kostenlos zu bearbeiten und herunterladen, ohne Abo.",
  why2: "Kein Wasserzeichen auf dem Endergebnis.",
  why3: "Läuft im Browser: nichts zu installieren.",
  why4: "Export in hoher Auflösung (PNG, JPG, PDF).",
  metaTemplateSuffix: "kostenlose Vorlage · Immaginia",
  metaTemplateDescrizione:
    "Personalisiere «{nome}» ({dim}): Ändere Texte, Farben und Bilder und lade in hoher Auflösung herunter. Ohne Wasserzeichen.",
};

export const TESTI_MODELLI: Record<LinguaModelli, TestiModelli> = {
  it,
  en,
  es,
  fr,
  de,
};

/** La lingua della superficie, con ripiego su «it» per qualunque cosa estranea
 *  (dynamicParams=false già blocca le strane all'ingresso). */
export const linguaModelli = (valore: string): LinguaModelli =>
  (LINGUE_MODELLI as readonly string[]).includes(valore)
    ? (valore as LinguaModelli)
    : "it";
