// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DELLA ROADMAP PUBBLICA, PER LINGUA (voce 186, 19/8).
//
// Ordine del 19/8: «la roadmap pubblica deve essere tradotta in tutte le
// lingue, parti dall'inglese». Quindi:
//
// · l'INGLESE e' la base, non un ripiego. `DEFAULT_HTML_LANG = "en"` in
//   `request-locale.ts` dice gia' che l'applicazione e' inglese nativa;
// · l'ITALIANO e' la seconda lingua scritta a mano, perche' era il testo
//   originale e buttarlo via per ritradurlo dall'inglese sarebbe una perdita;
// · le altre 35 locale APPOGGIANO L'INGLESE finche' non hanno un testo loro.
//   (i locale sono 37, misurati eseguendo `Object.keys(LANDING_LOCALES)`:
//   un grep ne contava 74 perche' il file dichiara le stesse chiavi due volte)
//
// ⚠️ Il ripiego e' su `en`, MAI su `it`: una pagina in italiano servita a chi
// ha chiesto il polacco e' peggio di una pagina in inglese, perche' l'inglese
// almeno lo dichiariamo come lingua del prodotto.
//
// ⚠️ Perche' un dizionario per lingua e non `src/lib/i18n/*.ts`: quei file
// traducono l'INTERFACCIA dell'applicazione (96.350 righe, 36 lingue). Questi
// sono CONTENUTI editoriali che cambiano a ogni consegna e che una persona
// deve poter riscrivere senza toccare il dizionario dell'app. Tenerli separati
// evita che una consegna faccia divergere 36 file.
//
// COME SI AGGIUNGE UNA LINGUA: si copia il blocco `en`, si traduce, si mette
// la chiave (`fr`, `de`, …) in CONTENUTI. Niente altro da toccare: il ripiego
// smette da solo di intervenire per quella lingua.
// ─────────────────────────────────────────────────────────────────────────────

export type VoceProssima = { title: string; text: string };

export type ContenutiRoadmap = {
  metaTitle: string;
  metaDescription: string;
  navNovita: string;
  navEsplora: string;
  navBeta: string;
  badgePubblicata: string;
  badgeAnteprima: string;
  badgeRoadmap: string;
  badgeAggiornata: string;
  dataAggiornamento: string;
  titolo: string;
  sottotitolo: string;
  revisioneServita: string;
  verificaProduzione: string;
  colonnaLiveEyebrow: string;
  colonnaLiveTitolo: string;
  colonnaCorsoEyebrow: string;
  colonnaCorsoTitolo: string;
  consegneEyebrow: string;
  consegneTitolo: string;
  consegneTesto: string;
  consegneSenzaData: string;
  direzioneEyebrow: string;
  direzioneTitolo: string;
  direzioneTesto: string;
  ticketEyebrow: string;
  ticketTitolo: string;
  ticketTesto: string;
  piede: string;
  disponibile: string[];
  inCorso: string[];
  prossimi: VoceProssima[];
  /** VOCE 186: avviso di bozza per le traduzioni non verificate (vuoto per en/it). */
  avvisoBozza?: string;
};

const en: ContenutiRoadmap = {
  metaTitle: "Public roadmap · Immaginia",
  metaDescription:
    "What Immaginia already does, what we are consolidating and what we are building next: status, priorities and upcoming features.",
  navNovita: "What's new",
  navEsplora: "Explore",
  navBeta: "Try the beta",
  badgePubblicata: "Published build",
  badgeAnteprima: "Local preview",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Updated",
  dataAggiornamento: "16 September 2026",
  titolo: "A creative product that is richer, simpler and more reliable.",
  sottotitolo:
    "This page shows results, priorities and product direction. It does not publish people, internal financial data, credentials, operational incidents or confidential infrastructure details.",
  revisioneServita: "Revision served:",
  verificaProduzione: "Check production",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Available now",
  colonnaCorsoEyebrow: "Priority",
  colonnaCorsoTitolo: "Being consolidated",
  consegneEyebrow: "Delivered",
  consegneTitolo: "Delivered, with dates",
  consegneTesto:
    "Every line below is generated from the same work log that runs the project — never written by hand, so this page cannot drift from the truth. Dates are delivery dates. Repairs are listed too: a register that admits and fixes builds more trust than one that only celebrates.",
  consegneSenzaData: "earlier",
  direzioneEyebrow: "Product direction",
  direzioneTitolo: "What comes next",
  direzioneTesto:
    "We tackle these blocks in verifiable stages, giving precedence to quality, security, accessibility and a consistent experience.",
  ticketEyebrow: "From your tickets",
  ticketTitolo: "Requested by the community",
  ticketTesto:
    "Published requests are rewritten and moderated before they appear here. We show the content of the proposal, never who sent it.",
  piede:
    "Immaginia is in open beta. Technical audits, personal data, internal financial information and security details stay out of the public roadmap.",
  disponibile: [
    "Multi-page visual editor with text, images, shapes, layers, alignment, history and copy across projects",
    "Formats for social, print, presentations, documents, web heroes and coordinated campaigns",
    "Export to PNG, JPG, WebP, PDF, SVG, PPTX and project JSON",
    "Assisted generation of images and projects, with retouching and quality-control tools",
    "Brand Kit, palettes, fonts, templates, folders, favourites and a personal library",
    "Charts, tables, QR and barcodes, diagrams and bulk creation from data",
    "Local Video Studio with timeline, text, music, filters, speed and transitions",
    "Boards, comments, reviews, versions and protected links for working together",
    "Gallery, portfolio, profiles, structured critique and discovery tools",
    "Installable PWA, mobile interface, dark theme and multilingual support",
    "Sharing a project on WhatsApp with a ready review link, straight from the Share menu",
    "A project QR code shown on screen from the Share menu, with optional PNG download",
    "Layer names visible in the Layers panel, with custom renaming",
    "Grouping and ungrouping straight from the Layers panel",
    "Save status at a glance: saved, saving or failed, with one-click retry",
  ],
  inCorso: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    "Video Studio: a multi-track timeline, audio import, automatic reels and direct publishing to social networks",
    "One clear entry point for AI in the editor, with explicit retouch brushes — add, remove, recolour",
    "Magic Start and an AI canvas: from a blank page to a first proposal made of real, editable layers — you always confirm",
    "Verifiable quality for 3D renders, measured on a fixed collection of scenes",
    "A unified creative library: mosaics, charts you can reopen and edit, animated icons with verified provenance",
    "Growing template catalogues: curated collections, a richer Planner catalogue, and community templates with named contributors",
    "Reusable styles with a chain of attribution, and memory collections that are private by default",
    "Smarter import and reflow: PSD text that stays text, slides that come back editable, layouts that adapt when the format changes",
    "Interface care across the board: a lighter dashboard, tidier panels",
    "Speaking every language the home page promises, with no English leaking through",
    "A community that gives back: rewards you can feel, protected contacts between creators and clients, a feed that values quality and variety",
    "Commercial AI models inside the Pro plan, with fair-use limits that keep it sustainable",
    "Real photos are landing in the built-in templates: the first one is in, the next ones arrive as the free generation window reopens — the hard cap stays at 50",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "Sharper upscaling and AI vectors",
      text: "Upscaling that reconstructs detail instead of stretching pixels, and a path from image to editable vector graphics.",
    },
    {
      title: "AI hero designs with separate layers",
      text: "Generated hero visuals where title, subtitle, button and logo stay editable — never baked into the image.",
    },
    {
      title: "Design and print 3D die-cuts",
      text: "Design a die-cut template and take it to print.",
    },
    {
      title: "Editorial and social calendar",
      text: "Planning content over time, next to the tools that create it.",
    },
    {
      title: "From project to template to community",
      text: "Share a project as a template with explicit consent, reviewed publication and a withdrawal that never touches other people's copies.",
    },
    {
      title: "Deeper audio editing",
      text: "Cutting a clip in the middle, precise dragging and multiple tracks.",
    },
    {
      title: "Music: you can see what is playing",
      text: "A rotating glow marks the track that is playing, and a draggable progress bar lets you move forward or back inside the song.",
    },
  ],
};

const it: ContenutiRoadmap = {
  metaTitle: "Roadmap pubblica · Immaginia",
  metaDescription:
    "Che cosa è già disponibile in Immaginia, che cosa stiamo consolidando e che cosa costruiremo: stato, priorità e prossime funzioni.",
  navNovita: "Novità",
  navEsplora: "Esplora",
  navBeta: "Prova la beta",
  badgePubblicata: "Versione pubblicata",
  badgeAnteprima: "Anteprima locale",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Aggiornata",
  dataAggiornamento: "1 settembre 2026",
  titolo: "Un prodotto creativo più ricco, semplice e affidabile.",
  sottotitolo:
    "Questa pagina mostra risultati, priorità e direzione del prodotto. Non pubblica persone, dati economici interni, credenziali, incidenti operativi o dettagli riservati dell’infrastruttura.",
  revisioneServita: "Revisione servita:",
  verificaProduzione: "Verifica produzione",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Disponibile adesso",
  colonnaCorsoEyebrow: "Priorità",
  colonnaCorsoTitolo: "Consolidamento in corso",
  consegneEyebrow: "Consegnato",
  consegneTitolo: "Consegnato, con la data",
  consegneTesto:
    "Ogni riga qui sotto è generata dallo stesso registro di lavoro che guida il progetto — mai scritta a mano, così questa pagina non può scollarsi dalla verità. Le date sono date di consegna. Ci sono anche le riparazioni: un registro che ammette e ripara costruisce più fiducia di uno che solo festeggia.",
  consegneSenzaData: "prima",
  direzioneEyebrow: "Direzione prodotto",
  direzioneTitolo: "Prossimi lavori",
  direzioneTesto:
    "Affrontiamo questi blocchi in tranche verificabili, dando precedenza a qualità, sicurezza, accessibilità e coerenza dell’esperienza.",
  ticketEyebrow: "Dai vostri ticket",
  ticketTitolo: "Richiesto dalla comunità",
  ticketTesto:
    "Le richieste pubblicate sono riscritte e moderate prima di comparire qui. Mostriamo il contenuto della proposta, mai chi l’ha inviata.",
  piede:
    "Immaginia è in beta aperta. Audit tecnici, dati personali, informazioni economiche interne e dettagli di sicurezza restano fuori dalla roadmap pubblica.",
  disponibile: [
    "Editor visuale multipagina con testi, immagini, forme, livelli, allineamento, cronologia e copia tra progetti",
    "Formati per social, stampa, presentazioni, documenti, hero web e campagne coordinate",
    "Esportazione in PNG, JPG, WebP, PDF, SVG, PPTX e JSON di progetto",
    "Generazione assistita di immagini e progetti, con strumenti di ritocco e controllo qualità",
    "Brand Kit, tavolozze, font, modelli, cartelle, preferiti e raccolta personale",
    "Grafici, tabelle, codici QR e a barre, diagrammi e creazione in serie da dati",
    "Studio Video locale con timeline, testi, musica, filtri, velocità e transizioni",
    "Bacheche, commenti, revisioni, versioni e collegamenti protetti per collaborare",
    "Galleria, portfolio, profili, critica strutturata e strumenti di scoperta",
    "PWA installabile, interfaccia mobile, tema scuro e supporto multilingue",
    "Condividere un progetto su WhatsApp col link di revisione pronto, dal menu Condividi",
    "Il QR del progetto mostrato a schermo dal menu Condividi, con download PNG facoltativo",
    "I nomi dei livelli visibili nel pannello Livelli, con rinomina personale",
    "Raggruppare e separare direttamente dal pannello Livelli",
    "Lo stato del salvataggio a colpo d'occhio: salvato, in corso o non riuscito, con riprova immediata",
  ],
  inCorso: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    "Studio Video: timeline a più tracce, importazione dell'audio, reel automatici e pubblicazione diretta sulle reti sociali",
    "Un ingresso solo per l'AI dentro l'editor, con pennelli di ritocco espliciti — aggiungi, togli, ricolora",
    "Magic Start e una tela AI: dal foglio bianco a una prima proposta fatta di livelli veri e modificabili — confermi sempre tu",
    "Qualità verificabile dei render 3D, misurata su una raccolta fissa di scene",
    "Una libreria creativa unificata: mosaici, grafici che si riaprono e si modificano, icone animate con provenienza verificata",
    "Cataloghi di modelli che crescono: collezioni curate, un catalogo Planner più ricco e template della community con i loro autori",
    "Stili riusabili con la catena di attribuzione, e raccolte di ricordi private per impostazione",
    "Import e riflusso più intelligenti: i testi dei PSD restano testo, le diapositive tornano modificabili, il layout si riadatta quando cambia il formato",
    "Cura dell'interfaccia dappertutto: una dashboard più leggera, schermate verificate da telefono, pannelli in ordine, gerarchia del testo più chiara e contrasti misurati",
    "Parlare davvero tutte le lingue che la home promette, senza inglese che sfugge",
    "Una community che restituisce: ricompense che si sentono, contatti protetti fra chi crea e chi cerca, un feed che premia qualità e varietà",
    "I modelli AI commerciali dentro il piano Pro, con limiti d'uso equi che lo rendono sostenibile",
    "Le fotografie vere entrano nei template pronti: la prima è dentro, le prossime arrivano appena la finestra gratuita di generazione si riapre — il tetto resta fermo a 50",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "Ingrandimento più nitido e vettoriale AI",
      text: "Un ingrandimento che ricostruisce il dettaglio invece di stirare i pixel, e la strada dall'immagine alla grafica vettoriale modificabile.",
    },
    {
      title: "Hero generati con i livelli separati",
      text: "Immagini di testata generate dove titolo, sottotitolo, pulsante e logo restano modificabili — mai cotti dentro l'immagine.",
    },
    {
      title: "La fustella 3D si progetta e si stampa",
      text: "Progettare una fustella e portarla in stampa.",
    },
    {
      title: "Calendario editoriale e social",
      text: "Programmare i contenuti nel tempo, accanto agli strumenti che li creano.",
    },
    {
      title: "Dal progetto al template, dal template alla comunità",
      text: "Trasformare un progetto in template con un consenso esplicito, una pubblicazione rivista e un ritiro che non tocca mai le copie degli altri.",
    },
    {
      title: "Montaggio audio più profondo",
      text: "Tagliare una clip nel mezzo, trascinare con precisione, più tracce.",
    },
    {
      title: "Musica: si vede cosa sta suonando",
      text: "Una luce rotante segna la traccia in riproduzione, e una barra trascinabile ti fa andare avanti e indietro nel brano.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "es" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica es
const es: ContenutiRoadmap = {
  metaTitle: "Hoja de ruta pública · Immaginia",
  metaDescription: "Lo que Immaginia ya hace, lo que estamos consolidando y lo que vendrá: estado, prioridades y próximas funciones.",
  navNovita: "Novedades",
  navEsplora: "Explorar",
  navBeta: "Prueba la beta",
  badgePubblicata: "Versión publicada",
  badgeAnteprima: "Vista previa local",
  badgeRoadmap: "Hoja de ruta",
  badgeAggiornata: "Actualizada",
  dataAggiornamento: "1 de septiembre de 2026",
  titolo: "Un producto creativo más rico, simple y fiable.",
  sottotitolo: "Esta página muestra resultados, prioridades y dirección del producto. No publica personas, datos financieros internos, credenciales, incidentes operativos ni detalles confidenciales de la infraestructura.",
  revisioneServita: "Revisión servida:",
  verificaProduzione: "Verificar en producción",
  colonnaLiveEyebrow: "En vivo",
  colonnaLiveTitolo: "Disponible ahora",
  colonnaCorsoEyebrow: "Prioridad",
  colonnaCorsoTitolo: "En consolidación",
  consegneEyebrow: "Entregado",
  consegneTitolo: "Entregado, con fecha",
  consegneTesto: "Cada línea de abajo se genera del mismo registro de trabajo que guía el proyecto — nunca escrita a mano, así esta página no puede alejarse de la verdad. Las fechas son fechas de entrega. También están las reparaciones: un registro que admite y corrige genera más confianza que uno que solo celebra.",
  consegneSenzaData: "antes",
  direzioneEyebrow: "Dirección del producto",
  direzioneTitolo: "Lo que viene",
  direzioneTesto: "Abordamos estos bloques en etapas verificables, dando prioridad a calidad, seguridad, accesibilidad y una experiencia coherente.",
  ticketEyebrow: "De sus tickets",
  ticketTitolo: "Solicitado por la comunidad",
  ticketTesto: "Las solicitudes publicadas se reescriben y moderan antes de aparecer aquí. Mostramos el contenido de la propuesta, nunca quién la envió.",
  piede: "Immaginia está en beta abierta. Las auditorías técnicas, los datos personales, la información financiera interna y los detalles de seguridad quedan fuera de la hoja de ruta pública.",
  disponibile: [
    "Editor visual multipágina con textos, imágenes, formas, capas, alineación, historial y copia entre proyectos",
    "Formatos para redes, impresión, presentaciones, documentos, portadas web y campañas coordinadas",
    "Exportación a PNG, JPG, WebP, PDF, SVG, PPTX y JSON del proyecto",
    "Generación asistida de imágenes y proyectos, con retoque y herramientas de control de calidad",
    "Kit de marca, paletas, tipografías, plantillas, carpetas, favoritos y una biblioteca personal",
    "Gráficos, tablas, códigos QR y de barras, diagramas y creación masiva desde datos",
    "Estudio de video local con línea de tiempo, texto, música, filtros, velocidad y transiciones",
    "Tableros, comentarios, revisiones, versiones y enlaces protegidos para trabajar en equipo",
    "Galería, portafolio, perfiles, crítica estructurada y herramientas de descubrimiento",
    "PWA instalable, interfaz móvil, tema oscuro y soporte multilingüe",
    "Compartir un proyecto por WhatsApp con enlace de revisión listo, desde el menú Compartir",
    "Código QR del proyecto a la vista desde el menú Compartir, con descarga PNG opcional",
    "Nombres de capas visibles en el panel de capas, con renombrado personalizado",
    "Agrupar y desagrupar directamente desde el panel de capas",
    "Estado del guardado de un vistazo: guardado, guardando o fallido, con reintento de un clic",
  ],
  inCorso: [
    "Video Studio: línea de tiempo multipista, importación de audio, reels automáticos y publicación directa en redes",
    "Un punto de entrada claro para la IA en el editor, con pinceles de retoque explícitos: añadir, quitar, recolorear",
    "Magic Start y un lienzo con IA: de una página en blanco a una primera propuesta de capas reales y editables — tú siempre confirmas",
    "Calidad verificable para renders 3D, medida en una colección fija de escenas",
    "Una biblioteca creativa unificada: mosaicos, gráficos que se reabren y editan, iconos animados con procedencia verificada",
    "Catálogos de plantillas en crecimiento: colecciones curadas, un catálogo de Planner más rico y plantillas de la comunidad con contribuyentes con nombre",
    "Estilos reutilizables con cadena de atribución y colecciones de memoria privadas por defecto",
    "Importación y reflujo más inteligentes: el texto del PSD sigue siendo texto, las diapositivas vuelven editables y los layouts se adaptan al cambio de formato",
    "Cuidado de la interfaz a todos los niveles: un panel más ligero, paneles más ordenados",
    "Hablar todos los idiomas que promete la página de inicio, sin filtraciones de inglés",
    "Una comunidad que devuelve: recompensas que se sienten, contactos protegidos entre creadores y clientes, un feed que valora calidad y variedad",
    "Modelos de IA comerciales dentro del plan Pro, con límites de uso razonable que lo mantienen sostenible",
    "Las fotos reales llegan a las plantillas incorporadas: la primera está lista, las siguientes llegan cuando se reabra la ventana de generación gratuita — el tope sigue siendo 50",
  ],
  prossimi: [
    {
      title: "Upscaling más nítido y vectores con IA",
      text: "Un reescalado que reconstruye el detalle en lugar de estirar píxeles, y un camino de imagen a gráficos vectoriales editables.",
    },
    {
      title: "Héroes con IA y capas separadas",
      text: "Visuales generados donde título, subtítulo, botón y logo siguen siendo editables — nunca cocidos en la imagen.",
    },
    {
      title: "Diseña e imprime troqueles 3D",
      text: "Diseña una plantilla de troquel y llévala a impresión.",
    },
    {
      title: "Calendario editorial y social",
      text: "Planificar contenidos en el tiempo, junto a las herramientas que los crean.",
    },
    {
      title: "Del proyecto a la plantilla a la comunidad",
      text: "Comparte un proyecto como plantilla con consentimiento explícito, publicación revisada y un retiro que no toca las copias de los demás.",
    },
    {
      title: "Edición de audio más profunda",
      text: "Cortar un clip por la mitad, arrastre preciso y varias pistas.",
    },
    {
      title: "Música: ves qué suena",
      text: "Un brillo giratorio marca la pista en reproducción, y una barra arrastrable te mueve dentro de la canción.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fr
const fr: ContenutiRoadmap = {
  metaTitle: "Feuille de route publique · Immaginia",
  metaDescription: "Ce qu'Immaginia fait déjà, ce que nous consolidons et ce que nous construisons ensuite : statut, priorités et prochaines fonctions.",
  navNovita: "Nouveautés",
  navEsplora: "Explorer",
  navBeta: "Essayer la bêta",
  badgePubblicata: "Version publiée",
  badgeAnteprima: "Aperçu local",
  badgeRoadmap: "Feuille de route",
  badgeAggiornata: "Mise à jour",
  dataAggiornamento: "1er septembre 2026",
  titolo: "Un produit créatif plus riche, plus simple et plus fiable.",
  sottotitolo: "Cette page montre les résultats, les priorités et la direction du produit. Elle ne publie ni personnes, ni données financières internes, ni identifiants, ni incidents opérationnels, ni détails confidentiels de l'infrastructure.",
  revisioneServita: "Révision servie :",
  verificaProduzione: "Vérifier en production",
  colonnaLiveEyebrow: "En direct",
  colonnaLiveTitolo: "Disponible maintenant",
  colonnaCorsoEyebrow: "Priorité",
  colonnaCorsoTitolo: "En consolidation",
  consegneEyebrow: "Livré",
  consegneTitolo: "Livré, avec la date",
  consegneTesto: "Chaque ligne ci-dessous est générée depuis le même registre de travail qui pilote le projet — jamais écrite à la main, donc cette page ne peut pas diverger de la vérité. Les dates sont des dates de livraison. Les réparations figurent aussi : un registre qui admet et corrige inspire plus de confiance qu'un registre qui ne fait que célébrer.",
  consegneSenzaData: "avant",
  direzioneEyebrow: "Direction du produit",
  direzioneTitolo: "Ce qui vient ensuite",
  direzioneTesto: "Nous traitons ces blocs par étapes vérifiables, en donnant la priorité à la qualité, à la sécurité, à l'accessibilité et à une expérience cohérente.",
  ticketEyebrow: "Depuis vos tickets",
  ticketTitolo: "Demandé par la communauté",
  ticketTesto: "Les demandes publiées sont réécrites et modérées avant d'apparaître ici. Nous montrons le contenu de la proposition, jamais qui l'a envoyée.",
  piede: "Immaginia est en bêta ouverte. Les audits techniques, les données personnelles, les informations financières internes et les détails de sécurité restent hors de la feuille de route publique.",
  disponibile: [
    "Éditeur visuel multipage avec textes, images, formes, calques, alignement, historique et copie entre projets",
    "Formats pour les réseaux, l'impression, les présentations, les documents, les bannières web et les campagnes coordonnées",
    "Export en PNG, JPG, WebP, PDF, SVG, PPTX et JSON du projet",
    "Génération assistée d'images et de projets, avec retouche et outils de contrôle qualité",
    "Kit de marque, palettes, polices, modèles, dossiers, favoris et une bibliothèque personnelle",
    "Graphiques, tableaux, QR et codes-barres, diagrammes et création en masse depuis des données",
    "Studio vidéo local avec timeline, texte, musique, filtres, vitesse et transitions",
    "Tableaux, commentaires, revues, versions et liens protégés pour travailler ensemble",
    "Galerie, portfolio, profils, critique structurée et outils de découverte",
    "PWA installable, interface mobile, thème sombre et support multilingue",
    "Partage d'un projet sur WhatsApp avec un lien de revue prêt, directement depuis le menu Partager",
    "Un QR code du projet affiché à l'écran depuis le menu Partager, avec téléchargement PNG optionnel",
    "Noms des calques visibles dans le panneau Calques, avec renommage personnalisé",
    "Regrouper et dissocier directement depuis le panneau Calques",
    "État de l'enregistrement d'un coup d'œil : enregistré, en cours ou échoué, avec nouvelle tentative en un clic",
  ],
  inCorso: [
    "Video Studio : timeline multipiste, import audio, reels automatiques et publication directe sur les réseaux",
    "Un point d'entrée clair pour l'IA dans l'éditeur, avec des pinceaux de retouche explicites — ajouter, supprimer, recolorer",
    "Magic Start et un canvas IA : d'une page blanche à une première proposition en calques réels et modifiables — vous confirmez toujours",
    "Qualité vérifiable pour les rendus 3D, mesurée sur une collection fixe de scènes",
    "Une bibliothèque créative unifiée : mosaïques, graphiques réouvrables et modifiables, icônes animées à provenance vérifiée",
    "Des catalogues de modèles qui grandissent : collections curées, un catalogue Planner plus riche et des modèles communautaires avec contributeurs nommés",
    "Styles réutilisables avec chaîne d'attribution, et collections de mémoire privées par défaut",
    "Import et reflux plus intelligents : le texte PSD reste du texte, les diapositives reviennent modifiables, les mises en page s'adaptent au changement de format",
    "Le soin de l'interface partout : un tableau de bord plus léger, des panneaux plus nets",
    "Parler toutes les langues promises par la page d'accueil, sans fuite d'anglais",
    "Une communauté qui rend : des récompenses qui se sentent, des contacts protégés entre créateurs et clients, un fil qui valorise qualité et variété",
    "Des modèles d'IA commerciaux dans le plan Pro, avec des limites d'usage loyal qui le rendent durable",
    "De vraies photos arrivent dans les modèles intégrés : la première est là, les suivantes arrivent quand la fenêtre de génération gratuite se rouvre — le plafond reste à 50",
  ],
  prossimi: [
    {
      title: "Upscaling plus net et vecteurs IA",
      text: "Un agrandissement qui reconstruit le détail au lieu d'étirer les pixels, et un chemin de l'image vers le vectoriel éditable.",
    },
    {
      title: "Héros IA en calques séparés",
      text: "Des visuels générés où titre, sous-titre, bouton et logo restent modifiables — jamais cuits dans l'image.",
    },
    {
      title: "Concevez et imprimez des découpes 3D",
      text: "Créez un gabarit de découpe et envoyez-le à l'impression.",
    },
    {
      title: "Calendrier éditorial et social",
      text: "Planifier les contenus dans le temps, à côté des outils qui les créent.",
    },
    {
      title: "Du projet au modèle vers la communauté",
      text: "Partager un projet comme modèle avec consentement explicite, publication revue et un retrait qui ne touche jamais les copies des autres.",
    },
    {
      title: "Montage audio plus profond",
      text: "Couper un clip au milieu, glisser précisément et gérer plusieurs pistes.",
    },
    {
      title: "Musique : vous voyez ce qui joue",
      text: "Une lueur tournante marque la piste en lecture, et une barre glissante avance ou recule dans la chanson.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "de" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica de
const de: ContenutiRoadmap = {
  metaTitle: "Öffentliche Roadmap · Immaginia",
  metaDescription: "Was Immaginia schon kann, was wir konsolidieren und was als Nächstes kommt: Status, Prioritäten und kommende Funktionen.",
  navNovita: "Neuigkeiten",
  navEsplora: "Entdecken",
  navBeta: "Beta testen",
  badgePubblicata: "Veröffentlichte Version",
  badgeAnteprima: "Lokale Vorschau",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Aktualisiert",
  dataAggiornamento: "1. September 2026",
  titolo: "Ein kreatives Produkt, das reicher, einfacher und verlässlicher wird.",
  sottotitolo: "Diese Seite zeigt Ergebnisse, Prioritäten und die Produktrichtung. Sie veröffentlicht keine Personen, internen Finanzdaten, Zugangsdaten, Betriebsvorfälle oder vertrauliche Infrastrukturdetails.",
  revisioneServita: "Revision serviert:",
  verificaProduzione: "Produktion prüfen",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Jetzt verfügbar",
  colonnaCorsoEyebrow: "Priorität",
  colonnaCorsoTitolo: "In Konsolidierung",
  consegneEyebrow: "Geliefert",
  consegneTitolo: "Geliefert, mit Datum",
  consegneTesto: "Jede Zeile unten wird aus demselben Arbeitsregister erzeugt, das das Projekt steuert — nie von Hand geschrieben, daher kann diese Seite nicht von der Wahrheit abweichen. Daten sind Lieferdaten. Reparaturen stehen auch drin: ein Register, das zugibt und nachbessert, schafft mehr Vertrauen als eines, das nur feiert.",
  consegneSenzaData: "früher",
  direzioneEyebrow: "Produktrichtung",
  direzioneTitolo: "Was als Nächstes kommt",
  direzioneTesto: "Wir angehen diese Blöcke in überprüfbaren Schritten, mit Vorrang für Qualität, Sicherheit, Barrierefreiheit und ein stimmiges Erlebnis.",
  ticketEyebrow: "Aus euren Tickets",
  ticketTitolo: "Von der Community gewünscht",
  ticketTesto: "Veröffentlichte Anfragen werden vor dem Erscheinen hier umgeschrieben und moderiert. Wir zeigen den Inhalt des Vorschlags, nie die Person dahinter.",
  piede: "Immaginia ist in offener Beta. Technische Audits, personenbezogene Daten, interne Finanzinformationen und Sicherheitsdetails bleiben aus der öffentlichen Roadmap draußen.",
  disponibile: [
    "Mehrseitiger visueller Editor mit Text, Bildern, Formen, Ebenen, Ausrichtung, Verlauf und Kopie über Projekte hinweg",
    "Formate für Social, Druck, Präsentationen, Dokumente, Web-Heros und koordinierte Kampagnen",
    "Export nach PNG, JPG, WebP, PDF, SVG, PPTX und Projekt-JSON",
    "Unterstützte Bild- und Projekterzeugung, mit Retusche und Qualitätskontrolle",
    "Brand Kit, Paletten, Schriften, Vorlagen, Ordner, Favoriten und eine persönliche Bibliothek",
    "Diagramme, Tabellen, QR- und Barcodes, schematische Darstellungen und Massenerstellung aus Daten",
    "Lokales Video-Studio mit Timeline, Text, Musik, Filtern, Tempo und Übergängen",
    "Boards, Kommentare, Reviews, Versionen und geschützte Links für Zusammenarbeit",
    "Galerie, Portfolio, Profile, strukturierte Kritik und Entdeckungswerkzeuge",
    "Installierbare PWA, mobile Oberfläche, dunkles Thema und mehrsprachige Unterstützung",
    "Projekt per WhatsApp teilen mit fertigem Review-Link, direkt aus dem Teilen-Menü",
    "QR-Code des Projekts im Menü Teilen sichtbar, mit optionalem PNG-Download",
    "Ebenennamen im Ebenen-Panel sichtbar, mit eigenem Umbenennen",
    "Gruppieren und Entgruppieren direkt im Ebenen-Panel",
    "Speicherstatus auf einen Blick: gespeichert, speichert oder fehlgeschlagen, mit Klick-Wiederholung",
  ],
  inCorso: [
    "Video-Studio: Mehrspur-Timeline, Audio-Import, automatische Reels und direktes Veröffentlichen in sozialen Netzwerken",
    "Ein klarer KI-Einstieg im Editor, mit deutlichen Retusche-Pinseln — hinzufügen, entfernen, umfärben",
    "Magic Start und eine KI-Leinwand: von der leeren Seite zum ersten Entwurf aus echten, bearbeitbaren Ebenen — Sie bestätigen immer",
    "Überprüfbare Qualität für 3D-Renderings, gemessen an einer festen Szenensammlung",
    "Eine vereinheitlichte Kreativbibliothek: Mosaiken, wieder öffnbare Diagramme, animierte Icons mit belegter Herkunft",
    "Wachsende Vorlagenkataloge: kuratierte Sammlungen, ein reicherer Planner-Katalog und Community-Vorlagen mit namentlichen Beiträgern",
    "Wiederverwendbare Stile mit Zuschreibungskette und standardmäßig private Gedächtnissammlungen",
    "Schlauerer Import und Umbruch: PSD-Text bleibt Text, Folien kommen editierbar zurück, Layouts passen sich beim Formatwechsel an",
    "Pflege der Oberfläche überall: ein leichteres Dashboard, aufgeräumtere Paneele",
    "Alle Sprachen sprechen, die die Startseite verspricht, ohne dass Englisch durchsickert",
    "Eine Community, die zurückgibt: spürbare Belohnungen, geschützte Kontakte zwischen Kreativen und Kunden, ein Feed, der Qualität und Vielfalt wertschätzt",
    "Kommerzielle KI-Modelle im Pro-Plan, mit Fair-Use-Grenzen, die es tragfähig halten",
    "Echte Fotos landen in den eingebauten Vorlagen: das erste ist da, die nächsten kommen, sobald sich das Fenster der freien Generierung wieder öffnet — die harte Grenze bleibt bei 50",
  ],
  prossimi: [
    {
      title: "Schärferes Upscaling und KI-Vektoren",
      text: "Ein Upscaling, das Details rekonstruiert statt Pixel zu dehnen, und ein Weg vom Bild zur editierbaren Vektorgrafik.",
    },
    {
      title: "KI-Hero-Designs mit getrennten Ebenen",
      text: "Generierte Hero-Visuals, wo Titel, Untertitel, Button und Logo editierbar bleiben — nie ins Bild eingebrannt.",
    },
    {
      title: "3D-Stanzformen entwerfen und drucken",
      text: "Eine Stanzvorlage entwerfen und in den Druck bringen.",
    },
    {
      title: "Redaktions- und Social-Kalender",
      text: "Inhalte über die Zeit planen, neben den Werkzeugen, die sie erzeugen.",
    },
    {
      title: "Vom Projekt zur Vorlage zur Community",
      text: "Ein Projekt mit ausdrücklicher Zustimmung als Vorlage teilen — geprüfte Veröffentlichung und ein Widerruf, der die Kopien anderer nie berührt.",
    },
    {
      title: "Tiefere Audiobearbeitung",
      text: "Einen Clip in der Mitte schneiden, präzises Ziehen und mehrere Spuren.",
    },
    {
      title: "Musik: Sie sehen, was spielt",
      text: "Ein rotierender Schein markiert den laufenden Titel, und eine ziehbare Leiste springt im Lied vor und zurück.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pt
const pt: ContenutiRoadmap = {
  metaTitle: "Roteiro público · Immaginia",
  metaDescription: "O que a Immaginia já faz, o que estamos a consolidar e o que vem a seguir: estado, prioridades e próximas funções.",
  navNovita: "Novidades",
  navEsplora: "Explorar",
  navBeta: "Experimenta a beta",
  badgePubblicata: "Versão publicada",
  badgeAnteprima: "Pré-visualização local",
  badgeRoadmap: "Roteiro",
  badgeAggiornata: "Atualizado",
  dataAggiornamento: "1 de setembro de 2026",
  titolo: "Um produto criativo mais rico, simples e fiável.",
  sottotitolo: "Esta página mostra resultados, prioridades e direção do produto. Não publica pessoas, dados financeiros internos, credenciais, incidentes operativos nem detalhes confidenciais da infraestrutura.",
  revisioneServita: "Revisão servida:",
  verificaProduzione: "Verificar em produção",
  colonnaLiveEyebrow: "Em direto",
  colonnaLiveTitolo: "Disponível já",
  colonnaCorsoEyebrow: "Prioridade",
  colonnaCorsoTitolo: "Em consolidação",
  consegneEyebrow: "Entregue",
  consegneTitolo: "Entregue, com data",
  consegneTesto: "Cada linha abaixo é gerada pelo mesmo registo de trabalho que guia o projeto — nunca escrita à mão, assim esta página não pode afastar-se da verdade. As datas são datas de entrega. As reparações também constam: um registo que admite e corrige cria mais confiança do que um que só celebra.",
  consegneSenzaData: "antes",
  direzioneEyebrow: "Direção do produto",
  direzioneTitolo: "O que vem a seguir",
  direzioneTesto: "Enfrentamos estes blocos em etapas verificáveis, dando prioridade a qualidade, segurança, acessibilidade e uma experiência coerente.",
  ticketEyebrow: "Dos vossos tickets",
  ticketTitolo: "Pedido pela comunidade",
  ticketTesto: "Os pedidos publicados são reescritos e moderados antes de aparecerem aqui. Mostramos o conteúdo da proposta, nunca quem a enviou.",
  piede: "A Immaginia está em beta aberta. Auditorias técnicas, dados pessoais, informação financeira interna e detalhes de segurança ficam fora do roteiro público.",
  disponibile: [
    "Editor visual multipágina com textos, imagens, formas, camadas, alinhamento, histórico e cópia entre projetos",
    "Formatos para redes, impressão, apresentações, documentos, heróis web e campanhas coordenadas",
    "Exportação para PNG, JPG, WebP, PDF, SVG, PPTX e JSON do projeto",
    "Geração assistida de imagens e projetos, com retoque e ferramentas de controlo de qualidade",
    "Kit de marca, paletas, tipos de letra, modelos, pastas, favoritos e uma biblioteca pessoal",
    "Gráficos, tabelas, QR e códigos de barras, diagramas e criação em massa a partir de dados",
    "Estúdio de vídeo local com linha de tempo, texto, música, filtros, velocidade e transições",
    "Quadros, comentários, revisões, versões e links protegidos para trabalhar em conjunto",
    "Galeria, portfólio, perfis, crítica estruturada e ferramentas de descoberta",
    "PWA instalável, interface móvel, tema escuro e suporte multilingue",
    "Partilhar um projeto no WhatsApp com link de revisão pronto, direto do menu Partilhar",
    "Código QR do projeto visível no menu Partilhar, com download PNG opcional",
    "Nomes das camadas visíveis no painel de camadas, com renomeação personalizada",
    "Agrupar e desagrupar diretamente no painel de camadas",
    "Estado da gravação num relance: gravado, a gravar ou falhado, com nova tentativa num clique",
  ],
  inCorso: [
    "Video Studio: linha de tempo multipista, importação de áudio, reels automáticos e publicação direta nas redes",
    "Um ponto de entrada claro para a IA no editor, com pincéis de retoque explícitos — adicionar, remover, recolorir",
    "Magic Start e uma tela com IA: de uma página em branco a uma primeira proposta de camadas reais e editáveis — és sempre tu a confirmar",
    "Qualidade verificável para renders 3D, medida numa coleção fixa de cenas",
    "Uma biblioteca criativa unificada: mosaicos, gráficos que se reabrem e editam, ícones animados com proveniência verificada",
    "Catálogos de modelos a crescer: coleções curadas, um catálogo de Planner mais rico e modelos da comunidade com contribuidores com nome",
    "Estilos reutilizáveis com cadeia de atribuição, e coleções de memória privadas por defeito",
    "Importação e refluxo mais inteligentes: o texto do PSD continua a ser texto, os slides voltam editáveis e os layouts adaptam-se à mudança de formato",
    "Cuidado com a interface em toda a parte: um painel mais leve, secções mais arrumadas",
    "Falar todas as línguas que a página inicial promete, sem fugas de inglês",
    "Uma comunidade que retribui: recompensas que se sentem, contactos protegidos entre criadores e clientes, um feed que valoriza qualidade e variedade",
    "Modelos de IA comerciais no plano Pro, com limites de uso justo que o mantêm sustentável",
    "Fotos reais chegam aos modelos incorporados: a primeira já está, as próximas chegam quando a janela de geração gratuita reabre — o teto mantém-se nos 50",
  ],
  prossimi: [
    {
      title: "Upscaling mais nítido e vetores com IA",
      text: "Um aumento que reconstrói o detalhe em vez de esticar píxeis, e um caminho da imagem para gráficos vetoriais editáveis.",
    },
    {
      title: "Heróis com IA em camadas separadas",
      text: "Visuais gerados onde título, subtítulo, botão e logótipo continuam editáveis — nunca cozidos na imagem.",
    },
    {
      title: "Desenha e imprime recortes 3D",
      text: "Desenha um modelo de recorte e leva-o à impressão.",
    },
    {
      title: "Calendário editorial e social",
      text: "Planear conteúdos no tempo, ao lado das ferramentas que os criam.",
    },
    {
      title: "Do projeto ao modelo à comunidade",
      text: "Partilha um projeto como modelo com consentimento explícito, publicação revista e um retirar que nunca toca nas cópias dos outros.",
    },
    {
      title: "Edição de áudio mais profunda",
      text: "Cortar um clipe a meio, arrasto preciso e várias pistas.",
    },
    {
      title: "Música: vês o que está a tocar",
      text: "Um brilho giratório marca a faixa em reprodução, e uma barra arrastável avança ou recua na música.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ru" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ru
const ru: ContenutiRoadmap = {
  metaTitle: "Публичная дорожная карта · Immaginia",
  metaDescription: "Что Immaginia уже умеет, что мы укрепляем и что строим дальше: статус, приоритеты и будущие функции.",
  navNovita: "Новое",
  navEsplora: "Обзор",
  navBeta: "Попробуйте бета-версию",
  badgePubblicata: "Опубликованная версия",
  badgeAnteprima: "Локальный предпросмотр",
  badgeRoadmap: "Дорожная карта",
  badgeAggiornata: "Обновлено",
  dataAggiornamento: "1 сентября 2026",
  titolo: "Творческий продукт, который становится богаче, проще и надёжнее.",
  sottotitolo: "Эта страница показывает результаты, приоритеты и направление продукта. Она не публикует людей, внутренние финансовые данные, учётные данные, операционные инциденты или конфиденциальные подробности инфраструктуры.",
  revisioneServita: "Показана ревизия:",
  verificaProduzione: "Проверить в продакшене",
  colonnaLiveEyebrow: "В работе",
  colonnaLiveTitolo: "Доступно сейчас",
  colonnaCorsoEyebrow: "Приоритет",
  colonnaCorsoTitolo: "Укрепляется",
  consegneEyebrow: "Сделано",
  consegneTitolo: "Сделано, с датой",
  consegneTesto: "Каждая строка ниже генерируется из того же рабочего журнала, который ведёт проект, — никогда не пишется вручную, поэтому страница не может разойтись с правдой. Даты — это даты поставки. Есть и repairs: журнал, который признаёт и исправляет, внушает больше доверия, чем тот, что только празднует.",
  consegneSenzaData: "ранее",
  direzioneEyebrow: "Направление продукта",
  direzioneTitolo: "Что дальше",
  direzioneTesto: "Мы проходим эти блоки проверяемыми этапами, отдавая приоритет качеству, безопасности, доступности и цельному опыту.",
  ticketEyebrow: "Из ваших обращений",
  ticketTitolo: "Запрошено сообществом",
  ticketTesto: "Опубликованные запросы переписываются и проходят модерацию перед появлением здесь. Мы показываем содержание предложения, но никогда — кто его отправил.",
  piede: "Immaginia в открытой бете. Технические аудиты, личные данные, внутренняя финансовая информация и подробности безопасности остаются за пределами публичной дорожной карты.",
  disponibile: [
    "Многостраничный визуальный редактор: текст, изображения, фигуры, слои, выравнивание, история и копирование между проектами",
    "Форматы для соцсетей, печати, презентаций, документов, веб-обложек и согласованных кампаний",
    "Экспорт в PNG, JPG, WebP, PDF, SVG, PPTX и JSON проекта",
    "Помощь генерации изображений и проектов, с ретушью и контролем качества",
    "Бренд-кит, палитры, шрифты, шаблоны, папки, избранное и личная библиотека",
    "Диаграммы, таблицы, QR и штрихкоды, схемы и массовое создание из данных",
    "Локальная видеостудия с таймлайном, текстом, музыкой, фильтрами, скоростью и переходами",
    "Доски, комментарии, обзоры, версии и защищённые ссылки для совместной работы",
    "Галерея, портфолио, профили, структурированная критика и инструменты поиска",
    "Устанавливаемое PWA, мобильный интерфейс, тёмная тема и многоязычная поддержка",
    "Поделиться проектом в WhatsApp с готовой ссылкой на обзор — прямо из меню «Поделиться»",
    "QR-код проекта на экране из меню «Поделиться», с возможным скачиванием PNG",
    "Имена слоёв видны в панели слоёв, с собственным переименованием",
    "Группировка и разгруппировка прямо в панели слоёв",
    "Статус сохранения с одного взгляда: сохранено, сохраняется или сбой, с повтором в один клик",
  ],
  inCorso: [
    "Видеостудия: многодорожечный таймлайн, импорт аудио, автоматические ролики и прямая публикация в соцсети",
    "Один понятный вход в ИИ редактора, с явными кистями ретуши — добавить, убрать, перекрасить",
    "Magic Start и ИИ-холст: с пустой страницы к первому предложению из настоящих редактируемых слоёв — подтверждаете всегда вы",
    "Проверяемое качество 3D-рендеров, измеренное на фиксированной коллекции сцен",
    "Единая творческая библиотека: мозаики, диаграммы, которые снова открываются и правятся, анимированные иконки с проверенным происхождением",
    "Растущие каталоги шаблонов: курировемые коллекции, более богатый каталог Planner и шаблоны сообщества с именными авторами",
    "Многоразовые стили с цепочкой атрибуции и коллекции памяти, приватные по умолчанию",
    "Умнее импорт и перетекание: текст PSD остаётся текстом, слайды возвращаются редактируемыми, макеты подстраиваются при смене формата",
    "Забота об интерфейсе везде: более лёгкий дашборд, более опрятные панели",
    "Говорить на всех языках, обещанных главной страницей, без просачивания английского",
    "Сообщество, которое отдаёт: ощутимые награды, защищённые контакты авторов и клиентов, лента, ценящая качество и разнообразие",
    "Коммерческие ИИ-модели в плане Pro, с лимитами fair-use, которые сохраняют устойчивость",
    "Настоящие фото приходят во встроенные шаблоны: первый на месте, следующие придут, когда окно бесплатной генерации снова откроется — жёсткий потолок остаётся на 50",
  ],
  prossimi: [
    {
      title: "Более чёткий апскейл и ИИ-векторы",
      text: "Апскейл, который восстанавливает детали, а не растягивает пиксели, и путь от изображения к редактируемой векторной графике.",
    },
    {
      title: "ИИ-обложки с раздельными слоями",
      text: "Сгенерированные визуалы, где заголовок, подзаголовок, кнопка и логотип остаются редактируемыми — никогда не запечённые в картинку.",
    },
    {
      title: "Дизайн и печать 3D-вырубок",
      text: "Создайте шаблон вырубки и доведите его до печати.",
    },
    {
      title: "Редакционный и социальный календарь",
      text: "Планирование контента во времени, рядом с инструментами его создания.",
    },
    {
      title: "Из проекта — в шаблон, из шаблона — в сообщество",
      text: "Поделитесь проектом как шаблоном с явным согласием, проверяемой публикацией и отзывом, который не трогает чужие копии.",
    },
    {
      title: "Более глубокое редактирование аудио",
      text: "Разрез клипа посередине, точное перетаскивание и несколько дорожек.",
    },
    {
      title: "Музыка: видно, что играет",
      text: "Вращающееся свечение отмечает играющую дорожку, а перетаскиваемая полоса двигает вас вперёд и назад по песне.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "zh" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica zh
const zh: ContenutiRoadmap = {
  metaTitle: "公开路线图 · Immaginia",
  metaDescription: "Immaginia 已经做到的、正在巩固的与接下来要建的：状态、优先级与即将到来的功能。",
  navNovita: "最新进展",
  navEsplora: "探索",
  navBeta: "试用测试版",
  badgePubblicata: "已发布版本",
  badgeAnteprima: "本地预览",
  badgeRoadmap: "路线图",
  badgeAggiornata: "已更新",
  dataAggiornamento: "2026年9月1日",
  titolo: "一个更丰富、更简单、更可靠的创意产品。",
  sottotitolo: "本页面展示成果、优先级与产品方向。不会发布个人信息、内部财务数据、凭据、运维事故或机密的基础设施细节。",
  revisioneServita: "当前版本：",
  verificaProduzione: "检查生产环境",
  colonnaLiveEyebrow: "上线",
  colonnaLiveTitolo: "现已可用",
  colonnaCorsoEyebrow: "优先",
  colonnaCorsoTitolo: "正在巩固",
  consegneEyebrow: "已交付",
  consegneTitolo: "已交付，附日期",
  consegneTesto: "下面的每一行都由驱动项目的同一份工作日志生成——从不手写，因此本页面不会与事实脱节。日期即交付日期。修复也一并列出：一个敢于承认并修复的记录，比只会庆祝的记录更让人信任。",
  consegneSenzaData: "更早",
  direzioneEyebrow: "产品方向",
  direzioneTitolo: "接下来做什么",
  direzioneTesto: "我们以可验证的阶段推进这些板块，优先保证质量、安全性、无障碍与一致的体验。",
  ticketEyebrow: "来自你们的工单",
  ticketTitolo: "社区请求",
  ticketTesto: "已发布的请求在出现于此之前会经过改写与审核。我们展示建议的内容，绝不展示提交者是谁。",
  piede: "Immaginia 处于公开测试阶段。技术审计、个人数据、内部财务信息与安全细节不会出现在公开路线图中。",
  disponibile: [
    "多页面可视化编辑器：文本、图片、形状、图层、对齐、历史记录与跨项目复制",
    "适用于社交媒体、印刷、演示、文档、网页主视觉与协同战役的格式",
    "导出 PNG、JPG、WebP、PDF、SVG、PPTX 与项目 JSON",
    "图像与项目的辅助生成，附带修饰与质量控制工具",
    "品牌套件、调色板、字体、模板、文件夹、收藏与个人素材库",
    "图表、表格、二维码与条形码、示意图以及基于数据的批量创建",
    "本地视频工作室：时间线、文本、音乐、滤镜、速度与转场",
    "看板、评论、评审、版本与受保护链接，便于协作",
    "画廊、作品集、个人主页、结构化点评与发现工具",
    "可安装的 PWA、移动端界面、深色主题与多语言支持",
    "从「共享」菜单直接把项目分享到 WhatsApp，附带现成的审阅链接",
    "在「共享」菜单中展示项目二维码，并可选下载 PNG",
    "图层面板中可见图层名称，支持自定义重命名",
    "直接在图层面板中编组与解组",
    "保存状态一目了然：已保存、保存中或失败，一键重试",
  ],
  inCorso: [
    "视频工作室：多轨时间线、音频导入、自动短片与直接发布到社交网络",
    "编辑器中清晰统一的 AI 入口，配以明确的修饰笔刷——添加、移除、重新着色",
    "Magic Start 与 AI 画布：从空白页面到第一份由真实可编辑图层组成的建议——始终由你确认",
    "可验证的 3D 渲染质量，在一组固定场景上测量",
    "统一的创意素材库：拼贴、可重新打开并编辑的图表、来源经过验证的动画图标",
    "不断增长的模板目录：精选合集、更丰富的 Planner 目录，以及署名贡献者的社区模板",
    "带署名链的可复用样式，以及默认私密的记忆合集",
    "更聪明的导入与回流：PSD 文本仍是文本，幻灯片恢复为可编辑，版式随格式变化自动适配",
    "全方位打磨界面：更轻的仪表盘、更整齐的面板",
    "说好主页承诺的每一种语言，不让英文漏出来",
    "懂得回馈的社区：能感受到的奖励、创作者与客户之间受保护的联系方式，以及重视质量与多样性的信息流",
    "Pro 套餐内的商业 AI 模型，配以保持可持续的公平使用限额",
    "真实照片正在进入内置模板：第一张已经就位，其余的将在免费生成窗口重新开放时到来——硬上限仍是 50",
  ],
  prossimi: [
    {
      title: "更锐利的放大与 AI 矢量",
      text: "放大时重建细节而不是拉伸像素，并提供从图像到可编辑矢量图形的路径。",
    },
    {
      title: "分层独立的 AI 主视觉",
      text: "生成的首屏视觉中，标题、副标题、按钮与标识保持可编辑——绝不烤进图片里。",
    },
    {
      title: "设计并打印 3D 刀版",
      text: "设计一个刀版模板并送印。",
    },
    {
      title: "编辑与社交日历",
      text: "在创作工具旁边，按时间规划内容。",
    },
    {
      title: "从项目到模板再到社区",
      text: "经明确同意后把项目分享为模板，发布经过审核，撤回时不会触碰他人的副本。",
    },
    {
      title: "更深入的音频编辑",
      text: "从中间剪开片段、精确拖动以及多轨道。",
    },
    {
      title: "音乐：看见正在播放的内容",
      text: "旋转的光晕标记正在播放的曲目，可拖动的进度条让你在歌曲中前后移动。",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ar" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ar
const ar: ContenutiRoadmap = {
  metaTitle: "الخطة العامة · Immaginia",
  metaDescription: "ما تفعله Immaginia بالفعل، وما نعمل على ترسيخه، وما نبنيه بعد: الحالة والأولويات والميزات القادمة.",
  navNovita: "الجديد",
  navEsplora: "استكشف",
  navBeta: "جرّب النسخة التجريبية",
  badgePubblicata: "نسخة منشورة",
  badgeAnteprima: "معاينة محلية",
  badgeRoadmap: "خطة العمل",
  badgeAggiornata: "محدَّث",
  dataAggiornamento: "10 سبتمبر 2026",
  titolo: "منتج إبداعي أغنى وأبسط وأكثر موثوقية.",
  sottotitolo: "تعرض هذه الصفحة النتائج والأولويات واتجاه المنتج. لا تنشر أشخاصًا ولا بيانات مالية داخلية ولا بيانات دخول ولا حوادث تشغيلية ولا تفاصيل سرية للبنية التحتية.",
  revisioneServita: "المراجعة المعروضة:",
  verificaProduzione: "تحقق في الإنتاج",
  colonnaLiveEyebrow: "مباشر",
  colonnaLiveTitolo: "متاح الآن",
  colonnaCorsoEyebrow: "أولوية",
  colonnaCorsoTitolo: "قيد الترسيخ",
  consegneEyebrow: "تم تسليمه",
  consegneTitolo: "مُسلَّم، مع التاريخ",
  consegneTesto: "كل سطر أدناه مُولَّد من نفس سجل العمل الذي يقود المشروع — لا يُكتب يدويًا أبدًا، فلا يمكن لهذه الصفحة أن تبتعد عن الحقيقة. التواريخ تواريخ تسليم. والإصلاحات مذكورة أيضًا: سجل يعترف ويصلح يبني ثقة أكبر من سجل يحتفل فقط.",
  consegneSenzaData: "أقدم",
  direzioneEyebrow: "اتجاه المنتج",
  direzioneTitolo: "ما هو قادم",
  direzioneTesto: "نتعامل مع هذه المحاور على مراحل قابلة للتحقق، مع أولوية للجودة والأمان وسهولة الوصول وتجربة متسقة.",
  ticketEyebrow: "من تذاكركم",
  ticketTitolo: "مطلوب من المجتمع",
  ticketTesto: "تُعاد صياغة الطلبات المنشورة وتُراجع قبل ظهورها هنا. نعرض مضمون الاقتراح، ولا نعرض مُرسله أبدًا.",
  piede: "Immaginia في تجريبة مفتوحة. تبقى التدقيقات التقنية والبيانات الشخصية والمعلومات المالية الداخلية وتفاصيل الأمان خارج الخطة العامة.",
  disponibile: [
    "محرر مرئي متعدد الصفحات بنصوص وصور وأشكال وطبقات ومحاذاة وسجل ونسخ بين المشاريع",
    "صيغ للشبكات الاجتماعية والطباعة والعروض والمستندات وواجهات الويب والحملات المنسقة",
    "تصدير إلى PNG وJPG وWebP وPDF وSVG وPPTX وJSON للمشروع",
    "توليد مساعَد للصور والمشاريع، مع أدوات ريتوش وضبط جودة",
    "حقيبة علامة ولوحات ألوان وخطوط وقوالب ومجلدات ومفضلة ومكتبة شخصية",
    "رسوم بيانية وجداول ورموز QR وباركود ومخططات وإنشاء جماعي من البيانات",
    "استوديو فيديو محلي بخط زمني ونصوص وموسيقى وفلاتر وسرعة وانتقالات",
    "لوحات وتعليقات ومراجعات وإصدارات وروابط محمية للعمل الجماعي",
    "معرض وأعمال شخصية وملفات ونقد منظم وأدوات استكشاف",
    "تطبيق PWA قابل للتثبيت وواجهة للجوال وسمة داكنة ودعم متعدد اللغات",
    "مشاركة مشروع على واتساب برابط مراجعة جاهز، من قائمة المشاركة مباشرة",
    "رمز QR للم projeto يظهر على الشاشة من قائمة المشاركة، مع تنزيل PNG اختياري",
    "أسماء الطبقات مرئية في لوحة الطبقات، مع إعادة تسمية مخصصة",
    "تجميع وفك تجميع مباشرة من لوحة الطبقات",
    "حالة الحفظ بنظرة واحدة: محفوظ أو قيد الحفظ أو فشل، مع إعادة محاولة بنقرة",
  ],
  inCorso: [
    "استوديو الفيديو: خط زمني متعدد المسارات واستيراد صوت وريلز تلقائية ونشر مباشر على الشبكات",
    "نقطة دخول واحدة واضحة للذكاء الاصطناعي في المحرر، مع فرش ريتوش صريحة — إضافة وإزالة وإعادة تلوين",
    "Magic Start ولوحة ذكاء اصطناعي: من صفحة فارغة إلى أول مقترح من طبقات حقيقية قابلة للتعديل — التأكيد دائمًا لك",
    "جودة قابلة للتحقق لعمليات 3D، تُقاس على مجموعة مشاهد ثابتة",
    "مكتبة إبداعية موحدة: فسيفساء ورسوم بيانية تُعاد فتحها وتعديلها وأيقونات متحركة بمصدر موثق",
    "كتالوجات قوالب نامية: مجموعات منتقاة وكتالوج Planner أغنى وقوالب مجتمع بمساهمين مسمّين",
    "أنماط قابلة لإعادة الاستخدام مع سلسلة إسناد، ومجموعات ذاكرة خاصة افتراضيًا",
    "استيراد أذكى: نص PSD يبقى نصًا وشرائح تعود قابلة للتعديل",
    "عناية بالواجهة في كل مكان: لوحات أكثر ترتيبًا",
    "التحدث بكل اللغات التي تَعِد بها الصفحة الرئيسية، دون تسرب للإنجليزية",
    "مجتمع يعيد العطاء: مكافآت ملموسة واتصالات محمية بين المبدعين والعملاء وتدفق يقدّر الجودة والتنوع",
    "نماذج ذكاء اصطناعي تجارية داخل خطة Pro، بحدود استخدام عادلة تجعلها مستدامة",
    "الصور الحقيقية تصل إلى القوالب المدمجة: الأولى جاهزة، والبقية تأتي مع إعادة فتح نافذة التوليد المجانية — السقف يبقى 50",
  ],
  prossimi: [
    {
      title: "صفحة الصدق",
      text: "ما لن نبنيه أبدًا — لا إعلانات ولا بيع بياناتك ولا فخاخ عند الخروج — وما لم نبنه بعد، مع ذكر السبب.",
    },
    {
      title: "أبلغ عما يبدو خاطئًا",
      text: "زر إبلاغ على طلبات التواصل والرسائل: تتدخل المراجعة، ويصل رد إلى من أبلغ.",
    },
    {
      title: "الإطارات على طريقة Canva",
      text: "أي شكل مغلق — بما فيه SVG تجلبه — يصبح إطارًا يمكنك ملؤه، وسحب صورة إليه يقص الصورة في مكانها.",
    },
    {
      title: "تكبير أكثر حدة",
      text: "تكبير يعيد بناء التفاصيل بدل تمديد البكسلات.",
    },
    {
      title: "تصاميم غلاف بالذكاء الاصطناعي بطبقات منفصلة",
      text: "مرئيات مولّدة تبقى فيها العنوان والعنوان الفرعي والزر والشعار قابلة للتعديل — لا تُدمج في الصورة.",
    },
    {
      title: "صمم واطبع قصاصات 3D",
      text: "صمم قالب قص وأرسله إلى الطباعة.",
    },
    {
      title: "تقويم تحريري واجتماعي",
      text: "تخطيط المحتوى عبر الزمن، بجوار الأدوات التي تصنعه.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ja" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ja
const ja: ContenutiRoadmap = {
  metaTitle: "公開ロードマップ · Immaginia",
  metaDescription: "Immaginia がすでに対応していること、現在整備中のこと、これから作るもの：状況・優先順位・今後の機能。",
  navNovita: "新着",
  navEsplora: "探索",
  navBeta: "ベータを試す",
  badgePubblicata: "公開済みビルド",
  badgeAnteprima: "ローカルプレビュー",
  badgeRoadmap: "ロードマップ",
  badgeAggiornata: "更新済み",
  dataAggiornamento: "2026年9月10日",
  titolo: "より豊かで、よりシンプルで、より信頼できるクリエイティブ製品。",
  sottotitolo: "このページは成果・優先順位・製品の方向性を示します。人物・内部の財務データ・認証情報・運用上のインシデント・機密性の高いインフラ詳細は公開しません。",
  revisioneServita: "表示中のリビジョン:",
  verificaProduzione: "本番環境を確認",
  colonnaLiveEyebrow: "稼働中",
  colonnaLiveTitolo: "今すぐ使えます",
  colonnaCorsoEyebrow: "優先",
  colonnaCorsoTitolo: "整備中",
  consegneEyebrow: "納品済み",
  consegneTitolo: "納品済み（日付つき）",
  consegneTesto: "以下の各行は、プロジェクトを動かしている同じ作業ログから生成されます。手書きではないため、このページが真実からずれることはありません。日付は納品日です。修理の記録も載せます。認めて直す記録は、祝うだけの記録より信頼を生みます。",
  consegneSenzaData: "それ以前",
  direzioneEyebrow: "製品の方向性",
  direzioneTitolo: "次に作るもの",
  direzioneTesto: "これらのブロックに検証可能な段階で取り組み、品質・セキュリティ・アクセシビリティ・一貫した体験を優先します。",
  ticketEyebrow: "皆さんのチケットから",
  ticketTitolo: "コミュニティからのリクエスト",
  ticketTesto: "公開されるリクエストは、ここに現れる前に書き直され、モデレートされます。提案の中身を示し、送信者が誰かは決して示しません。",
  piede: "Immaginia はオープンベータです。技術監査・個人データ・内部の財務情報・セキュリティの詳細は、公開ロードマップには載せません。",
  disponibile: [
    "テキスト・画像・図形・レイヤー・整列・履歴・プロジェクト間コピーを備えた多ページのビジュアルエディタ",
    "SNS・印刷・プレゼン・ドキュメント・Webヒーロー・統一キャンペーンの各フォーマット",
    "PNG・JPG・WebP・PDF・SVG・PPTX・プロジェクト JSON への書き出し",
    "画像とプロジェクトの支援生成、レタッチと品質管理ツール付き",
    "ブランドキット・パレット・フォント・テンプレート・フォルダ・お気に入り・個人ライブラリ",
    "チャート・表・QR/バーコード・図式・データからの一括作成",
    "ローカル動画スタジオ：タイムライン・テキスト・音楽・フィルター・速度・トランジション",
    "ボード・コメント・レビュー・バージョン・保護されたリンクで共同作業",
    "ギャラリー・ポートフォリオ・プロフィール・構造化クリティーク・発見ツール",
    "インストール可能な PWA、モバイル対応、ダークテーマ、多言語対応",
    "共有メニューからそのまま、WhatsApp へレビューリンクつきでプロジェクト共有",
    "共有メニューからプロジェクトの QR コードを表示、PNG 保存も可能",
    "レイヤーパネルにレイヤー名を表示、名前の変更も自由",
    "レイヤーパネルから直接、グループ化と解除",
    "保存状態がひと目で分かる：保存済み・保存中・失敗、ワンクリックで再試行",
  ],
  inCorso: [
    "Video Studio：マルチトラックのタイムライン、オーディオ読み込み、自動リール、SNS への直接公開",
    "エディターに明確な AI の入り口をひとつ、具体的なレタッチブラシ付き——追加・削除・色替え",
    "Magic Start と AI キャンバス：白紙から、本物の編集可能レイヤーによる最初の提案まで——確認は常にあなたが",
    "固定のシーン集合で測る、検証可能な 3D レンダリング品質",
    "統合されたクリエイティブライブラリ：モザイク、再び開いて編集できるチャート、出自を検証済みのアニメアイコン",
    "育つテンプレートカタログ：厳選コレクション、より充実した Planner カタログ、名前のある投稿者によるコミュニティテンプレート",
    "帰属チェーン付きの再利用スタイル、既定で非公開のメモリーコレクション",
    "より賢い読み込み：PSD のテキストはテキストのまま、スライドは編集可能なまま戻る",
    "画面全体のインターフェース配慮：より軽いダッシュボード、整ったパネル",
    "ホームが約束するすべての言語を話す、英語の漏れはなし",
    "還元するコミュニティ：実感できる報酬、作り手とクライアントを守る連絡、質と多様性を評価するフィード",
    "Pro プラン内で商用 AI モデル、持続可能性を保つフェアユース制限付き",
    "本物の写真が内蔵テンプレートに登場：1点目は導入済み、以降は無料生成の窓が再開し次第到着——上限は変わらず 50",
  ],
  prossimi: [
    {
      title: "誠実さのページ",
      text: "絶対に作らないもの（広告なし、データ販売なし、解約時の罠なし）と、まだ作っていないものを、理由とともに書きます。",
    },
    {
      title: "気になるものを報告",
      text: "連絡リクエストやメッセージに報告ボタン：モデレーションが動き、報告者に結果が届きます。",
    },
    {
      title: "Canva 流のフレーム",
      text: "閉じた図形なら何でも（持ち込んだ SVG を含む）塗れるフレームになり、写真をドラッグすればその場で切り抜きます。",
    },
    {
      title: "より鋭いアップスケーリング",
      text: "ピクセルを引き伸ばすのではなく、ディテールを復元するアップスケーリング。",
    },
    {
      title: "レイヤー分離された AI ヒーローデザイン",
      text: "生成したヒーロービジュアルで、タイトル・サブタイトル・ボタン・ロゴが編集可能なまま——画像に焼き込まれません。",
    },
    {
      title: "3D の打ち抜きをデザインして印刷",
      text: "打ち抜きテンプレートをデザインして印刷に回します。",
    },
    {
      title: "編集カレンダーと SNS カレンダー",
      text: "作る道具のそばで、コンテンツを時間軸で計画。",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ko" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ko
const ko: ContenutiRoadmap = {
  metaTitle: "공개 로드맵 · Immaginia",
  metaDescription: "Immaginia가 이미 하는 일, 다듬고 있는 일, 앞으로 만들 일: 상태, 우선순위, 다가오는 기능.",
  navNovita: "새 소식",
  navEsplora: "탐색",
  navBeta: "베타 사용해 보기",
  badgePubblicata: "게시된 빌드",
  badgeAnteprima: "로컬 미리보기",
  badgeRoadmap: "로드맵",
  badgeAggiornata: "업데이트됨",
  dataAggiornamento: "2026년 9월 10일",
  titolo: "더 풍부하고, 더 단순하고, 더 믿을 수 있는 창의적 제품.",
  sottotitolo: "이 페이지는 성과와 우선순위, 제품 방향을 보여줍니다. 인물, 내부 재무 데이터, 자격 증명, 운영 사고, 기밀 인프라 세부사항은 게시하지 않습니다.",
  revisioneServita: "표시 중인 리비전:",
  verificaProduzione: "프로덕션 확인",
  colonnaLiveEyebrow: "라이브",
  colonnaLiveTitolo: "지금 사용 가능",
  colonnaCorsoEyebrow: "우선",
  colonnaCorsoTitolo: "다듬는 중",
  consegneEyebrow: "전달됨",
  consegneTitolo: "날짜와 함께 전달",
  consegneTesto: "아래의 모든 줄은 프로젝트를 움직이는 같은 작업 로그에서 생성됩니다. 손으로 쓰지 않기 때문에 이 페이지가 진실에서 벗어날 수 없습니다. 날짜는 전달 날짜입니다. 수리 기록도 함께 남습니다. 인정하고 고치는 기록이 축하만 하는 기록보다 신뢰를 만듭니다.",
  consegneSenzaData: "그 이전",
  direzioneEyebrow: "제품 방향",
  direzioneTitolo: "다음에 만들 것",
  direzioneTesto: "이 블록들은 검증 가능한 단계로 진행하며, 품질·보안·접근성·일관된 경험을 우선합니다.",
  ticketEyebrow: "여러분의 티켓에서",
  ticketTitolo: "커뮤니티가 요청했습니다",
  ticketTesto: "게시되는 요청은 여기에 나타나기 전에 다듬어지고 검토됩니다. 제안 내용은 보여주되, 보낸 분이 누구인지는 절대 보여주지 않습니다.",
  piede: "Immaginia는 오픈 베타입니다. 기술 감사, 개인 데이터, 내부 재무 정보, 보안 세부사항은 공개 로드맵 밖에 있습니다.",
  disponibile: [
    "텍스트·이미지·도형·레이어·정렬·기록·프로젝트 간 복제를 갖춘 다중 페이지 비주얼 편집기",
    "소셜·인쇄·프레젠테이션·문서·웹 히어로·통합 캠페인용 서식",
    "PNG, JPG, WebP, PDF, SVG, PPTX 및 프로젝트 JSON 내보내기",
    "이미지·프로젝트 보조 생성, 보정 및 품질 관리 도구 포함",
    "브랜드 키트, 팔레트, 글꼴, 템플릿, 폴더, 즐겨찾기, 개인 라이브러리",
    "차트, 표, QR·바코드, 다이어그램, 데이터 기반 대량 생성",
    "타임라인·텍스트·음악·필터·속도·전환을 갖춘 로컬 비디오 스튜디오",
    "같이 일하기 위한 보드, 댓글, 리뷰, 버전, 보호된 링크",
    "갤러리, 포트폴리오, 프로필, 구조화된 critique, 발견 도구",
    "설치 가능한 PWA, 모바일 인터페이스, 다크 테마, 다국어 지원",
    "공유 메뉴에서 바로, 준비된 리뷰 링크로 WhatsApp에 프로젝트 공유",
    "공유 메뉴에서 프로젝트 QR 코드 표시, PNG 저장 선택 가능",
    "레이어 패널에 레이어 이름 표시, 자유로운 이름 변경",
    "레이어 패널에서 바로 그룹화/해제",
    "저장 상태 한눈에: 저장됨·저장 중·실패, 클릭 한 번으로 재시도",
  ],
  inCorso: [
    "Video Studio: 멀티트랙 타임라인, 오디오 가져오기, 자동 릴, 소셜 네트워크 직접 게시",
    "편집기에 명확한 AI 입구 하나, 구체적인 보정 브러시 포함 — 추가·제거·색 변경",
    "Magic Start와 AI 캔버스: 빈 페이지에서 실제 편집 가능한 레이어로 된 첫 제안까지 — 확인은 항상 당신이",
    "고정된 장면 모음으로 측정하는, 검증 가능한 3D 렌더링 품질",
    "통합된 크리에이티브 라이브러리: 모자이크, 다시 열어 편집하는 차트, 출처가 검증된 애니메이션 아이콘",
    "자라는 템플릿 카탈로그: 큐레이션 컬렉션, 더 풍부한 Planner 카탈로그, 이름이 밝힌 커뮤니티 템플릿",
    "귀속 연쇄가 있는 재사용 스타일, 기본이 비공개인 메모리 컬렉션",
    "더 똑똑한 가져오기: PSD 텍스트는 텍스트로 남고, 슬라이드는 편집 가능한 채로 돌아옵니다",
    "전 반의 인터페이스 손질: 더 가벼운 대시보드, 더 정돈된 패널",
    "홈이 약속한 모든 언어로 말하기, 영어 새어 나오기 없이",
    "돌려주는 커뮤니티: 느껴지는 보상, 창작자와 클라이언트를 지키는 연락, 품질과 다양성을 중시하는 피드",
    "Pro 플랜 안의 상용 AI 모델, 지속 가능하게 유지하는 공정 사용 한도",
    "실제 사진이 내장 템플릿에 도착하고 있습니다: 첫 번째는 들어왔고, 무료 생성 창이 다시 열리면 다음이 옵니다 — 상한은 그대로 50",
  ],
  prossimi: [
    {
      title: "정직의 페이지",
      text: "절대 만들지 않을 것(광고 없음, 데이터 판매 없음, 해지 함정 없음)과 아직 만들지 못한 것을, 이유와 함께 씁니다.",
    },
    {
      title: "이상한 점 신고",
      text: "연락 요청과 메시지에 신고 버튼: 검토가 개입하고, 신고한 분에게 결과가 돌아갑니다.",
    },
    {
      title: "Canva식 프레임",
      text: "닫힌 도형이라면 무엇이든(가져온 SVG 포함) 채울 수 있는 프레임이 되고, 사진을 끌어다 놓으면 그 자리에서 잘립니다.",
    },
    {
      title: "더 또렷한 업스케일링",
      text: "픽셀을 늘리지 않고 디테일을 복원하는 업스케일링.",
    },
    {
      title: "레이어가 분리된 AI 히어로 디자인",
      text: "생성된 히어로 비주얼에서 제목·부제목·버튼·로고가 편집 가능한 채로 남습니다 — 이미지에 구워지지 않습니다.",
    },
    {
      title: "3D 오려내기 디자인과 인쇄",
      text: "오려내기 템플릿을 디자인해 인쇄로 보냅니다.",
    },
    {
      title: "편집 캘린더와 소셜 캘린더",
      text: "만드는 도구 옆에서, 콘텐츠를 시간 축으로 계획합니다.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "nl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica nl
const nl: ContenutiRoadmap = {
  metaTitle: "Openbare roadmap · Immaginia",
  metaDescription: "Wat Immaginia al doet, wat we aan het consolideren zijn en wat we hierna bouwen: status, prioriteiten en komende functies.",
  navNovita: "Nieuw",
  navEsplora: "Verkennen",
  navBeta: "Probeer de bèta",
  badgePubblicata: "Gepubliceerde build",
  badgeAnteprima: "Lokale voorvertoning",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Bijgewerkt",
  dataAggiornamento: "10 september 2026",
  titolo: "Een creatief product dat rijker, eenvoudiger en betrouwbaarder wordt.",
  sottotitolo: "Deze pagina laat resultaten, prioriteiten en productrichting zien. Ze publiceert geen personen, interne financiële cijfers, inloggegevens, operationele incidenten of vertrouwelijke infrastructuurdetails.",
  revisioneServita: "Geserveerde revisie:",
  verificaProduzione: "Controleer productie",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Nu beschikbaar",
  colonnaCorsoEyebrow: "Prioriteit",
  colonnaCorsoTitolo: "Aan het consolideren",
  consegneEyebrow: "Geleverd",
  consegneTitolo: "Geleverd, met datum",
  consegneTesto: "Elke regel hieronder komt uit hetzelfde werkregister dat het project stuurt — nooit met de hand geschreven, dus deze pagina kan niet van de waarheid afwijken. Data zijn leverdata. Ook reparaties staan erin: een register dat toegeeft en bijstuurt, wekt meer vertrouwen dan een dat alleen viert.",
  consegneSenzaData: "eerder",
  direzioneEyebrow: "Productrichting",
  direzioneTitolo: "Wat hierna komt",
  direzioneTesto: "We pakken deze blokken aan in verifieerbare stappen, met voorrang voor kwaliteit, veiligheid, toegankelijkheid en een samenhangende ervaring.",
  ticketEyebrow: "Uit jullie tickets",
  ticketTitolo: "Gevraagd door de community",
  ticketTesto: "Gepubliceerde verzoeken worden herschreven en gemodereerd voordat ze hier verschijnen. We tonen de inhoud van het voorstel, nooit wie het stuurde.",
  piede: "Immaginia zit in open bèta. Technische audits, persoonlijke gegevens, interne financiële informatie en veiligheidsdetails blijven buiten de openbare roadmap.",
  disponibile: [
    "Meerpaginige visuele editor met tekst, afbeeldingen, vormen, lagen, uitlijning, geschiedenis en kopiëren tussen projecten",
    "Formaten voor social, drukwerk, presentaties, documenten, web-hero's en gecoördineerde campagnes",
    "Exporteren naar PNG, JPG, WebP, PDF, SVG, PPTX en project-JSON",
    "Ondersteunde generatie van afbeeldingen en projecten, met retoucheer- en kwaliteitscontrole-tools",
    "Brand Kit, paletten, lettertypen, sjablonen, mappen, favorieten en een persoonlijke bibliotheek",
    "Grafieken, tabellen, QR- en barcodes, diagrammen en bulkcreatie uit data",
    "Lokale Video Studio met timeline, tekst, muziek, filters, snelheid en overgangen",
    "Boards, reacties, reviews, versies en beveiligde links om samen te werken",
    "Galerij, portfolio, profielen, gestructureerde kritiek en ontdekgereedschap",
    "Installeerbare PWA, mobiele interface, donker thema en meertalige ondersteuning",
    "Een project delen op WhatsApp met een kant-en-klare review-link, rechtstreeks uit het Deel-menu",
    "Een project-QR-code getoond in het Deel-menu, met optionele PNG-download",
    "Laagnamen zichtbaar in het Lagen-paneel, met eigen hernoemen",
    "Groeperen en ontgroepen rechtstreeks in het Lagen-paneel",
    "Bewaarstatus in één oogopslag: bewaard, aan het bewaren of mislukt, met hertryk in één klik",
  ],
  inCorso: [
    "Video Studio: meersporige timeline, audio-import, automatische reels en direct publiceren op sociale netwerken",
    "Eén duidelijk AI-ingangspunt in de editor, met expliciete retoucheerpenselen — toevoegen, verwijderen, herkleuren",
    "Magic Start en een AI-canvas: van een lege pagina naar een eerste voorstel van echte, bewerkbare lagen — jij bevestigt altijd",
    "Verifieerbare kwaliteit voor 3D-renders, gemeten op een vaste verzameling scènes",
    "Eén verenigde creatieve bibliotheek: mozaïeken, heropenbare grafieken, geanimeerde iconen met gecontroleerde herkomst",
    "Groeiende sjablooncatalogi: gecureerde collecties, een rijkere Planner-catalogus en community-sjablonen met bij naam genomen makers",
    "Herbruikbare stijlen met attributieketen, en geheugencollecties die standaard privé zijn",
    "Slimmer importeren: PSD-tekst blijft tekst, dia's komen bewerkbaar terug",
    "Zorg voor de interface overal: een lichter dashboard, nettere panelen",
    "Elke taal spreken die de startpagina belooft, zonder Engels dat doorlekt",
    "Een community die teruggeeft: voelbare beloningen, beschermde contacten tussen makers en klanten, een feed die kwaliteit en variatie waardeert",
    "Commerciële AI-modellen in het Pro-plan, met fair-use-limieten die het betaalbaar houden",
    "Echte foto's landen in de ingebouwde sjablonen: de eerste zit erin, de volgende komen zodra het venster voor gratis generatie heropent — het harde plafond blijft 50",
  ],
  prossimi: [
    {
      title: "De eerlijkheidspagina",
      text: "Wat we nooit zullen bouwen — geen advertenties, geen verkoop van je data, geen valkuilen bij het opzeggen — en wat nog niet af is, met de reden erbij.",
    },
    {
      title: "Meld wat niet klopt",
      text: "Een meldknop op contactverzoeken en berichten: moderatie grijpt in, en de melder hoort terug.",
    },
    {
      title: "Frames op de Canva-manier",
      text: "Elke gesloten vorm — ook een meegenomen SVG — wordt een invulbaar frame, en een foto erheep slecht op zijn plek in.",
    },
    {
      title: "Scherpere upscaling",
      text: "Upscaling die detail reconstrueert in plaats van pixels uit te rekken.",
    },
    {
      title: "AI-hero's met losse lagen",
      text: "Gegenereerde hero-visuals waar titel, ondertitel, knop en logo bewerkbaar blijven — nooit in de afbeelding gebakken.",
    },
    {
      title: "Ontwerp en druk 3D-stansvormen",
      text: "Ontwerp een stanssjabloon en stuur het naar de drukker.",
    },
    {
      title: "Redactionele en sociale kalender",
      text: "Inhoud plannen over de tijd, naast de tools die het maken.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pl
const pl: ContenutiRoadmap = {
  metaTitle: "Publiczna mapa drogowa · Immaginia",
  metaDescription: "Co Immaginia już robi, co utrwalamy i co zbudujemy następnie: status, priorytety i nadchodzące funkcje.",
  navNovita: "Nowości",
  navEsplora: "Przeglądaj",
  navBeta: "Wypróbuj betę",
  badgePubblicata: "Opublikowana wersja",
  badgeAnteprima: "Podgląd lokalny",
  badgeRoadmap: "Mapa drogowa",
  badgeAggiornata: "Zaktualizowano",
  dataAggiornamento: "10 września 2026",
  titolo: "Kreatywny produkt bogatszy, prostszy i pewniejszy.",
  sottotitolo: "Ta strona pokazuje wyniki, priorytety i kierunek produktu. Nie publikuje osób, wewnętrznych danych finansowych, haseł, incydentów operacyjnych ani poufnych szczegółów infrastruktury.",
  revisioneServita: "Wyświetlona rewizja:",
  verificaProduzione: "Sprawdź na produkcji",
  colonnaLiveEyebrow: "Na żywo",
  colonnaLiveTitolo: "Dostępne od razu",
  colonnaCorsoEyebrow: "Priorytet",
  colonnaCorsoTitolo: "W trakcie utrwalania",
  consegneEyebrow: "Dostarczone",
  consegneTitolo: "Dostarczone, z datą",
  consegneTesto: "Każda linia poniżej powstaje z tego samego rejestru pracy, który prowadzi projekt — nigdy pisana ręcznie, więc ta strona nie może odejść od prawdy. Daty to daty dostarczenia. Są też naprawy: rejestr, który przyznaje się i poprawia, buduje więcej zaufania niż ten, który tylko świętuje.",
  consegneSenzaData: "wcześniej",
  direzioneEyebrow: "Kierunek produktu",
  direzioneTitolo: "Co dalej",
  direzioneTesto: "Te bloki realizujemy w weryfikowalnych krokach, stawiając najpierw jakość, bezpieczeństwo, dostępność i spójne doświadczenie.",
  ticketEyebrow: "Z waszych zgłoszeń",
  ticketTitolo: "Zażądane przez społeczność",
  ticketTesto: "Publikowane prośby są przepisywane i moderowane, zanim tu trafią. Pokazujemy treść propozycji, nigdy tego, kto ją wysłał.",
  piede: "Immaginia jest w otwartej becie. Audyty techniczne, dane osobowe, wewnętrzne informacje finansowe i szczegóły bezpieczeństwa pozostają poza publiczną mapą drogową.",
  disponibile: [
    "Wielostronicowy edytor wizualny z tekstem, obrazami, kształtami, warstwami, wyrównaniem, historią i kopiowaniem między projektami",
    "Formaty na social, druk, prezentacje, dokumenty, nagłówki www i skoordynowane kampanie",
    "Eksport do PNG, JPG, WebP, PDF, SVG, PPTX i JSON projektu",
    "Wspomagane generowanie obrazów i projektów, z retuszą i narzędziami kontroli jakości",
    "Brand Kit, palety, czcionki, szablony, foldery, ulubione i osobista biblioteka",
    "Wykresy, tabele, kody QR i kreskowe, diagramy i masowe tworzenie z danych",
    "Lokalne Video Studio z osią czasu, tekstem, muzyką, filtrami, szybkością i przejściami",
    "Tablice, komentarze, recenzje, wersje i chronione linki do pracy zespołowej",
    "Galeria, portfolio, profile, ustrukturyzowana krytyka i narzędzia odkrywania",
    "Instalowalna PWA, interfejs mobilny, ciemny motyw i obsługa wielu języków",
    "Udostępnianie projektu na WhatsApp z gotowym linkiem do recenzji, prosto z menu Udostępnij",
    "Kod QR projektu widoczny z menu Udostępnij, z opcjonalnym pobraniem PNG",
    "Nazwy warstw widoczne w panelu warstw, z własną zmianą nazw",
    "Grupowanie i rozgrupowywanie prosto z panelu warstw",
    "Stan zapisu na pierwszy rzut oka: zapisano, zapisuje się lub nie powiodło, z ponowieniem jednym kliknięciem",
  ],
  inCorso: [
    "Video Studio: wielościeżkowa oś czasu, import audio, automatyczne role i bezpośrednia publikacja w sieciach społecznościowych",
    "Jedno jasne wejście do AI w edytorze, z wyraźnymi pędzlami retuszu — dodaj, usuń, przemaluj",
    "Magic Start i płótno AI: z pustej strony do pierwszej propozycji z prawdziwych, edytowalnych warstw — potwierdza zawsze użytkownik",
    "Weryfikowalna jakość renderów 3D, mierzona na stałej kolekcji scen",
    "Zunifikowana biblioteka kreatywna: mozaiki, wykresy otwierane i edytowane ponownie, animowane ikony z potwierdzonym pochodzeniem",
    "Rosnące katalogi szablonów: kuratorowane kolekcje, bogatszy katalog Planner i szablony społeczności z nazwanymi autorami",
    "Style wielokrotnego użytku z łańcuchem atrybucji i kolekcje pamięci domyślnie prywatne",
    "Sprytniejszy import: tekst PSD pozostaje tekstem, slajdy wracają edytowalne",
    "Piecza nad interfejsem wszędzie: lżejszy dashboard, uporządkowane panele",
    "Mówienie w każdym języku obiecanym na stronie głównej, bez przecieków angielskiego",
    "Społeczność, która oddaje: nagrody, które się czuje, chronione kontakty między twórcami a klientami, feed ceniący jakość i różnorodność",
    "Komercyjne modele AI w planie Pro, z limiterami fair-use, które utrzymują to w ryzach",
    "Prawdziwe zdjęcia trafiają do wbudowanych szablonów: pierwsze jest w środku, kolejne przyjdą, gdy okno darmowej generacji otworzy się ponownie — twardy limit zostaje 50",
  ],
  prossimi: [
    {
      title: "Strona uczciwości",
      text: "Czego nigdy nie zbudujemy — bez reklam, bez sprzedaży twoich danych, bez pułapek przy wyjściu — i czego jeszcze nie zbudowaliśmy, z podaniem powodu.",
    },
    {
      title: "Zgłoś, co wydaje się złe",
      text: "Przycisk zgłoszenia przy prośbach o kontakt i wiadomościach: moderacja wchodzi, a zgłaszający dostaje odpowiedź.",
    },
    {
      title: "Ramki po canvańsku",
      text: "Każdy zamknięty kształt — także przywołany SVG — staje się ramką do wypełnienia, a przeciągnięcie zdjęcia przycina je na miejscu.",
    },
    {
      title: "Ostrzejsze powiększanie",
      text: "Powiększanie, które odtwarza detale zamiast rozciągać piksele.",
    },
    {
      title: "AI-nagłówki z oddzielnymi warstwami",
      text: "Generowane grafiki hero, w których tytuł, podtytuł, przycisk i logo pozostają edytowalne — nigdy wypieczone w obrazie.",
    },
    {
      title: "Projektuj i drukuj wycinki 3D",
      text: "Zaprojektuj szablon wycinanki i wyślij go do druku.",
    },
    {
      title: "Kalendarz redakcyjny i społecznościowy",
      text: "Planowanie treści w czasie, obok narzędzi, które je tworzą.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "el" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica el
const el: ContenutiRoadmap = {
  metaTitle: "Δημόσιος οδικός χάρτης · Immaginia",
  metaDescription: "Τι κάνει ήδη η Immaginia, τι εδραιώνουμε και τι χτίζουμε στη συνέχεια: κατάσταση, προτεραιότητες και επερχόμενες λειτουργίες.",
  navNovita: "Νέα",
  navEsplora: "Εξερεύνηση",
  navBeta: "Δοκιμάστε τη beta",
  badgePubblicata: "Δημοσιευμένη έκδοση",
  badgeAnteprima: "Τοπική προεπισκόπηση",
  badgeRoadmap: "Οδικός χάρτης",
  badgeAggiornata: "Ενημερώθηκε",
  dataAggiornamento: "10 Σεπτεμβρίου 2026",
  titolo: "Ένα δημιουργικό προϊόν πιο πλούσιο, πιο απλό και πιο αξιόπιστο.",
  sottotitolo: "Αυτή η σελίδα δείχνει αποτελέσματα, προτεραιότητες και κατεύθυνση του προϊόντος. Δεν δημοσιεύει πρόσωπα, εσωτερικά οικονομικά δεδομένα, διαπιστευτήρια, επιχειρησιακά συμβάντα ή εμπιστευτικές λεπτομέρειες υποδομής.",
  revisioneServita: "Εμφανιζόμενη αναθεώρηση:",
  verificaProduzione: "Έλεγχος στην παραγωγή",
  colonnaLiveEyebrow: "Ζωντανά",
  colonnaLiveTitolo: "Διαθέσιμο τώρα",
  colonnaCorsoEyebrow: "Προτεραιότητα",
  colonnaCorsoTitolo: "Υπό εδραίωση",
  consegneEyebrow: "Παραδόθηκε",
  consegneTitolo: "Παραδόθηκε, με ημερομηνία",
  consegneTesto: "Κάθε γραμμή παρακάτω παράγεται από το ίδιο μητρώο εργασίας που καθοδηγεί το έργο — ποτέ γραμμένη στο χέρι, ώστε η σελίδα να μην αποκλίνει από την αλήθεια. Οι ημερομηνίες είναι ημερομηνίες παράδοσης. Υπάρχουν και οι διορθώσεις: ένα μητρώο που ομολογεί και διορθώνει εμπνέει περισσότερη εμπιστοσύνη από ένα που μόνο γιορτάζει.",
  consegneSenzaData: "νωρίτερα",
  direzioneEyebrow: "Κατεύθυνση προϊόντος",
  direzioneTitolo: "Τι ακολουθεί",
  direzioneTesto: "Αντιμετωπίζουμε αυτά τα μπλοκ σε επαληθεύσιμα στάδια, δίνοντας προτεραιότητα σε ποιότητα, ασφάλεια, προσβασιμότητα και συνεπή εμπειρία.",
  ticketEyebrow: "Από τα tickets σας",
  ticketTitolo: "Ζητήθηκε από την κοινότητα",
  ticketTesto: "Τα δημοσιευμένα αιτήματα ξαναγράφονται και συντηρούνται πριν εμφανιστούν εδώ. Δείχνουμε το περιεχόμενο της πρότασης, ποτέ ποιος την έστειλε.",
  piede: "Η Immaginia είναι σε ανοιχτή beta. Τα τεχνικά audits, τα προσωπικά δεδομένα, οι εσωτερικές οικονομικές πληροφορίες και οι λεπτομέρειες ασφαλείας μένουν έξω από τον δημόσιο χάρτη.",
  disponibile: [
    "Πολυσέλιδος οπτικός επεξεργαστής με κείμενα, εικόνες, σχήματα, στρώσεις, στοίχιση, ιστορικό και αντιγραφή μεταξύ έργων",
    "Μορφές για social, εκτύπωση, παρουσιάσεις, έγγραφα, web heroes και συντονισμένες καμπάνιες",
    "Εξαγωγή σε PNG, JPG, WebP, PDF, SVG, PPTX και JSON έργου",
    "Υποβοηθούμενη δημιουργία εικόνων και έργων, με retouch και εργαλεία ποιοτικού ελέγχου",
    "Brand Kit, παλέτες, γραμματοσειρές, πρότυπα, φάκελοι, αγαπημένα και προσωπική βιβλιοθήκη",
    "Γραφήματα, πίνακες, QR και barcode, διαγράμματα και μαζική δημιουργία από δεδομένα",
    "Τοπικό Video Studio με χρονογραμμή, κείμενο, μουσική, φίλτρα, ταχύτητα και μεταβάσεις",
    "Πίνακες, σχόλια, αναθεωρήσεις, εκδόσεις και προστατευμένοι σύνδεσμοι για συνεργασία",
    "Γκαλερί, portfolio, προφίλ, δομημένη κριτική και εργαλεία ανακάλυψης",
    "Εγκαταστάσιμο PWA, κινητή διασύνδεση, σκούρο θέμα και πολυγλωσσική υποστήριξη",
    "Κοινοποίηση έργου στο WhatsApp με έτοιμο σύνδεσμο αναθεώρησης, απευθείας από το μενού Κοινοποίηση",
    "QR κώδικας έργου ορατός από το μενού Κοινοποίηση, με προαιρετική λήψη PNG",
    "Ονόματα στρώσεων ορατά στο πάνελ στρώσεων, με προσαρμοσμένη μετονομασία",
    "Ομαδοποίηση και αποομαδοποίηση απευθείας από το πάνελ στρώσεων",
    "Κατάσταση αποθήκευσης με μια ματιά: αποθηκεύτηκε, αποθηκεύεται ή απέτυχε, με επανάληψη ενός κλικ",
  ],
  inCorso: [
    "Video Studio: χρονογραμμή πολλαπλών κομματιών, εισαγωγή ήχου, αυτόματα reels και απευθείας δημοσίευση στα social",
    "Ένα σαφές σημείο εισόδου AI στον επεξεργαστή, με ρητά πινέλα retouch — προσθήκη, αφαίρεση, επαναχρωματισμός",
    "Magic Start και καμβάς AI: από κενή σελίδα σε πρώτη πρόταση από πραγματικά, επεξεργάσιμα layers — επιβεβαιώνετε πάντα εσείς",
    "Επαληθεύσιμη ποιότητα για 3D renders, μετρημένη σε σταθερή συλλογή σκηνών",
    "Ενιαία δημιουργική βιβλιοθήκη: μωσαϊκά, γραφήματα που ξανανοίγουν και επεξεργάζονται, κινούμενα εικονίδια επαληθευμένης προέλευσης",
    "Αναπτυσσόμενοι κατάλογοι προτύπων: επιμελημένες συλλογές, πλουσιότερος κατάλογος Planner και πρότυπα κοινότητας με επώνυμους συντελεστές",
    "Επαναχρησιμοποιήσιμα στυλ με αλυσίδα αναφοράς και συλλογές μνήμης ιδιωτικές εξ ορισμού",
    "Εξυπνότερη εισαγωγή: το κείμενο PSD παραμένει κείμενο, οι διαφάνειες επιστρέφουν επεξεργάσιμες",
    "Φροντίδα διεπαφής παντού: πιο ελαφρύ dashboard, πιο τακτοποιημένα panels",
    "Ομιλία σε κάθε γλώσσα που υποσχέται η αρχική σελίδα, χωρίς διαρροή αγγλικών",
    "Μια κοινότητα που ανταποδίδει: αισθητές ανταμοιβές, προστατευμένες επαφές μεταξύ δημιουργών και πελατών, feed που εκτιμά ποιότητα και ποικιλία",
    "Εμπορικά μοντέλα AI μέσα στο πρόγραμμα Pro, με όρια fair-use που το κρατούν βιώσιμο",
    "Πραγματικές φωτογραφίες φτάνουν στα ενσωματωμένα πρότυπα: το πρώτο μπήκε, τα επόμενα έρχονται όταν ξανανοίξει το παράθυρο δωρεάν δημιουργίας — το αυστηρό όριο μένει στα 50",
  ],
  prossimi: [
    {
      title: "Η σελίδα της ειλικρίνειας",
      text: "Τι δεν θα χτίσουμε ποτέ — χωρίς διαφημίσεις, χωρίς πώληση των δεδομένων σας, χωρίς παγίδες στην έξοδο — και τι δεν έχουμε χτίσει ακόμα, με την αιτιολογία.",
    },
    {
      title: "Αναφέρετε ό,τι φαίνεται λάθος",
      text: "Κουμπί αναφοράς σε αιτήματα επικοινωνίας και μηνύματα: η συντονιστική παρέμβαση ενεργοποιείται και ο αναφέρων παίρνει απάντηση.",
    },
    {
      title: "Κορνίζες σε στυλ Canva",
      text: "Κάθε κλειστό σχήμα — incluso SVG που φέρνετε — γίνεται κορνίζα προς γέμισμα, και το σύρσιμο φωτογραφίας την κόβει στη θέση της.",
    },
    {
      title: "Πιο κοφτερό upscaling",
      text: "Ανάλυση που ανακατασκευάζει τη λεπτομέρεια αντί να τεντώνει pixels.",
    },
    {
      title: "AI heroes με χωριστές στρώσεις",
      text: "Δημιουργούμενα hero οπτικά όπου τίτλος, υπότιτλος, κουμπί και λογότυπο μένουν επεξεργάσιμα — ποτέ ψημένα στην εικόνα.",
    },
    {
      title: "Σχεδιάστε και τυπώστε 3D κόψεις",
      text: "Σχεδιάστε πρότυπο κοπής και στείλτε το στην εκτύπωση.",
    },
    {
      title: "Σύνταξη και social ημερολόγιο",
      text: "Σχεδιασμός περιεχομένου στον χρόνο, δίπλα στα εργαλεία που το δημιουργούν.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sv
const sv: ContenutiRoadmap = {
  metaTitle: "Öppen färdplan · Immaginia",
  metaDescription: "Vad Immaginia redan gör, vad vi konsoliderar och vad vi bygger härnäst: status, prioriteringar och kommande funktioner.",
  navNovita: "Nyheter",
  navEsplora: "Utforska",
  navBeta: "Prova betan",
  badgePubblicata: "Publicerad build",
  badgeAnteprima: "Lokal förhandsvisning",
  badgeRoadmap: "Färdplan",
  badgeAggiornata: "Uppdaterad",
  dataAggiornamento: "10 september 2026",
  titolo: "En kreativ produkt som blir rikare, enklare och mer tillförlitlig.",
  sottotitolo: "Denna sida visar resultat, prioriteringar och produktens riktning. Den publicerar inte personer, interna ekonomiska data, inloggningsuppgifter, driftincidenter eller konfidentiella infrastrukturdetaljer.",
  revisioneServita: "Serverad revision:",
  verificaProduzione: "Kontrollera produktion",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Tillgängligt nu",
  colonnaCorsoEyebrow: "Prioritet",
  colonnaCorsoTitolo: "Konsolideras",
  consegneEyebrow: "Levererat",
  consegneTitolo: "Levererat, med datum",
  consegneTesto: "Varje rad nedan genereras från samma arbetslogg som driver projektet — aldrig skriven för hand, så denna sida kan inte glida från sanningen. Datum är leveransdatum. Reparationer finns också med: ett register som erkänner och åtgärdar skapar mer förtroende än ett som bara firar.",
  consegneSenzaData: "tidigare",
  direzioneEyebrow: "Produktriktning",
  direzioneTitolo: "Vad som kommer härnäst",
  direzioneTesto: "Vi tar oss an dessa block i verifierbara steg, med företräde för kvalitet, säkerhet, tillgänglighet och en sammanhängande upplevelse.",
  ticketEyebrow: "Från era ärenden",
  ticketTitolo: "Begärt av communityn",
  ticketTesto: "Publicerade förfrågningar skrivs om och modereras innan de visas här. Vi visar förslagets innehåll, aldrig vem som skickade det.",
  piede: "Immaginia är i öppen beta. Tekniska granskningar, personuppgifter, intern ekonomisk information och säkerhetsdetaljer hålls utanför den offentliga färdplanen.",
  disponibile: [
    "Flersidig visuell editor med text, bilder, former, lager, justering, historik och kopiering mellan projekt",
    "Format för social, tryck, presentationer, dokument, webbheroes och samordnade kampanjer",
    "Export till PNG, JPG, WebP, PDF, SVG, PPTX och projekt-JSON",
    "Stödd generering av bilder och projekt, med retusch och kvalitetskontrollverktyg",
    "Brand Kit, paletter, typsnitt, mallar, mappar, favoriter och ett personligt bibliotek",
    "Diagram, tabeller, QR- och streckkoder, scheman och massskapande från data",
    "Lokal videostudio med tidslinje, text, musik, filter, hastighet och övergångar",
    "Bräden, kommentarer, granskningar, versioner och skyddade länkar för samarbete",
    "Galleri, portfölj, profiler, strukturerad kritik och upptäcktsverktyg",
    "Installerbar PWA, mobilgränssnitt, mörkt tema och flerspråkigt stöd",
    "Dela ett projekt på WhatsApp med en färdig granskningslänk, direkt från Dela-menyn",
    "En projektkod visas på skärmen från Dela-menyn, med valfri PNG-nedladdning",
    "Lagernamn synliga i lagerpanelen, med egen namnbyte",
    "Gruppera och avgruppera direkt i lagerpanelen",
    "Sparstatus på en glimt: sparad, sparar eller misslyckades, med försök igen i ett klick",
  ],
  inCorso: [
    "Videostudio: flerspårig tidslinje, audioimport, automatiska reels och direktpublicering i sociala nätverk",
    "En tydlig AI-ingång i editorn, med tydliga retuschpenslar — lägga till, ta bort, byta färg",
    "Magic Start och en AI-canvas: från en tom sida till ett första förslag av verkliga, redigerbara lager — du bekräftar alltid",
    "Verifierbar kvalitet för 3D-renderingar, mätt på en fast samling scener",
    "Ett enhetligt kreativt bibliotek: mosaiker, diagram som öppnas och redigeras igen, animerade ikoner med verifierat ursprung",
    "Växande mallkataloger: kurerade samlingar, en rikare Planner-katalog och communitymallar med namngivna bidragsgivare",
    "Återanvändbara stilar med attributionskedja, och minnessamlingar privata som standard",
    "Smidigare import: PSD-text förblir text, bilder kommer tillbaka redigerbara",
    "Omsorg om gränssnittet överallt: en lättare dashboard, städade paneler",
    "Att tala alla språk som startsidan lovar, utan att engelskan läcker igenom",
    "En community som ger tillbaka: belöningar man känner, skyddade kontakter mellan skapare och kunder, ett flöde som värdesätter kvalitet och variation",
    "Kommersiella AI-modeller i Pro-planen, med fair-use-gränser som håller det hållbart",
    "Riktiga foton landar i de inbyggda mallarna: den första är på plats, de nästa kommer när fönstret för gratis generering öppnar igen — det hårda taket står kvar på 50",
  ],
  prossimi: [
    {
      title: "Ärlighetens sida",
      text: "Vad vi aldrig kommer att bygga — inga annonser, ingen försäljning av din data, inga fällor vid uppsägning — och vad vi ännu inte byggt, med anledningen.",
    },
    {
      title: "Anmäl det som känns fel",
      text: "En anmälningsknapp på kontaktbegäranden och meddelanden: moderering griper in, och den som anmälde får svar.",
    },
    {
      title: "Ramfiler à la Canva",
      text: "Varje sluten form — även en SVG du tar med — blir en ram du kan fylla, och drar du ett foto dit klipps det på plats.",
    },
    {
      title: "Skarpare uppskalning",
      text: "Uppskalning som återskapar detalj istället för att tänja pixlar.",
    },
    {
      title: "AI-heroer med separata lager",
      text: "Genererade hero-visuals där titel, underrubrik, knapp och logotyp förblir redigerbara — aldrig inbakade i bilden.",
    },
    {
      title: "Designa och skriv ut 3D-stansar",
      text: "Designa en stansmall och skicka den till trycket.",
    },
    {
      title: "Redaktionell och social kalender",
      text: "Planera innehåll över tid, bredvid verktygen som skapar det.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "da" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica da
const da: ContenutiRoadmap = {
  metaTitle: "Offentlig køreplan · Immaginia",
  metaDescription: "Hvad Immaginia allerede gør, hvad vi konsoliderer, og hvad vi bygger herefter: status, prioriteter og kommende funktioner.",
  navNovita: "Nyt",
  navEsplora: "Udforsk",
  navBeta: "Prøv betuen",
  badgePubblicata: "Udgivet build",
  badgeAnteprima: "Lokal forhåndsvisning",
  badgeRoadmap: "Køreplan",
  badgeAggiornata: "Opdateret",
  dataAggiornamento: "10. september 2026",
  titolo: "Et kreativt produkt, der bliver rigere, enklere og mere pålideligt.",
  sottotitolo: "Denne side viser resultater, prioriteter og produktets retning. Den offentliggør ikke personer, interne økonomidata, loginoplysninger, driftshændelser eller fortrolige infrastrukturdetaljer.",
  revisioneServita: "Serveret revision:",
  verificaProduzione: "Tjek produktion",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Tilgængelig nu",
  colonnaCorsoEyebrow: "Prioritet",
  colonnaCorsoTitolo: "Konsolideres",
  consegneEyebrow: "Leveret",
  consegneTitolo: "Leveret, med dato",
  consegneTesto: "Hver linje nedenfor genereres fra det samme arbejdsregister, der driver projektet — aldrig skrevet i hånden, så denne side kan ikke glide fra sandheden. Datoer er leveringsdatoer. Der står også reparationer: et register, der indrømmer og retter, skaber mere tillid end et, der kun fejrer.",
  consegneSenzaData: "tidligere",
  direzioneEyebrow: "Produktretning",
  direzioneTitolo: "Hvad kommer nu",
  direzioneTesto: "Vi tager os af disse blokke i verificerbare trin, med forrang for kvalitet, sikkerhed, tilgængelighed og en ensartet oplevelse.",
  ticketEyebrow: "Fra jeres tickets",
  ticketTitolo: "Ønsket af fællesskabet",
  ticketTesto: "Offentliggjorte ønsker omskrives og modereres, før de vises her. Vi viser forslagets indhold, aldrig hvem der sendte det.",
  piede: "Immaginia er i åben beta. Tekniske audits, persondata, interne økonomiske oplysninger og sikkerhedsdetaljer holdes uden for den offentlige køreplan.",
  disponibile: [
    "Flersidet visuel editor med tekst, billeder, former, lag, justering, historik og kopiering på tværs af projekter",
    "Formater til social, tryk, præsentationer, dokumenter, web-heroes og koordinerede kampagner",
    "Eksport til PNG, JPG, WebP, PDF, SVG, PPTX og projekt-JSON",
    "Assisteret generering af billeder og projekter, med retusche og kvalitetskontrol",
    "Brand Kit, paletter, skrifttyper, skabeloner, mapper, favoritter og et personligt bibliotek",
    "Diagrammer, tabeller, QR- og stregkoder, skemaer og masseoprettelse fra data",
    "Lokalt videostudie med tidslinje, tekst, musik, filtre, hastighed og overgange",
    "Brædder, kommentarer, gennemsyn, versioner og beskyttede links til samarbejde",
    "Galleri, portefølje, profiler, struktureret kritik og opdagelsesværktøjer",
    "Installerbar PWA, mobilgrænseflade, mørkt tema og flersproget support",
    "Del et projekt på WhatsApp med en klar gennemsynslink, direkte fra Del-menuen",
    "En QR-kode for projektet vist på skærmen fra Del-menuen, med valgfri PNG-download",
    "Lagenavne synlige i lagpanelet, med egen omdøbning",
    "Gruppering og opdeling direkte fra lagpanelet",
    "Gemstatus med et blik: gemt, gemmer eller fejlede, med forsøg igen i ét klik",
  ],
  inCorso: [
    "Videostudie: multibanet tidslinje, lydimport, automatiske reels og direkte udgivelse på sociale netværk",
    "Ét klart AI-indgangspunkt i editoren, med tydelige retuschebørster — tilføj, fjern, farv om",
    "Magic Start og et AI-lærred: fra en tom side til et første forslag af ægte, redigerbare lag — det er altid dig, der bekræfter",
    "Verificerbar kvalitet for 3D-renders, målt på en fast samling scener",
    "Et samlet kreativt bibliotek: mosaikker, diagrammer der kan genåbnes og redigeres, animerede ikoner med verificeret oprindelse",
    "Voksende skabelonkataloger: kuraterede samlinger, en rigere Planner-katalog og fællesskabsskabeloner med navngivne bidragydere",
    "Genanvendelige stilar med tilskrivningskæde og hukommelsessamlinger private som standard",
    "Klogere import: PSD-tekst forbliver tekst, slides kommer tilbage redigerbare",
    "Pleje af grænsefladen over det hele: et lettere dashboard, ryddeligere paneler",
    "At tale alle sprog, forsiden lover, uden at engelsk siver igennem",
    "Et fællesskab der giver tilbage: belønninger man kan mærke, beskyttede kontakter mellem skabere og kunder, et feed der værdsætter kvalitet og mangfoldighed",
    "Kommercielle AI-modeller i Pro-planen, med fair-use-grænser der holder det bæredygtigt",
    "Ægte fotos lander i de indbyggede skabeloner: det første er inde, de næste kommer, når vinduet for gratis generering åbner igen — det hårde loft forbliver 50",
  ],
  prossimi: [
    {
      title: "Ærlighedens side",
      text: "Hvad vi aldrig vil bygge — ingen reklamer, intet salg af dine data, ingen fælder ved opsigelse — og hvad vi endnu ikke har bygget, med begrundelsen.",
    },
    {
      title: "Rapportér det, der føles forkert",
      text: "En rapportknap på kontaktanmodninger og beskeder: moderering griber ind, og den anmeldende hører tilbage.",
    },
    {
      title: "Rammer à la Canva",
      text: "Enhver lukket form — også en SVG du bringer med — bliver en ramme du kan fylde, og at trække et foto hen over klipper det på stedet.",
    },
    {
      title: "Skarpere opskalering",
      text: "Opskalering, der rekonstruerer detaljen i stedet for at strække pixels.",
    },
    {
      title: "AI-heroer med adskilte lag",
      text: "Genererede hero-visuals, hvor titel, undertekst, knap og logo forbliver redigerbare — aldrig bagt ind i billedet.",
    },
    {
      title: "Design og print 3D-stans",
      text: "Design et stanseskabelon og send det til tryk.",
    },
    {
      title: "Redaktionel og social kalender",
      text: "Planlæg indhold over tid, ved siden af værktøjerne, der skaber det.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "no" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica no
const no: ContenutiRoadmap = {
  metaTitle: "Offentlig veikart · Immaginia",
  metaDescription: "Hva Immaginia allerede gjør, hva vi konsoliderer og hva vi bygger videre: status, prioriteringer og kommende funksjoner.",
  navNovita: "Nyheter",
  navEsplora: "Utforsk",
  navBeta: "Prøv betautgaven",
  badgePubblicata: "Publisert build",
  badgeAnteprima: "Lokal forhåndsvisning",
  badgeRoadmap: "Veikart",
  badgeAggiornata: "Oppdatert",
  dataAggiornamento: "10. september 2026",
  titolo: "Et kreativt produkt som blir rikere, enklere og mer pålitelig.",
  sottotitolo: "Denne siden viser resultater, prioriteringer og produktets retning. Den publiserer ikke personer, interne finansielle data, påloggingsdetaljer, driftshendelser eller konfidensielle infrastrukturdetaljer.",
  revisioneServita: "Servert revisjon:",
  verificaProduzione: "Sjekk produksjon",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Tilgjengelig nå",
  colonnaCorsoEyebrow: "Prioritet",
  colonnaCorsoTitolo: "Under konsolidering",
  consegneEyebrow: "Levert",
  consegneTitolo: "Levert, med dato",
  consegneTesto: "Hver linje nedenfor genereres fra den samme arbeidsloggen som driver prosjektet — aldri skrevet for hånd, så denne siden kan ikke gli fra sannheten. Datoer er leveringsdatoer. Reparasjoner står også der: et register som innrømmer og retter, bygger mer tillit enn et som bare feirer.",
  consegneSenzaData: "tidligere",
  direzioneEyebrow: "Produktretning",
  direzioneTitolo: "Hva som kommer",
  direzioneTesto: "Vi tar tak i disse blokkene i verifiserbare trinn, med forrang for kvalitet, sikkerhet, tilgjengelighet og en sammenhengende opplevelse.",
  ticketEyebrow: "Fra deres henvendelser",
  ticketTitolo: "Ønsket av fellesskapet",
  ticketTesto: "Publiserte ønsker skrives om og modelleres før de vises her. Vi viser innholdet i forslaget, aldri hvem som sendte det.",
  piede: "Immaginia er i åpen beta. Tekniske revisjoner, persondata, intern finansiell informasjon og sikkerhetsdetaljer holdes utenfor det offentlige veikartet.",
  disponibile: [
    "Flersidig visuell editor med tekst, bilder, former, lag, justering, historikk og kopiering mellom prosjekter",
    "Formater for sosiale medier, trykk, presentasjoner, dokumenter, web-heroes og koordinerte kampanjer",
    "Eksport til PNG, JPG, WebP, PDF, SVG, PPTX og prosjekt-JSON",
    "Assistert generering av bilder og prosjekter, med retusj og kvalitetskontrollverktøy",
    "Brand Kit, paletter, fonter, maler, mapper, favoritter og et personlig bibliotek",
    "Diagrammer, tabeller, QR- og strekkoder, diagrammer og masseoppretting fra data",
    "Lokal videostudio med tidslinje, tekst, musikk, filtre, hastighet og overganger",
    "Tavler, kommentarer, gjennomganger, versjoner og beskyttede lenker for samarbeid",
    "Galleri, portefølje, profiler, strukturert kritikk og oppdagelsesverktøy",
    "Installerbar PWA, mobilgrensesnitt, mørkt tema og flerspråklig støtte",
    "Dele et prosjekt på WhatsApp med en klar gjennomgangslenke, rett fra Del-menyen",
    "En QR-kode for prosjektet vist i Del-menyen, med valgfri PNG-nedlasting",
    "Lagenavn synlige i lagpanelet, med egen omdøping",
    "Gruppering og oppheving rett fra lagpanelet",
    "Lagrestatus med et blikk: lagret, lagrer eller feilet, med nytt forsøk i ett klikk",
  ],
  inCorso: [
    "Videostudio: flersporet tidslinje, lydimport, automatiske reels og direktpublisering på sosiale nettverk",
    "Ett tydelig AI-inngangspunkt i editoren, med tydelige retusjpensler — legge til, fjerne, farge på nytt",
    "Magic Start og et AI-lerret: fra en tom side til et første forslag av ekte, redigerbare lag — det er alltid du som bekrefter",
    "Verifiserbar kvalitet for 3D-renders, målt på en fast samling scener",
    "Et samlet kreativt bibliotek: mosaikker, diagrammer som kan åpnes og redigeres på nytt, animerte ikoner med verifisert opphav",
    "Voksende malkataloger: kurerte samlinger, en rikere Planner-katalog og fellesskapsmaler med navngitte bidragsytere",
    "Gjenbrukbare stiler med tilskrivningskjede og minnesamlinger private som standard",
    "Smartere import: PSD-tekst forblir tekst, lysbilder kommer tilbake redigerbare",
    "Omsorg for grensesnittet overalt: et lettere dashbord, ryddigere paneler",
    "Å tale alle språk forsiden lover, uten at engelsk lekker gjennom",
    "Et fellesskap som gir tilbake: merkbare belønninger, beskyttede kontakter mellom skapere og kunder, en feed som verdsetter kvalitet og mangfold",
    "Kommersielle AI-modeller i Pro-planen, med fair-use-grenser som holder det bærekraftig",
    "Ekte bilder lander i de innebygde malene: den første er inne, de neste kommer når vinduet for gratis generering åpner igjen — det harde taket står seg på 50",
  ],
  prossimi: [
    {
      title: "Ærlighetssiden",
      text: "Hva vi aldri vil bygge — ingen annonser, intet salg av dataene dine, ingen fellen ved oppsigelse — og hva vi ennå ikke har bygget, med begrunnelsen.",
    },
    {
      title: "Rapporter det som føles galt",
      text: "En rapporteringsknapp på kontaktforespørsler og meldinger: moderasjon griper inn, og den som meldte fra hører tilbake.",
    },
    {
      title: "Rammer à la Canva",
      text: "Enhver lukket form — også en SVG du tar med — blir en ramme du kan fylle, og å dra et bilde dit klipper det på stedet.",
    },
    {
      title: "Skarpere oppskalering",
      text: "Oppskalering som rekonstruerer detalj i stedet for å strekke piksler.",
    },
    {
      title: "AI-heroer med separate lag",
      text: "Genererte hero-visualer der tittel, undertittel, knapp og logo forblir redigerbare — aldri bakt inn i bildet.",
    },
    {
      title: "Design og print 3D-stans",
      text: "Design en stansmal og send den til trykk.",
    },
    {
      title: "Redaksjonell og sosial kalender",
      text: "Planlegge innhold over tid, ved siden av verktøyene som skaper det.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fi" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fi
const fi: ContenutiRoadmap = {
  metaTitle: "Julkinen tiekartta · Immaginia",
  metaDescription: "Mitä Immaginia jo tekee, mitä vahvistamme ja mitä rakennetaan seuraavaksi: tilanne, prioriteetit ja tulevat ominaisuudet.",
  navNovita: "Uutta",
  navEsplora: "Selaa",
  navBeta: "Kokeile beta-versiota",
  badgePubblicata: "Julkaistu versio",
  badgeAnteprima: "Paikallinen esikatselu",
  badgeRoadmap: "Tiekartta",
  badgeAggiornata: "Päivitetty",
  dataAggiornamento: "10. syyskuuta 2026",
  titolo: "Luova tuote, josta tulee rikkaampi, yksinkertaisempi ja luotettavampi.",
  sottotitolo: "Tämä sivu näyttää tulokset, prioriteetit ja tuotteen suunnan. Se ei julkaise henkilöitä, sisäisiä taloustietoja, tunnisteita, toimintahäiriöitä tai luottamuksellisia infrastruktuurin yksityiskohtia.",
  revisioneServita: "Näkyvä revisio:",
  verificaProduzione: "Tarkista tuotannossa",
  colonnaLiveEyebrow: "Suora",
  colonnaLiveTitolo: "Saatavilla nyt",
  colonnaCorsoEyebrow: "Prioriteetti",
  colonnaCorsoTitolo: "Vahvistetaan",
  consegneEyebrow: "Toimitettu",
  consegneTitolo: "Toimitettu, päiväyksellä",
  consegneTesto: "Jokainen rivi alla syntyy samasta työlokista, joka ohjaa projektia — ei koskaan kirjoitettuna käsin, joten tämä sivu ei voi loitota totuudesta. Päivämäärät ovat toimituspäiviä. Myös korjaukset listataan: rekisteri, joka myöntää ja korjaa, rakentaa enemmän luottamusta kuin pelkkä juhlinta.",
  consegneSenzaData: "aiemmin",
  direzioneEyebrow: "Tuotteen suunta",
  direzioneTitolo: "Seuraavaksi",
  direzioneTesto: "Käsittelemme nämä osiot tarkistettavin vaihein, asettaen etusijalle laadun, turvallisuuden, saavutettavuuden ja yhtenäisen kokemuksen.",
  ticketEyebrow: "Vikapyyynnöistäsi",
  ticketTitolo: "Yhteisön pyytämä",
  ticketTesto: "Julkaistut pyynnöt kirjoitetaan uudelleen ja moderoidaan ennen kuin ne näkyvät tässä. Näytämme ehdotuksen sisällön, emme koskaan lähettäjää.",
  piede: "Immaginia on avoimessa betassa. Tekniset auditoinnit, henkilötiedot, sisäiset taloustiedot ja turvallisuusyksityiskohdat jäävät pois julkisesta tiekartasta.",
  disponibile: [
    "Monisivuinen visuaalinen editori tekstillä, kuvilla, muodoilla, tasoilla, tasauksella, historialla ja kopioinnilla projektien välillä",
    "Formaatit someen, painoon, esityksiin, dokumentteihin, web-hero-kuviin ja koordinoituihin kampanjoihin",
    "Vienti PNG-, JPG-, WebP-, PDF-, SVG-, PPTX- ja projektimuotoon",
    "Kuvien ja projektien avustettu luominen, retusoinnilla ja laadunvalvontatyökaluilla",
    "Brand Kit, paletit, fontit, mallit, kansiot, suosikit ja henkilökohtainen kirjasto",
    "Kaaviot, taulukot, QR- ja viivakoodit, kaaviot ja massaluonti datasta",
    "Paikallinen videostudio aikajanalla, tekstillä, musiikilla, suodattimilla, nopeudella ja siirtymillä",
    "Taulut, kommentit, katselmukset, versiot ja suojatut linkit yhteistyöhön",
    "Galleria, portfolio, profiilit, jäsennelty kritiikki ja löytymistyökalut",
    "Asennettava PWA, mobiilikäyttöliittymä, tumma teema ja monikielinen tuki",
    "Projektin jakaminen WhatsAppiin valmiilla katselulinkillä, suoraan Jaa-valikosta",
    "Projektin QR-koodi näkyvissä Jaa-valikosta, valinnaisella PNG-latauksella",
    "Tasojen nimet näkyvissä tasopaneelissa, omalla uudelleennimeämisellä",
    "Ryhmittely ja purku suoraan tasopaneelista",
    "Tallennuksen tila yhdellä silmäyksellä: tallennettu, tallennetaan tai epäonnistui, uudelleenyritys yhdellä klikkauksella",
  ],
  inCorso: [
    "Videostudio: moniraitainen aikajana, äänen tuonti, automaattiset reelit ja suora julkaisu someen",
    "Yksi selkeä tekoälyn sisääntulo editoriin, selkeillä retusointisiveltimillä — lisää, poista, väritä uudelleen",
    "Magic Start ja AI-kangas: tyhjästä sivusta ensimmäiseen ehdotukseen aidosta, muokattavista tasoista — vahvistaa aina käyttäjä",
    "Todennettavissa oleva 3D-renderöinnin laatu, mitattuna kiinteällä kohtauskokoelmalla",
    "Yhtenäinen luova kirjasto: mosaiikit, uudelleen avattavat ja muokattavat kaaviot, animoidut kuvakkeet todennetulla alkuperällä",
    "Kasvavat mallikatalogit: kuratoidut kokoelmat, rikkaampi Planner-katalog ja yhteisömallit nimettyillä tekijöillä",
    "Uudelleenkäytettävät tyylit atribuutioketjulla ja oletuksena yksityiset muistikokoelmat",
    "Älykkäämpi tuonti: PSD-teksti pysyy tekstinä, diat palaavat muokattavina",
    "Käyttöliittymän hoitoa kaikkialla: kevyempi dashboard, siistimmät paneelit",
    "Puhuminen kaikkia niitä kieliä, joita etusivu lupaa, ilman englannin vuotamista",
    "Takaisin antava yhteisö: havaittavia palkintoja, suojatut yhteydet luojien ja asiakkaiden välillä, laaturaa ja monipuolisuutta arvostava syöte",
    "Kaupalliset tekoälymallit Pro-paketissa, reilun käytön rajoilla, jotka pitävät sen kestävänä",
    "Oikeat valokuvat saapuvat sisäänrakennettuihin malleihin: ensimmäinen on paikallaan, seuraavat tulevat, kun ilmainen generointi-ikkuna avautuu uudelleen — kova katto pysyy 50:ssä",
  ],
  prossimi: [
    {
      title: "Rehellisyyden sivu",
      text: "Mitä emme koskaan rakenna — ei mainoksia, ei tietojesi myyntiä, ei ansoja irtisanoutumisessa — ja mitä emme ole vielä rakentaneet, syy kerrottuna.",
    },
    {
      title: "Ilmoita, mikä tuntuu väärältä",
      text: "Ilmoituspainike yhteyspyynnöissä ja viesteissä: moderointi puuttuu asiaan, ja ilmoittaja saa vastauksen.",
    },
    {
      title: "Kehykset Canvan tapaan",
      text: "Jokainen suljettu muoto — mukaan lukien tuomasi SVG — muuttuu täytettäväksi kehykseksi, ja kuvan raahaus sinne leikkaa sen paikalleen.",
    },
    {
      title: "Terävämpi skaalaus",
      text: "Skaalaus, joka rakentaa yksityiskohdat uudelleen pikseleitä venyttämättä.",
    },
    {
      title: "Tekoälyheroit erillisillä tasoilla",
      text: "Luodut hero-visualsit, joissa otsikko, alaotsikko, painike ja logo pysyvät muokattavina — ei koskaan poltettu kuvaan.",
    },
    {
      title: "Suunnittele ja tulosta 3D-leikkaukset",
      text: "Suunnittele leikkauspohja ja vie se painoon.",
    },
    {
      title: "Toimituksellinen ja somekalenteri",
      text: "Sisällön suunnittelu ajan yli, niiden työkalujen vieressä, joilla sitä luodaan.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "cs" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica cs
const cs: ContenutiRoadmap = {
  metaTitle: "Veřejná roadmapa · Immaginia",
  metaDescription: "Co Immaginia už umí, co upevňujeme a co postavíme příště: stav, priority a nadcházející funkce.",
  navNovita: "Novinky",
  navEsplora: "Prozkoumat",
  navBeta: "Vyzkoušet betu",
  badgePubblicata: "Publikovaná verze",
  badgeAnteprima: "Místní náhled",
  badgeRoadmap: "Roadmapa",
  badgeAggiornata: "Aktualizováno",
  dataAggiornamento: "10. září 2026",
  titolo: "Tvořivý produkt bohatší, jednodušší a spolehlivější.",
  sottotitolo: "Tato stránka ukazuje výsledky, priority a směr produktu. Nezveřejňuje osoby, interní finanční údaje, hesla, provozní incidenty ani důvěrné detaily infrastruktury.",
  revisioneServita: "Zobrazená revize:",
  verificaProduzione: "Ověřit na produkci",
  colonnaLiveEyebrow: "Živě",
  colonnaLiveTitolo: "K dispozici hned",
  colonnaCorsoEyebrow: "Priorita",
  colonnaCorsoTitolo: "Probíhá upevňování",
  consegneEyebrow: "Dodáno",
  consegneTitolo: "Dodáno, s datem",
  consegneTesto: "Každý řádek níže vzniká ze stejného pracovního registru, který řídí projekt — nikdy psaného rukou, takže tahle stránka nemůže sklouznout od pravdy. Data jsou data dodání. Jsou tu i opravy: rejstřík, který přiznává a spravuje, buduje víc důvěry než ten, jenž jen slaví.",
  consegneSenzaData: "dříve",
  direzioneEyebrow: "Směr produktu",
  direzioneTitolo: "Co bude dál",
  direzioneTesto: "Tyto bloky řešíme ověřitelnými kroky, s předností pro kvalitu, bezpečnost, přístupnost a soudržný zážitek.",
  ticketEyebrow: "Z vašich ticketů",
  ticketTitolo: "Vyžádáno komunitou",
  ticketTesto: "Publikované žádosti se před zobrazením přepisují a moderují. Ukazujeme obsah návrhu, nikdy toho, kdo ho poslal.",
  piede: "Immaginia je v otevřené betě. Technické audity, osobní údaje, interní finanční informace a bezpečnostní detaily zůstávají mimo veřejnou roadmapu.",
  disponibile: [
    "Vícestránkový vizuální editor s texty, obrázky, tvary, vrstvami, zarovnáním, historií a kopírováním mezi projekty",
    "Formáty pro sociální sítě, tisk, prezentace, dokumenty, webové titulky a koordinované kampaně",
    "Export do PNG, JPG, WebP, PDF, SVG, PPTX a JSON projektu",
    "Podporované generování obrázků a projektů, s retuší a nástroji kontroly kvality",
    "Brand Kit, palety, písma, šablony, složky, oblíbené a osobní knihovna",
    "Grafy, tabulky, QR a čárové kódy, diagramy a hromadné vytváření z dat",
    "Místní video studio s časovou osou, textem, hudbou, filtry, rychlostí a přechody",
    "Tabule, komentáře, revize, verze a chráněné odkazy pro spolupráci",
    "Galerie, portfolio, profily, strukturovaná kritika a nástroje objevování",
    "Instalovatelná PWA, mobilní rozhraní, tmavý motiv a vícejazyčná podpora",
    "Sdílení projektu na WhatsApp s hotovým odkazem k revizi, přímo z menu Sdílet",
    "QR kód projektu zobrazený v menu Sdílet, s volitelným stažením PNG",
    "Názvy vrstev viditelné v panelu vrstev, s vlastním přejmenováním",
    "Seskupování a rozdělování přímo z panelu vrstev",
    "Stav ukládání na první pohled: uloženo, ukládá se nebo selhalo, s opakováním na jedno kliknutí",
  ],
  inCorso: [
    "Video Studio: vícedrážková časová osa, import zvuku, automatické reely a přímé publikování na sociální sítě",
    "Jeden jasný vstup pro AI v editoru, s výraznými štětci retuše — přidat, odebrat, přebarvit",
    "Magic Start a AI plátno: z prázdné stránky k prvnímu návrhu z opravdových, upravitelných vrstev — potvrzujete vždy vy",
    "Ověřitelná kvalita 3D renderů, měřená na pevné sbírce scén",
    "Sjednocená tvořivá knihovna: mozaiky, grafy znovu otevřítelné a upravitelné, animované ikony s ověřeným původem",
    "Rostoucí katalogy šablon: kurátorované sbírky, bohatší katalog Planner a komunitní šablony se jménem přispěvatelů",
    "Znovu použitelné styly s řetězem připisování a paměťové sbírky soukromé od základu",
    "Chytřejší import: text PSD zůstává textem, snímky se vracejí upravitelné",
    "Péče o rozhraní všude: lehčí dashboard, uklizenější panely",
    "Mluvit všemi jazyky, které slibuje domovská stránka, bez prosakování angličtiny",
    "Komunita, která odevzdává: odměny, které cítíte, chráněné kontakty mezi tvůrci a klienty, feed oceňující kvalitu a rozmanitost",
    "Komerční AI modely v plánu Pro, s limity fair-use, které to udržují udržitelné",
    "Skutečné fotky přistávají v zabudovaných šablonách: první je uvnitř, další přijdou, jakmile se znovu otevře okno bezplatné generace — tvrdý strop zůstává 50",
  ],
  prossimi: [
    {
      title: "Stránka poctivosti",
      text: "Co nikdy nevybudujeme — žádné reklamy, žádný prodej vašich dat, žádné pasti při odchodu — a co jsme ještě nevybudovali, s uvedením důvodu.",
    },
    {
      title: "Nahlaste, co působí špatně",
      text: "Tlačítko hlášení u kontaktů a zpráv: moderace zasáhne a hlásícímu se vrátí odpověď.",
    },
    {
      title: "Rámce jako v Canvě",
      text: "Každý uzavřený tvar — včetně SVG, které přinesete — se stane vyplnitelným rámem a přetažení fotky ji na místě ořízne.",
    },
    {
      title: "Ostrější zvětšování",
      text: "Zvětšování, které rekonstruuje detail místo roztahování pixelů.",
    },
    {
      title: "AI titulky s oddělenými vrstvami",
      text: "Generované hero vizuály, kde titulek, podtitulek, tlačítko a logo zůstávají upravitelné — nikdy zapečené v obrázku.",
    },
    {
      title: "Navrhněte a vytiskněte 3D vyřezávání",
      text: "Navrhněte šablonu vyřezávání a pošlete ji do tisku.",
    },
    {
      title: "Redakční a sociální kalendář",
      text: "Plánování obsahu v čase, vedle nástrojů, které ho tvoří.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sk
const sk: ContenutiRoadmap = {
  metaTitle: "Verejná roadmapa · Immaginia",
  metaDescription: "Čo Immaginia už vie, čo upevňujeme a čo postavíme nabudúce: stav, priority a nadchádzajúce funkcie.",
  navNovita: "Novinky",
  navEsplora: "Preskúmať",
  navBeta: "Vyskúšať betu",
  badgePubblicata: "Publikovaná verzia",
  badgeAnteprima: "Miestny náhľad",
  badgeRoadmap: "Roadmapa",
  badgeAggiornata: "Aktualizované",
  dataAggiornamento: "10. septembra 2026",
  titolo: "Tvorivý produkt bohatší, jednoduchší a spoľahlivejší.",
  sottotitolo: "Táto stránka ukazuje výsledky, priority a smer produktu. Nezverejňuje osoby, interné finančné údaje, heslá, prevádzkové incidenty ani dôverné detaily infraštruktúry.",
  revisioneServita: "Zobrazená revízia:",
  verificaProduzione: "Skontrolovať na produkcii",
  colonnaLiveEyebrow: "Naživo",
  colonnaLiveTitolo: "K dispozícii hneď",
  colonnaCorsoEyebrow: "Priorita",
  colonnaCorsoTitolo: "Prebieha upevňovanie",
  consegneEyebrow: "Dodané",
  consegneTitolo: "Dodané, s dátumom",
  consegneTesto: "Každý riadok nižšie vzniká z toho istého pracovného registra, ktorý vedie projekt — nikdy písaného rukou, takže táto stránka nemôže skĺznuť od pravdy. Dátumy sú dátumy dodania. Sú tam aj opravy: register, ktorý prizná a opraví, buduje viac dôvery ako ten, čo iba slávi.",
  consegneSenzaData: "skôr",
  direzioneEyebrow: "Smer produktu",
  direzioneTitolo: "Čo bude ďalej",
  direzioneTesto: "Tieto bloky riešime overiteľnými krokmi, s prednosťou pre kvalitu, bezpečnosť, prístupnosť a súdržný zážitok.",
  ticketEyebrow: "Z vašich ticketov",
  ticketTitolo: "Vyžiadané komunitou",
  ticketTesto: "Publikované žiadosti sa pred zobrazením prepisujú a moderujú. Ukazujeme obsah návrhu, nikdy toho, kto ho poslal.",
  piede: "Immaginia je v otvorenej bete. Technické audity, osobné údaje, interné finančné informácie a bezpečnostné detaily zostávajú mimo verejnej roadmapy.",
  disponibile: [
    "Viacstránkový vizuálny editor s textami, obrázkami, tvarmi, vrstvami, zarovnaním, históriou a kopírovaním medzi projektmi",
    "Formáty pre sociálne siete, tlač, prezentácie, dokumenty, web titulky a koordinované kampane",
    "Export do PNG, JPG, WebP, PDF, SVG, PPTX a JSON projektu",
    "Podporované generovanie obrázkov a projektov, s retušou a nástrojmi kontroly kvality",
    "Brand Kit, palety, písma, šablóny, priečinky, obľúbené a osobná knižnica",
    "Grafy, tabuľky, QR a čiarové kódy, diagramy a hromadné vytváranie z dát",
    "Lokálne video štúdio s časovou osou, textom, hudbou, filtrami, rýchlosťou a prechodmi",
    "Tabule, komentáre, revízie, verzie a chránené odkazy na spoluprácu",
    "Galéria, portfólio, profily, štruktúrovaná kritika a nástroje objavovania",
    "Inštalovateľná PWA, mobilné rozhranie, tmavý motív a viacjazyčná podpora",
    "Zdieľanie projektu na WhatsApp s hotovým odkazom na revíziu, priamo z menu Zdieľať",
    "QR kód projektu zobrazený v menu Zdieľať, s voliteľným stiahnutím PNG",
    "Názvy vrstiev viditeľné v paneli vrstiev, s vlastným premenovaním",
    "Zoskupovanie a rozskupovanie priamo z panelu vrstiev",
    "Stav ukladania na prvý pohľad: uložené, ukladá sa alebo zlyhalo, s opakovaním na jedno kliknutie",
  ],
  inCorso: [
    "Video Studio: viacstopová časová osa, import zvuku, automatické reely a priame publikovanie na sociálne siete",
    "Jasný vstup pre AI v editore, s výraznými štetcami retuše — pridať, odobrať, prefarbiť",
    "Magic Start a AI plátno: z prázdnej stránky k prvej ponuke z pravých, upraviteľných vrstiev — potvrdzujete vždy vy",
    "Overiteľná kvalita 3D renderov, meraná na pevnej zbierke scén",
    "Zjednotená tvorivá knižnica: mozaiky, grafy znovu otvárateľné a upraviteľné, animované ikony s overeným pôvodom",
    "Rastúce katalógy šablón: kurátorované zbierky, bohatší katalog Planner a komunitné šablóny s menami prispievateľov",
    "Znova použiteľné štýly s reťazom pripisovania a pamäťové zbierky súkromné od základu",
    "Chytrejší import: text PSD ostáva textom, snímky sa vracajú upraviteľné",
    "Starostlivosť o rozhranie všade: ľahší dashboard, upratané panely",
    "Hovoriť všetkými jazykmi, ktoré sľubuje domovská stránka, bez presakovania angličtiny",
    "Komunita, ktorá odovdáva: odmeny, ktoré cítiť, chránené kontakty medzi tvorcami a klientmi, feed oceňujúci kvalitu a rozmanitosť",
    "Komerčné AI modely v pláne Pro, s limitmi fair-use, ktoré to udržujú udržateľné",
    "Skutočné fotky pristávajú v zabudovaných šablónach: prvá je vnútri, ďalšie prídu, keď sa znovu otvorí okno bezplatnej generácie — tvrdý strop zostáva 50",
  ],
  prossimi: [
    {
      title: "Stránka poctivosti",
      text: "Čo nikdy nevybudujeme — žiadne reklamy, žiadny predaj vašich dát, žiadne pasce pri odchode — a čo sme ešte nevybudovali, s uvedením dôvodu.",
    },
    {
      title: "Nahláste, čo pôsobí zle",
      text: "Tlačidlo hlásenia pri kontaktách a správach: moderácia zasiahne a hlásiacemu sa vráti odpoveď.",
    },
    {
      title: "Rámce po canvašsky",
      text: "Každý uzavretý tvar — vrátane SVG, ktoré prinesiete — sa stane vyplniteľným rámom a pretiahnutie fotky ju na mieste oreže.",
    },
    {
      title: "Ostrejšie zväčšovanie",
      text: "Zväčšovanie, ktoré rekonštruuje detail namiesto naťahovania pixelov.",
    },
    {
      title: "AI titulky s oddelenými vrstvami",
      text: "Generované hero vizuály, kde titulok, podtitulok, tlačidlo a logo zostávajú upraviteľné — nikdy zapékané v obrázku.",
    },
    {
      title: "Navrhnite a vytlačte 3D výrezy",
      text: "Navrhnite šablónu výrezu a pošlite ju do tlače.",
    },
    {
      title: "Redakčný a sociálny kalendár",
      text: "Plánovanie obsahu v čase, vedľa nástrojov, ktoré ho tvoria.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hu
const hu: ContenutiRoadmap = {
  metaTitle: "Nyilvános ütemterv · Immaginia",
  metaDescription: "Mit tud már az Immaginia, mit erősítünk meg és mit építünk utána: állapot, prioritások és közelgő funkciók.",
  navNovita: "Újdonságok",
  navEsplora: "Felfedezés",
  navBeta: "Próbálja ki a betát",
  badgePubblicata: "Közzétett build",
  badgeAnteprima: "Helyi előnézet",
  badgeRoadmap: "Ütemterv",
  badgeAggiornata: "Frissítve",
  dataAggiornamento: "2026. szeptember 10.",
  titolo: "Egy kreatív termék, ami gazdagabb, egyszerűbb és megbízhatóbb lesz.",
  sottotitolo: "Ez az oldal eredményeket, prioritásokat és a termék irányát mutatja be. Nem tesz közzé személyeket, belső pénzügyi adatokat, hozzáférési kulcsokat, üzemeltetési incidenseket vagy bizalmas infrastruktúra-részleteket.",
  revisioneServita: "Kiszolgált revízió:",
  verificaProduzione: "Ellenőrzés élesben",
  colonnaLiveEyebrow: "Élő",
  colonnaLiveTitolo: "Már elérhető",
  colonnaCorsoEyebrow: "Prioritás",
  colonnaCorsoTitolo: "Konszolidálás alatt",
  consegneEyebrow: "Kiszállítva",
  consegneTitolo: "Kiszállítva, dátummal",
  consegneTesto: "Az alábbi minden sor ugyanabból a munkanaplóból készül, amely a projektet vezeti — sosem kézzel írva, így ez az oldal nem térhet el az igazságtól. A dátumok átadási dátumok. A javítások is szerepelnek: az a nyilvántartás, amely bevallja és javít, több bizalmat épít, mint amelyik csak ünnepel.",
  consegneSenzaData: "korábban",
  direzioneEyebrow: "Termékirány",
  direzioneTitolo: "Mi jön ezután",
  direzioneTesto: "Ezeket a blokkokat ellenőrizhető lépésekben vágunk bele, a minőséget, a biztonságot, az akadálymentességet és az egységes élményt helyezve előtérbe.",
  ticketEyebrow: "A tiényi jegyekből",
  ticketTitolo: "A közösség kérte",
  ticketTesto: "A közzétett kéréseket itt megjelenés előtt átírjuk és moderáljuk. A javaslat tartalmát mutatjuk, sosem azt, hogy ki küldte.",
  piede: "Az Immaginia nyílt betában van. Technikai auditok, személyes adatok, belső pénzügyi információk és biztonsági részletek maradnak a nyilvános ütemterven kívül.",
  disponibile: [
    "Többoldalas vizuális szerkesztő szöveggel, képekkel, alakzatokkal, rétegekkel, igazítással, előzményekkel és projektek közti másolással",
    "Formátumok közösségi médiára, nyomtatásra, prezentációkra, dokumentumokra, web-herókra és koordinált kampányokra",
    "Export PNG, JPG, WebP, PDF, SVG, PPTX és projekt-JSON formátumba",
    "Képek és projektek támogatott generálása, retusálási és minőség-ellenőrző eszközökkel",
    "Brand Kit, paletták, betűtípusok, sablonok, mappák, kedvencek és személyes könyvtár",
    "Diagramok, táblázatok, QR- és vonalkódok, vázlatok és tömeges létrehozás adatokból",
    "Helyi videóstúdió idővonallal, szöveggel, zenével, szűrőkkel, sebességgel és átmenetekkel",
    "Táblák, hozzászólások, átvizsgálások, verziók és védett linkek az együttműködéshez",
    "Galéria, portfólió, profilok, strukturált kritika és felfedező eszközök",
    "Telepíthető PWA, mobilos felület, sötét téma és többnyelvű támogatás",
    "Projekt megosztása WhatsAppon kész átnézési linkkel, egyenesen a Megosztás menüből",
    "Projekt QR-kód a Megosztás menüben látható, opcionális PNG-letöltéssel",
    "Rétegnevek láthatóak a Rétegek panelen, saját átnevezéssel",
    "Csoportosítás és szétválasztás egyenesen a Rétegek panelről",
    "Mentési állapot egy ránézésre: mentve, mentés alatt vagy sikertelen, egy kattintásos újrapróbálással",
  ],
  inCorso: [
    "Video Studio: többsávos idővonal, audioimport, automatikus reelek és közvetlen közzététel közösségi hálózatokon",
    "Egy világos AI-belépő az szerkesztőben, konkrét retusáló ecsetekkel — hozzáadás, eltávolítás, átszínezés",
    "Magic Start és AI-vászon: üres lapból az első javaslat valódi, szerkeszthető rétegekből — mindig Ön erősíti meg",
    "Ellenőrizhető minőség a 3D rendereléseknél, rögzített jelenetgyűjteményen mérve",
    "Egységes kreatív könyvtár: mozaikok, újra megnyitható és szerkeszthető diagramok, ellenőrzött eredetű animált ikonok",
    "Növő sablonkatalógusok: kurátori gyűjtemények, gazdagabb Planner-katalógus és névvel jelölt közösségi sablonok",
    "Újrafelhasználható stílusok tulajdonlási lánccal, és alapból privát memóriagyűjtemények",
    "Okosabb import: a PSD-szöveg szöveg marad, a diák szerkeszthetően jönnek vissza",
    "Felületápolás mindenhol: könnyebb dashboard, rendezettebb panelek",
    "Minden nyelven beszélni, amit a kezdőlap ígér, angol átszivárgás nélkül",
    "Odaadó közösség: érezhető jutalmak, védett kapcsolatok alkatók és ügyfelek között, minőséget és változatosságot értékelő feed",
    "Kereskedelmi AI-modellek a Pro csomagban, fair-use határokkal, amelyek fenntarthatóvá teszik",
    "Valódi fotók érkeznek a beépített sablonokba: az első bent van, a többiek jönnek, amint az ingyenes generálási ablak újranyílik — a kemény plafon 50 marad",
  ],
  prossimi: [
    {
      title: "Az őszinteség oldala",
      text: "Amit sosem építünk meg — nincs reklám, nincs adateladás, nincs csapda a kilépéskor — és amit még nem építettünk meg, az okkal együtt.",
    },
    {
      title: "Jelentse, ami zavaró",
      text: "Jelentés gomb a kapcsolatfelvételeken és üzeneteken: a moderáció közbelép, és a jelentő választ kap.",
    },
    {
      title: "Keretek, Canva-módra",
      text: "Bármilyen zárt alakzat — a behozott SVG-t is beleértve — kitölthető keretté válik, és a fotóra húzás a helyén vágja ki.",
    },
    {
      title: "Élesebb nagyítás",
      text: "Nagyítás, amely újjáépíti a részleteket pixelek nyújtása helyett.",
    },
    {
      title: "AI-hősök külön rétegekkel",
      text: "Generált hero-vizuálok, ahol a cím, alcím, gomb és logó szerkeszthető marad — sosem a képbe sütve.",
    },
    {
      title: "3D-kivágások tervezése és nyomtatása",
      text: "Tervezzen kivágási sablont, és vigye nyomtatásba.",
    },
    {
      title: "Szerkesztőségi és közösségi naptár",
      text: "Tartalomtervezés időben, a létrehozó eszközök mellett.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ro" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ro
const ro: ContenutiRoadmap = {
  metaTitle: "Foaie de parcurs publică · Immaginia",
  metaDescription: "Ce face Immaginia deja, ce consolidăm și ce construim în continuare: stadiu, priorități și funcții viitoare.",
  navNovita: "Noutăți",
  navEsplora: "Explorează",
  navBeta: "Încearcă versiunea beta",
  badgePubblicata: "Versiune publicată",
  badgeAnteprima: "Previzualizare locală",
  badgeRoadmap: "Foaie de parcurs",
  badgeAggiornata: "Actualizat",
  dataAggiornamento: "10 septembrie 2026",
  titolo: "Un produs creativ mai bogat, mai simplu și mai sigur.",
  sottotitolo: "Această pagină arată rezultate, priorități și direcția produsului. Nu publică persoane, date financiare interne, acreditări, incidente operaționale sau detalii confidențiale despre infrastructură.",
  revisioneServita: "Revizia afișată:",
  verificaProduzione: "Verifică în producție",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Disponibil acum",
  colonnaCorsoEyebrow: "Prioritate",
  colonnaCorsoTitolo: "Se consolidează",
  consegneEyebrow: "Livrat",
  consegneTitolo: "Livrat, cu dată",
  consegneTesto: "Fiecare linie de mai jos se generează din același registru de lucru care conduce proiectul — niciodată scrisă de mână, deci această pagină nu poate aluneca de la adevăr. Datele sunt date de livrare. Sunt listate și reparațiile: un registru care recunoaște și corectează construiește mai multă încredere decât unul care doar sărbătorește.",
  consegneSenzaData: "mai devreme",
  direzioneEyebrow: "Direcția produsului",
  direzioneTitolo: "Ce urmează",
  direzioneTesto: "Atacăm aceste blocuri în etape verificabile, dând întâietate calității, securității, accesibilității și unei experiențe coerente.",
  ticketEyebrow: "Din tichetele voastre",
  ticketTitolo: "Cerut de comunitate",
  ticketTesto: "Solicitările publicate sunt rescrise și moderate înainte de a apărea aici. Afișăm conținutul propunerii, niciodată pe cine a trimis-o.",
  piede: "Immaginia este în beta deschisă. Auditurile tehnice, datele personale, informațiile financiare interne și detaliile de securitate rămân în afara foii de parcurs publice.",
  disponibile: [
    "Editor vizual multipagină cu texte, imagini, forme, straturi, aliniere, istoric și copiere între proiecte",
    "Formate pentru social, tipar, prezentări, documente, web-heroes și campanii coordonate",
    "Export în PNG, JPG, WebP, PDF, SVG, PPTX și JSON de proiect",
    "Generare asistată de imagini și proiecte, cu retuș și unelte de control al calității",
    "Brand Kit, palete, fonturi, șabloane, dosare, favorite și o bibliotecă personală",
    "Grafice, tabele, coduri QR și de bare, diagrame și creare în masă din date",
    "Video Studio local cu cronologie, text, muzică, filtre, viteză și tranziții",
    "Table, comentarii, recenzii, versiuni și linkuri protejate pentru colaborare",
    "Galerie, portofoliu, profiluri, critică structurată și unelte de descoperire",
    "PWA instalabilă, interfață mobilă, temă întunecată și suport multilingv",
    "Partajarea unui proiect pe WhatsApp cu link de revizuire gata, direct din meniul Partajare",
    "Un cod QR al proiectului afișat din meniul Partajare, cu descărcare PNG opțională",
    "Numele straturilor vizibile în panoul de straturi, cu redenumire proprie",
    "Grupare și despărțire direct din panoul de straturi",
    "Stadiul salvării dintr-o privire: salvat, se salvează sau a eșuat, cu reîncercare dintr-un clic",
  ],
  inCorso: [
    "Video Studio: cronologie multitrack, import audio, reeluri automate și publicare directă în rețelele sociale",
    "Un punct de intrare clar pentru AI în editor, cu pensule de retuș explicite — adaugă, elimină, recolorează",
    "Magic Start și un canvas AI: din pagină goală la o primă propunere din straturi reale, editabile — confirmi mereu tu",
    "Calitate verificabilă pentru randările 3D, măsurată pe o colecție fixă de scene",
    "O bibliotecă creativă unificată: mozaicuri, grafice redeschise și editabile, iconițe animate cu proveniență verificată",
    "Cataloguri de șabloane în creștere: colecții curate, un catalog Planner mai bogat și șabloane de comunitate cu autori numiți",
    "Stiluri refolosibile cu lanț de atribuție și colecții de memorie private implicit",
    "Import mai inteligent: textul PSD rămâne text, slide-urile revin editabile",
    "Grijă pentru interfață peste tot: un dashboard mai ușor, paneele mai în ordine",
    "A vorbi toate limbile promise de pagina de start, fără scurgeri de engleză",
    "O comunitate care dă mai departe: recompense pe care le simți, contacte protejate între creatori și clienți, un feed care apreciază calitatea și varietatea",
    "Modele AI comerciale în planul Pro, cu limite de utilizare echitabilă care îl fac durabil",
    "Fotografii reale aterizează în șabloanele încorporate: prima e înăuntru, următoarele sosesc când fereastra de generare gratuită se redeschide — plafonul dur rămâne 50",
  ],
  prossimi: [
    {
      title: "Pagina onestității",
      text: "Ce nu vom construi niciodată — fără reclame, fără vânzarea datelor tale, fără capcane la plecare — și ce nu am construit încă, cu motivul spus.",
    },
    {
      title: "Raportează ce pare greșit",
      text: "Un buton de raport pe cererile de contact și mesaje: moderarea intervine, iar cel care a raportat primește răspuns.",
    },
    {
      title: "Cadre, în stilul Canva",
      text: "Orice formă închisă — inclusiv un SVG adus de tine — devine un cadru de umplut, iar tragerea unei fotografii peste o decupează pe loc.",
    },
    {
      title: "Mărire mai clară",
      text: "Mărire care reconstruiește detaliul în loc să întindă pixelii.",
    },
    {
      title: "Hero-uri AI cu straturi separate",
      text: "Vizualuri generate în care titlul, subtitlul, butonul și logo-ul rămân editabile — niciodată coapte în imagine.",
    },
    {
      title: "Proiectează și tipărește decupaje 3D",
      text: "Proiectează un șablon de decupare și trimite-l spre tipar.",
    },
    {
      title: "Calendar editorial și social",
      text: "Planificarea conținutului în timp, lângă uneltele care îl creează.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "bg" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica bg
const bg: ContenutiRoadmap = {
  metaTitle: "Публична пътна карта · Immaginia",
  metaDescription: "Какво Immaginia вече прави, какво укрепваме и какво ще строим след това: състояние, приоритети и предстоящи функции.",
  navNovita: "Новини",
  navEsplora: "Разгледай",
  navBeta: "Пробвайте бетата",
  badgePubblicata: "Публикувана версия",
  badgeAnteprima: "Локален преглед",
  badgeRoadmap: "Пътна карта",
  badgeAggiornata: "Обновено",
  dataAggiornamento: "10 септември 2026",
  titolo: "Творчески продукт, по-богат, по-прост и по-надежден.",
  sottotitolo: "Тази страница показва резултати, приоритети и посоката на продукта. Тя не публикува хора, вътрешни финансови данни, пароли, оперативни инциденти или поверителни детайли на инфраструктурата.",
  revisioneServita: "Показана ревизия:",
  verificaProduzione: "Провери в производството",
  colonnaLiveEyebrow: "На живо",
  colonnaLiveTitolo: "Налично сега",
  colonnaCorsoEyebrow: "Приоритет",
  colonnaCorsoTitolo: "Укрепва се",
  consegneEyebrow: "Доставено",
  consegneTitolo: "Доставено, с дата",
  consegneTesto: "Всеки ред по-долу се генерира от същия работен регистър, който води проекта — никога писан на ръка, така че тази страница не може да се отклони от истината. Датите са дати на доставяне. Има и ремонта: регистър, който признава и поправя, изгражда повече доверие от такъв, който само празнува.",
  consegneSenzaData: "по-рано",
  direzioneEyebrow: "Посока на продукта",
  direzioneTitolo: "Какво следва",
  direzioneTesto: "Придвижваме се през тези блокове с проверяеми етапи, поставяйки на първо място качеството, сигурността, достъпността и съгласуваното изживяване.",
  ticketEyebrow: "От вашите тикети",
  ticketTitolo: "Поискано от общността",
  ticketTesto: "Публикуваните заявки се пренаписват и модерират, преди да се появят тук. Показваме съдържанието на предложението, никога кой го е изпратил.",
  piede: "Immaginia е в открита бета. Технически одити, лични данни, вътрешна финансова информация и детайли за сигурност остават извън публичната пътна карта.",
  disponibile: [
    "Многостраничен визуален редактор с текст, изображения, форми, слоеве, подравняване, история и копиране между проекти",
    "Формати за социални мрежи, печат, презентации, документи, уеб-херос и координирани кампании",
    "Експорт в PNG, JPG, WebP, PDF, SVG, PPTX и JSON на проекта",
    "Помощно създаване на изображения и проекти, с ретуширане и инструменти за контрол на качеството",
    "Brand Kit, палитри, шрифтове, шаблони, папки, любими и лична библиотека",
    "Графики, таблици, QR и баркодове, диаграми и групово създаване от данни",
    "Локално видео студио с времева линия, текст, музика, филтри, скорост и преходи",
    "Дъски, коментари, прегледи, версии и защитени връзки за съвместна работа",
    "Галерия, портфолио, профили, структурирана критика и инструменти за откриване",
    "Инсталируемо PWA, мобилен интерфейс, тъмна тема и многоезична поддръжка",
    "Споделяне на проект в WhatsApp с готов линк за преглед, директно от менюто Споделяне",
    "QR код на проекта, показан от менюто Споделяне, с опционално PNG изтегляне",
    "Имена на слоевете видими в панела на слоевете, с собствено преименуване",
    "Групиране и разгрупиране направо от панела на слоевете",
    "Статус на записа с един поглед: запазено, записва се или неуспяло, с повторение с едно кликване",
  ],
  inCorso: [
    "Видео студио: многопистова времева линия, импорт на аудио, автоматични рийли и директно публикуване в социалните мрежи",
    "Един ясен вход за ИИ в редактора, с ясни четки за ретуширане — добавяне, премахване, преоцветяване",
    "Magic Start и AI-платно: от празна страница до първо предложение от истински, редактируеми слоя — винаги вие потвърждавате",
    "Проверяемо качество за 3D рендери, измервано върху фиксирана колекция сцени",
    "Обединена креативна библиотека: мозайки, графики, които се отварят и редактират наново, анимирани икони с проверен произход",
    "Растящи каталози шаблони: кураторски колекции, по-богат каталог Planner и шаблони от общността с именувани автори",
    "Преизползваеми стилове с верига на атрибуция и колекции памет, частни по подразбиране",
    "По-умен импорт: текстът на PSD остава текст, слайдовете се връщат редактируеми",
    "Грижа за интерфейса навсякъде: по-лек дашборд, по-подредени панели",
    "Говорене на всеки език, обещан от началната страница, без просичване на английски",
    "Общност, която връща: осезаеми награди, защитени контакти между създатели и клиенти, поток, ценищ качество и разнообразие",
    "Търговски ИИ-модели в плана Pro, с лимити за справедлива употреба, които го правят устойчиво",
    "Истински снимки пристигат в вградените шаблони: първата е вътре, следващите идват, когато прозорецът за безплатна генерация се отвори наново — твърдият таван остава 50",
  ],
  prossimi: [
    {
      title: "Страницата на честността",
      text: "Какво никога няма да построим — без реклами, без продажба на вашите данни, без капани при изход — и какво още не сме построили, с причината.",
    },
    {
      title: "Докладвайте какво виждасте като грешно",
      text: "Бутон за докладване на заявки за контакт и съобщения: модерацията се намесва, и докладвалият получава отговор.",
    },
    {
      title: "Рамки в стила на Canva",
      text: "Всяка затворена форма — включително SVG, който донесете — става рамка за попълване, и провлачването на снимка я изрязва на място.",
    },
    {
      title: "По-остро увеличаване",
      text: "Увеличение, което възстановява детайла вместо да разтегля пиксели.",
    },
    {
      title: "AI-херои с отделни слоеве",
      text: "Генерирани hero-визуали, където заглавие, подзаглавие, бутон и лого остават редактируеми — никога вградени в изображението.",
    },
    {
      title: "Дизайн и печат на 3D изрязвания",
      text: "Проектирайте шаблон за изрязване и го изпратете за печат.",
    },
    {
      title: "Редакционен и социален календар",
      text: "Планиране на съдържание във времето, до инструментите, които го създават.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hr
const hr: ContenutiRoadmap = {
  metaTitle: "Javna putokazna mapa · Immaginia",
  metaDescription: "Što Immaginia već radi, što učvršćujemo i što gradimo dalje: stanje, prioriteti i nadolazeće funkcije.",
  navNovita: "Novosti",
  navEsplora: "Istraži",
  navBeta: "Isprobaj betu",
  badgePubblicata: "Objavljena verzija",
  badgeAnteprima: "Lokalni pregled",
  badgeRoadmap: "Putokaz",
  badgeAggiornata: "Ažurirano",
  dataAggiornamento: "10. rujna 2026",
  titolo: "Kreativni proizvod bogatiji, jednostavniji i pouzdaniji.",
  sottotitolo: "Ova stranica pokazuje rezultate, prioritete i smjer proizvoda. Ne objavljuje osobe, unutarnje financijske podatke, vjerodajnice, operativne incidente ni povjerljive detalje infrastrukture.",
  revisioneServita: "Poslužena revizija:",
  verificaProduzione: "Provjeri u produkciji",
  colonnaLiveEyebrow: "Uživo",
  colonnaLiveTitolo: "Dostupno sada",
  colonnaCorsoEyebrow: "Prioritet",
  colonnaCorsoTitolo: "Učvršćuje se",
  consegneEyebrow: "Isporučeno",
  consegneTitolo: "Isporučeno, s datumom",
  consegneTesto: "Svaki redak dolje generira se iz istog radnog registra koji vodi projekt — nikada pisana rukom, pa ova stranica ne može skrenuti s istine. Datumi su datumi isporuke. Popisane su i popravke: registar koji priznaje i popravlja gradi više povjerenja nego onaj koji samo slavi.",
  consegneSenzaData: "ranije",
  direzioneEyebrow: "Smjer proizvoda",
  direzioneTitolo: "Što dolazi",
  direzioneTesto: "Tim blokovima pristupamo provjerivim koracima, dajući prednost kvaliteti, sigurnosti, pristupačnosti i dosljednom iskustvu.",
  ticketEyebrow: "Iz vaših ticketa",
  ticketTitolo: "Zatražila zajednica",
  ticketTesto: "Objavljeni zahtjevi prepisuju se i moderiraju prije nego što se pojave ovdje. Pokazujemo sadržaj prijedloga, nikada tko ga je poslao.",
  piede: "Immaginia je u otvorenoj beti. Tehničke revizije, osobni podaci, unutarnje financijske informacije i sigurnosni detalji ostaju izvan javne putokazne karte.",
  disponibile: [
    "Višestranični vizualni editor s tekstom, slikama, oblicima, slojevima, poravnanjem, povijesti i kopiranjem između projekata",
    "Formati za društvene mreže, tisak, prezentacije, dokumente, web-heree i koordinirane kampanje",
    "Izvoz u PNG, JPG, WebP, PDF, SVG, PPTX i JSON projekta",
    "Potpomognuto stvaranje slika i projekata, s retušom i alatima kontrole kvalitete",
    "Brand Kit, palete, fontovi, predlošci, mape, favoriti i osobna biblioteka",
    "Grafikoni, tablice, QR i crtčni kodovi, dijagrami i masovno stvaranje iz podataka",
    "Lokalni video studij s vremenskom crtom, tekstom, glazbom, filterima, brzinom i prijelazima",
    "Ploče, komentari, revizije, verzije i zaštićene poveznice za suradnju",
    "Galerija, portfolio, profili, strukturirana kritika i alati otkrivanja",
    "Instalabilna PWA, mobilno sučelje, tamna tema i višejezična podrška",
    "Dijeljenje projekta na WhatsApp-u s gotovom poveznicom za pregled, ravno iz izbornika Dijeli",
    "QR kod projekta prikazan iz izbornika Dijeli, uz neobavezni PNG preuzimanje",
    "Nazivi slojeva vidljivi u panelu slojeva, s vlastitim preimenovanjem",
    "Grupiranje i razgrupiranje ravno iz panela slojeva",
    "Status spremanja jednim pogledom: spremljeno, sprema se ili nije uspjelo, s ponovnim pokušajem u jednom kliku",
  ],
  inCorso: [
    "Video Studio: višekanalna vremenska crta, uvoz zvuka, automatski reelovi i izravno objavljivanje na društvene mreže",
    "Jasan ulaz za AI u uređivaču, s izričitim kistovima za retuš — dodaj, ukloni, preboji",
    "Magic Start i AI-platno: s prazne stranice do prvog prijedloga od pravih, uredivih slojeva — uvijek potvrđujete vi",
    "Provjeriva kvaliteta 3D prikaza, mjerena na fiksnoj zbirci scena",
    "Ujedinjena kreativna knjižnica: mozaici, grafikoni koji se ponovno otvaraju i uređuju, animirane ikone s provjeranim podrijetlom",
    "Rastući katalozi predložaka: kurirane zbirke, bogatiji Planner-katalog i predlošci zajednice s imenovanim autorima",
    "Višekratno upotrebljivi stilovi s lancem pripisivanja i zbirke sjećanja privatne po zadanom",
    "Pametniji uvoz: tekst PSD-a ostaje tekst, dijapozitivi se vraćaju uredni",
    "Njega sučelja svugdje: lakša nadzorna ploča, uređeniji paneli",
    "Govoriti svim jezicima koje obećava naslovnica, bez curenja engleskog",
    "Zajednica koja vraća: nagrade koje se osjete, zaštićeni kontakti između autora i klijenata, feed koji vrednuje kvalitetu i raznolikost",
    "Komercijalni AI-modeli u Pro planu, s granicama poštene uporabe koje to održavaju održivim",
    "Prave fotografije slijeću u ugrađene predloške: prva je unutra, sljedeće dolaze kad se ponovno otvori prozor besplatne generacije — tvrdi ostaje 50",
  ],
  prossimi: [
    {
      title: "Stranica iskrenosti",
      text: "Što nikada nećemo graditi — bez reklama, bez prodaje vaših podataka, bez zamki pri izlasku — i što još nismo sagradili, s razlogom.",
    },
    {
      title: "Prijavite što djeluje loše",
      text: "Gumb za prijavu na zahtjevima za kontakt i porukama: moderacija stupa na snagu, a prijavljeni dobiva odgovor.",
    },
    {
      title: "Okviri na način Canve",
      text: "Svaki zatvoreni oblik — uključujući SVG koji donesete — postaje okvir koji možete ispuniti, a povlačenje fotografije na njega izrezuje je na mjestu.",
    },
    {
      title: "Oštrije povećavanje",
      text: "Uvećanje koje rekonstruira detalj umjesto razvlačenja piksela.",
    },
    {
      title: "AI-naslovnice s odvojenim slojevima",
      text: "Generirani hero-vizuali gdje naslov, podnaslov, gumb i logo ostaju uredivi — nikad ispečeni u sliku.",
    },
    {
      title: "Dizajnirajte i tiskajte 3D izreze",
      text: "Dizajnirajte predložak za izrez i pošaljite ga u tisak.",
    },
    {
      title: "Urednički i društveni kalendar",
      text: "Planiranje sadržaja kroz vrijeme, uz alate koji ga stvaraju.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sl
const sl: ContenutiRoadmap = {
  metaTitle: "Javna lestvica · Immaginia",
  metaDescription: "Kaj Immaginia že dela, kaj utrjujemo in kaj gradimo naprej: stanje, prioritete in prihajajoče funkcije.",
  navNovita: "Novosti",
  navEsplora: "Raziskuj",
  navBeta: "Preizkusi beto",
  badgePubblicata: "Objavljena različica",
  badgeAnteprima: "Lokalni predogled",
  badgeRoadmap: "Načrt",
  badgeAggiornata: "Posodobljeno",
  dataAggiornamento: "10. september 2026",
  titolo: "Ustvarjalen izdelek, ki postaja bogatejši, preprostejši in zaneslivejši.",
  sottotitolo: "Ta stran prikazuje rezultate, prioritete in smer izdelka. Ne objavlja oseb, notranjih finančnih podatkov, poverilnic, obratovalnih incidentov ali zaupnih podrobnosti infrastrukture.",
  revisioneServita: "Prikazana revizija:",
  verificaProduzione: "Preveri v produkciji",
  colonnaLiveEyebrow: "V živo",
  colonnaLiveTitolo: "Na voljo zdaj",
  colonnaCorsoEyebrow: "Prioriteta",
  colonnaCorsoTitolo: "V utrjevanju",
  consegneEyebrow: "Dostavljeno",
  consegneTitolo: "Dostavljeno, z datumom",
  consegneTesto: "Vsaka vrstica spodaj nastaja iz istega delovnega registra, ki vodi projekt — nikoli pisana ročno, zato ta stran ne more zdrsniti od resnice. Datumi so datumi dostave. Na voljo so tudi popravila: register, ki prizna in popravi, gradi več zaupanja kot tisti, ki samo praznuje.",
  consegneSenzaData: "prej",
  direzioneEyebrow: "Smer izdelka",
  direzioneTitolo: "Kaj sledi",
  direzioneTesto: "Tem blokovnim se lotimo v preverljivih korakih, z prednostjo za kakovost, varnost, dostopnost in skladen izkušnjo.",
  ticketEyebrow: "Iz vaših vprašanj",
  ticketTitolo: "Zahtevala skupnost",
  ticketTesto: "Objavljene prošnje se prepišejo in moderirajo, preden se pokažejo tu. Pokažemo vsebino predloga, nikoli tistega, ki ga je poslal.",
  piede: "Immaginia je v odprti beti. Tehnični pregledi, osebni podatki, notranje finančne informacije in varnostne podrobnosti ostanejo zunaj javnega načrta.",
  disponibile: [
    "Večstranski vizualni urejevalnik z besedilom, slikami, oblikami, plastmi, poravnavo, zgodovino in kopiranjem med projekti",
    "Formati za družbene mreže, tisk, predstavitve, dokumente, spletne heroje in usklajene kampanje",
    "Izvoz v PNG, JPG, WebP, PDF, SVG, PPTX in JSON projekta",
    "Podprto ustvarjanje slik in projektov, z retušo in orodji za nadzor kakovosti",
    "Brand Kit, palete, pisave, predloge, mape, priljubljene in osebna knjižnica",
    "Grafikoni, tabele, QR in črtne kode, sheme in množično ustvarjanje iz podatkov",
    "Lokalni video studio s časovno premico, besedilom, glasbo, filtri, hitrostjo in prehodi",
    "Deske, komentarji, pregledi, različice in zaščitene povezave za skupinsko delo",
    "Galerija, listina, profili, strukturirana kritika in orodja za odkrivanje",
    "Namestitvena PWA, mobilni vmesnik, temni videz in večjezična podpora",
    "Deli projekt na WhatsApp z pripravljeno povezavo za pregled, naravnost iz menija Deli",
    "QR koda projekta vidna v meniju Deli, z neobveznim prenosom PNG",
    "Imena plasti vidna v panelu plasti, s lastnim preimenovanjem",
    "Združevanje in razdruževanje naravnost iz panela plasti",
    "Stanje shranjevanja na prvi pogled: shranjeno, shranjuje se ali spodletelo, z ponovnim poskusom v enem kliku",
  ],
  inCorso: [
    "Video Studio: večsledna časovnica, uvoz zvoka, samodejni reeliji in neposredna objava na družbenih omrežjih",
    "En jasen vhod za UI v urejevalniku, z izrazitimi čopki za retušo — dodajanje, odstranjevanje, prebarvanje",
    "Magic Start in platno z UI: iz prazne strani do prvega predloga iz pravih, uredevnih plasti — potrditev je vedno vaša",
    "Preverljiva kakovost za 3D izrisovanje, merjena na fiksni zbirki prizorov",
    "Enotna ustvarjalna knjižnica: mozaiki, ponovno odprti in uredljivi grafikoni, animirane ikone z preverjeno izvorom",
    "Rastoči katalogi predlog: urejene zbirke, bogatejši katalog Planner in predloge skupnosti z imenovanimi avtorji",
    "Večkrat uporabni stil z verigo pripisovanja in spominske zbirke privzeto zasebne",
    "Boljši uvoz: besedilo PSD ostane besedilo, diapozitivi pridejo nazaj uredljivi",
    "Skrb za vmesnik povsod: lažji nadzorni center, urejeneje panele",
    "Govoriti vseh jezikov, ki jih obljublja domača stran, brez prodiranja angleščine",
    "Skupnost, ki vrača: opazne nagrade, zaščitene povezave med ustvarjalci in strankami, tok, ki ceni kakovost in raznolikost",
    "Trgovinski UI modeli v paketu Pro, z mejami poštene uporabe, ki jih ohranjajo trajnostne",
    "Prave slike pristajajo v vgrajenih predlogah: prva je znotraj, naslednje pridejo, ko se okno brezplačne generacije znova odpre — trdi strop ostaja 50",
  ],
  prossimi: [
    {
      title: "Stran iskrenosti",
      text: "Česa ne bomo nikoli gradili — brez oglasov, brez prodaje vaših podatkov, brez pasti ob izstopu — in česar še nismo, z razlogom.",
    },
    {
      title: "Prijavite, kar zveni napačno",
      text: "Gumb za prijavo na prošnjah za stik in sporočilih: moderacija posrečuje, prijavljeni pa dobi odgovor.",
    },
    {
      title: "Okviri po vzoru Canve",
      text: "Vsaka zaprta oblika — tudi SVG, ki ga prinesete — postane okvir za polnjenje, in vlečenje slike na njo jo izreže na mestu.",
    },
    {
      title: "Boljša povečava",
      text: "Povečava, ki obnovi podrobnosti namesto raztegovanja pikslov.",
    },
    {
      title: "UI-heroyi z ločenimi plasti",
      text: "Ustvarjeni hero-vizualiji, kjer naslov, podnaslov, gumb in logo ostanejo uredevni — nikoli pečeni v sliko.",
    },
    {
      title: "Oblikujte in natisnite 3D izreze",
      text: "Oblikujte predlogo izreza in pošljite jo v tisk.",
    },
    {
      title: "Uredniški in družbeni koledar",
      text: "Načrtovanje vsebine skozi čas, poleg orodij, ki jo ustvarjajo.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "et" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica et
const et: ContenutiRoadmap = {
  metaTitle: "Avalik teekaart · Immaginia",
  metaDescription: "Mida Immaginia juba teeb, mida tugevdame ja mida edasi ehitame: olek, prioriteedid ja tulevased funktsioonid.",
  navNovita: "Uudised",
  navEsplora: "Avasta",
  navBeta: "Proovi beetat",
  badgePubblicata: "Avaldatud versioon",
  badgeAnteprima: "Kohalik eelvaade",
  badgeRoadmap: "Teekart",
  badgeAggiornata: "Uuendatud",
  dataAggiornamento: "10. september 2026",
  titolo: "Loov toode, mis on rikkam, lihtsam ja usaldusväärsem.",
  sottotitolo: "See leht näitab tulemusi, prioriteete ja toote suunda. See ei avalda inimesi, siseseid rahandusandmeid, juurdepääsutõendeid, operatiivseid intsidente ega konfidentsiaalseid infrastruktuuriüksikasju.",
  revisioneServita: "Kuvatav revisioon:",
  verificaProduzione: "Kontrolli tootmises",
  colonnaLiveEyebrow: "Otse",
  colonnaLiveTitolo: "Saadaval kohe",
  colonnaCorsoEyebrow: "Prioriteet",
  colonnaCorsoTitolo: "Konsolideeritakse",
  consegneEyebrow: "Tarnitud",
  consegneTitolo: "Tarnitud, kuupäevaga",
  consegneTesto: "Iga rida allpool luuakse samast töölogist, mis projekte juhib — mitte kunagi käsitsi kirjutatud, nii et see leht ei saa tõest eemalduda. Kuupäevad on tarnekuupäevad. Ka parandused on loetletud: register, mis tunnistab ja parandab, loob rohkem usaldust kui see, mis ainult peab.",
  consegneSenzaData: "varem",
  direzioneEyebrow: "Toote suund",
  direzioneTitolo: "Mis järgneb",
  direzioneTesto: "Käsitleme neid plokke kontrollitavates etappides, eelistades kvaliteeti, turvalisust, ligipääsetavust ja ühtlast kogemust.",
  ticketEyebrow: "Teie pöördumistest",
  ticketTitolo: "Kogukonna soovil",
  ticketTesto: "Avaldatud taotlused kirjutatakse siia ilmumisel ümber ja modereeritakse. Näitame ettepaneku sisu, mitte kunagi saatjat.",
  piede: "Immaginia on avatud beetas. Tehnilised auditid, isikuandmed, sisemine finantsinfo ja turvadetaile jäävad avalikust teekastist välja.",
  disponibile: [
    "Mitmeleheküljeline visuaalne redaktor teksti, piltide, kujundite, kihtide, joondamise, ajaloo ja kopeerimisega projektide vahel",
    "Vormingud sotsiaalmeedia jaoks, trükiks, esitlusteks, dokumentideks, veebi-kangelasteks ja koordineeritud kampaaniateks",
    "Eksport PNG-, JPG-, WebP-, PDF-, SVG-, PPTX- ja projekti-JSON-i",
    "Piltide ja projektide abistatud loomine, retušeerimise ja kvaliteedikontrolli tööriistadega",
    "Brand Kit, paletid, fondid, mallid, kaustad, lemmikud ja isiklik raamatukogu",
    "Diagrammid, tabelid, QR- ja vöötkoodid, skeemid ja massiline loomine andmetest",
    "Kohalik videostuudio ajajoone, teksti, muusika, filtrite, kiiruse ja üleminekutega",
    "Tahvlid, kommentaarid, ülevaated, versioonid ja kaitstud lingid koostööks",
    "Galerii, portfoolio, profiilid, struktureeritud kriitika ja avastamisvahendid",
    "Paigaldatav PWA, mobiililiides, tume teema ja mitmekeelne tugi",
    "Projekti jagamine WhatsAppis valmis ülevaatamislingiga, otse Jagamise menüüst",
    "Projekti QR-kood kuvatuna Jagamise menüüst, valikulise PNG-allalaadimisega",
    "Kihtide nimed nähtavad kihtide paneelil, kohandatud ümbernimetusega",
    "Rühmitamine ja lahutamine otse kihtide paneelist",
    "Salvestamise olek ühe pilguga: salvestatud, salvestatakse või ebaõnnestus, ühe klõpsiga uuesti",
  ],
  inCorso: [
    "Videostuudio: mitme rajaga ajajoon, heli import, automaatsed reelid ja otsene avaldamine sotsiaalvõrgustikes",
    "Üks selge AI-sisenemispunkt redaktoris, selgete retušiharjadega — lisamine, eemaldamine, värvimuutus",
    "Magic Start ja AI-lõuend: tühjalt lehelt esimese ettepanekuni päris, muudetavatest kihtidest — kinnitab alati sina",
    "Kontrollitav kvaliteet 3D-renderdamisel, mõõdetuna fikseeritud stseenikogul",
    "Ühtne loov raamatukogu: mosaiigid, uuesti avatavad ja muudetavad graafikud, animeeritud ikoonid kontrollitud päritoluga",
    "Kasvavad mallikataloogid: kureeritud kogud, rikkam Planner-kataloog ja kogukonna mallid nimetatud kaasautoritega",
    "Taaskasutatavad stiilid viiteketega ja vaikimisi privaatsed mälu-kogud",
    "Nutkam import: PSD-i tekst jääb tekstiks, slaidid tulevad tagasi muudetavatena",
    "Liidese hooldus kõikjal: kergem dashboard, korrastatud paneelid",
    "Rääkimine kõiki keeli, mida avaleht lubab, ilma inglise keele läbimurreteta",
    "Tagasi andv kogukond: tajutavad preemiad, kaitstud ühendused loojate ja klientide vahel, kvaliteeti ja mitmekesisust hindav voog",
    "Kaubanduslikud AI-mudelid Pro-paketis, õiglase kasutuse piirid, mis hoiavad selle jätkusuutlikuna",
    "Päris fotod jõuavad sisseehitatud mallidesse: esimene on olemas, järgmised tulevad, kui tasuta genereerimise aken uuesti avaneb — karm lagi jääb 50 juurde",
  ],
  prossimi: [
    {
      title: "Aususe leht",
      text: "Mida me kunagi ei ehita — ilma reklaamideta, ilma teie andmete müügita, ilma lõksudeta lahkumisel — ja mida me veel ei ole ehitannud, koos põhjusega.",
    },
    {
      title: "Teavita, mis tundub vale",
      text: "Teate nupp kontakttaotluste ja sõnumite juures: modereerimine sekkub ja teatanule vastatakse.",
    },
    {
      title: "Raamid Canva stiilis",
      text: "Iga suletud kujund — sealhulgas kaasa toodud SVG — saab täidetavaks raamiks ja foto lohistamine sinna lõikab selle kohapeal.",
    },
    {
      title: "Teravam suurendus",
      text: "Suurendus, mis taastab detaili pigem kui piksleid venitades.",
    },
    {
      title: "AI-ülesanded eraldi kihtidena",
      text: "Loodud hero-viisualid, kus pealkiri, alapealkiri, nupp ja logo jäävad muudetavaks — mitte kunagi pildiks küpsetatud.",
    },
    {
      title: "Kujunda ja prindi 3D-lõiked",
      text: "Kujunda lõikepaber ja saada see trükki.",
    },
    {
      title: "Toimetuse ja sotsiaalmeedia kalender",
      text: "Sisu planeerimine ajas, tööriistade kõrval, mis seda loovad.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lv
const lv: ContenutiRoadmap = {
  metaTitle: "Publiskā ceļakarte · Immaginia",
  metaDescription: "Ko Immaginia jau dara, ko mēs stiprinām un ko būvēsim tālāk: stāvoklis, prioritātes un nākamās funkcijas.",
  navNovita: "Jaunumi",
  navEsplora: "Izpēte",
  navBeta: "Izmēģini beta versiju",
  badgePubblicata: "Publicēta versija",
  badgeAnteprima: "Vietējais priekšskatījums",
  badgeRoadmap: "Ceļakarte",
  badgeAggiornata: "Atjaunināts",
  dataAggiornamento: "2026. gada 10. septembris",
  titolo: "Radošs produkts, kas kļūst bagātāks, vienkāršāks un uzticamāks.",
  sottotitolo: "Šī lapa rāda rezultātus, prioritātes un produkta virzienu. Tā nepublicē personas, iekšējos finanšu datus, pieteikumvārdus, ekspluatācijas incidentus vai konfidenciālus infrastruktūras detaļus.",
  revisioneServita: "Pasniegtā revīzija:",
  verificaProduzione: "Pārbaudīt ražošanā",
  colonnaLiveEyebrow: "Tiešraidē",
  colonnaLiveTitolo: "Pieejams tagad",
  colonnaCorsoEyebrow: "Prioritāte",
  colonnaCorsoTitolo: "Notiek nostiprināšana",
  consegneEyebrow: "Pieginasāts",
  consegneTitolo: "Pieginasāts, ar datumu",
  consegneTesto: "Katrs zemāk redzamais ieraksts tiek ģenerēts no tā paša darba reģistra, kas vada projektu — nekad nerakstīts ar rokām, tāpēc šī lapa nevar novirzīties no patiesības. Datumi ir piegādes datumi. Ir arī labojumi: reģistrs, kas atzīst un labo, rada vairāk uzticēšanās nekā tas, kas tikai svin.",
  consegneSenzaData: "agrāk",
  direzioneEyebrow: "Produkta virziens",
  direzioneTitolo: "Kas būs tālāk",
  direzioneTesto: "Šos blokus apstrādājam pārbaudāmos soļos, dodot priekšroku kvalitātei, drošībai, pieejamībai un vienotai pieredzei.",
  ticketEyebrow: "No jūsu pieprasījumiem",
  ticketTitolo: "Pieprasījusi kopiena",
  ticketTesto: "Publicētie pieprasījumi tiek pārrakstīti un moderēti, pirms tie parādās šeit. Rādām piedāvājuma saturu, nekad — to, kas to iesūtīja.",
  piede: "Immaginia ir atklātā beta. Tehniskās pārbaudes, personiskie dati, iekšējā finanšu informācija un drošības detaļas paliek ārpus publiskās ceļakartes.",
  disponibile: [
    "Vairākpusu vizuālais redaktors ar tekstu, attēliem, formām, slāņiem, līdzināšanu, vēsturi un kopēšanu starp projektiem",
    "Formāti sociālajiem tīkliem, drukai, prezentācijām, dokumentiem, tīmekļa varoņiem un koordinētām kampaņām",
    "Eksports uz PNG, JPG, WebP, PDF, SVG, PPTX un projekta JSON",
    "Palīdzēta attēlu un projektu ģenerēšana, ar retušu un kvalitātes kontroles rīkiem",
    "Brand Kit, paletes, fonti, veidnes, mapes, favorīti un personīgā bibliotēka",
    "Grafiki, tabulas, QR un svītrkodi, shēmas un masveida radīšana no datiem",
    "Lokāla video studija ar laika līniju, tekstu, mūziku, filtriem, ātrumu un pārejām",
    "Dēļi, komentāri, apskati, versijas un aizsargātas saites darbam kopā",
    "Galerija, portfelis, profili, strukturēta kritika un atklāšanas rīki",
    "Instalējama PWA, mobilā saskarne, tumšais motīvs un daudzvalodu atbalsts",
    "Projekta dalīšanās WhatsApp ar gatavu apskates saiti, tieši no Dalīšanas izvēlnes",
    "Projekta QR kods redzams no Dalīšanas izvēlnes, ar neobligātu PNG lejupielādi",
    "Slāņu nosaukumi redzami slāņu panelī, ar savu pārsaukšanu",
    "Grupēšana un atgrupēšana tieši no slāņu paneļa",
    "Saglabāšanas statuss vienā mirklī: saglabāts, saglabā vai neizdevās, ar atkārtotu mēģinājumu vienā klikšķī",
  ],
  inCorso: [
    "Video studija: vairāku celiņu laika līnija, audio importēšana, automātiskie reelji un tieša publicēšana sociālajos tīklos",
    "Viens skaidrs AI ieejas punkts redaktorā, ar skaidrām retušas otām — pievienot, noņemt, pārkrāsot",
    "Magic Start un AI audekls: no tukšas lapas līdz pirmajam priekšlikumam no īstiem, rediģējamiem slāņiem — apstiprina vienmēr jūs",
    "Pārbaudāma 3D renderu kvalitāte, mērīta uz fiksētu ainu kolekciju",
    "Vienota radoša bibliotēka: mozaīkas, atkārtoti atverami un rediģējami grafiki, animētas ikonas ar pārbaudītu izcelsmi",
    "Augoši veidņu katalogi: kurētas kolekcijas, bagātāks Planner katalogs un kopienas veidnes ar nosauktiem autoriem",
    "Atkārtoti lietojami stili ar pieskaitījuma ķēdi un pēc noklusējuma privātas atmiņas kolekcijas",
    "Gudrāks imports: PSD teksts paliek teksts, slaidi atgriežas rediģējami",
    "Rūpes par saskarni visur: vieglāks däshboard, kārtīgāki paneļi",
    "Runāt visās valodās, ko sola sākumlapa, bez angļu valodas noplūdes",
    "Atdevoša kopiena: taustes balvas, aizsargāti saziņas kanāli starp radītājiem un klientiem, plūsma, kas vērtē kvalitāti un dažādību",
    "Komerciāli AI modeļi Pro plānā, ar godīgas lietošanas ierobežojumiem, kas to uztur ilgtspējīgu",
    "Īstas fotogrāfijas nonāk iebūvētajos veidnēs: pirmā ir iekšā, nākamās ieradīsies, kad bezmaksas ģenerēšanas logs atkal atvērsies — stingrais griests paliek 50",
  ],
  prossimi: [
    {
      title: "Godīguma lapa",
      text: "Ko mēs nekad neuzbūvēsim — bez reklāmām, bez jūsu datu pārdošanas, bez lamatām iziešanas brīdī — un ko vēl neesam uzbūvējuši, ar iemeslu.",
    },
    {
      title: "Ziņojiet par to, kas šķiet nepareizi",
      text: "Ziņošanas poga kontaktu pieprasījumos un ziņojumos: moderācija iejas darbā, un ziņotājs saņem atbildi.",
    },
    {
      title: "Rāmji Canva stilā",
      text: "Jebkura slēgta forma — arī jūsu atvests SVG — kļūst par aizpildāmu rāmi, un foto pavelkšana tajā to izgriež uz vietas.",
    },
    {
      title: "Skaidrāka palielināšana",
      text: "Palielinājums, kas atjauno detaļu, nevis stiepj pikseļus.",
    },
    {
      title: "AI-heroes ar atsevišķiem slāņiem",
      text: "Ģenerēti hero vizuāli, kur virsraksts, apakšvirsraksts, poga un logo paliek rediģējami — nekad iestrādāti attēlā.",
    },
    {
      title: "Dizainē un drukā 3D izgriezumus",
      text: "Dizainē izgriezuma veidni un sūta to drukā.",
    },
    {
      title: "Redakcijas un sociālais kalendārs",
      text: "Satura plānošana laikā, blakus rīkiem, kas to veido.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lt
const lt: ContenutiRoadmap = {
  metaTitle: "Viešas planas · Immaginia",
  metaDescription: "Ką Immaginia jau daro, ką stipriname ir ką kursime toliau: būsena, prioritetai ir būsimos funkcijos.",
  navNovita: "Naujienos",
  navEsplora: "Naršyti",
  navBeta: "Išbandykite beta",
  badgePubblicata: "Paskelbtas variantas",
  badgeAnteprima: "Vietinė peržiūra",
  badgeRoadmap: "Planas",
  badgeAggiornata: "Atnaujinta",
  dataAggiornamento: "2026 m. rugsėjo 10 d.",
  titolo: "Kūrybiškas produktas, kuris tampa turtesnis, paprastesnis ir patikimesnis.",
  sottotitolo: "Šis puslapis rodo rezultatus, prioritetus ir produkto kryptį. Jis nepublikuoja žmonių, vidinių finansinių duomenų, prisijungimo duomenų, eksploatacinių incidentų ar konfidencialių infrastruktūros detalių.",
  revisioneServita: "Parodyta revizija:",
  verificaProduzione: "Patikrinkite gamyboje",
  colonnaLiveEyebrow: "Tiesiogiai",
  colonnaLiveTitolo: "Prieinama jau dabar",
  colonnaCorsoEyebrow: "Prioritetas",
  colonnaCorsoTitolo: "Stiprinama",
  consegneEyebrow: "Pristatyta",
  consegneTitolo: "Pristatyta, su data",
  consegneTesto: "Kiekviena žemiau eilutė kuriasi iš to paties darbų žurnalo, kuris vaidą projektą — niekada nerašyta ranka, todėl šis puslapis negali nukrypti nuo tiesos. Datos yra pristatymo datos. Yra ir taisymai: registras, kuris pripažįsta ir taiso, kuria daugiau pasitikėjimo nei tas, kuris tik švenčia.",
  consegneSenzaData: "anksčiau",
  direzioneEyebrow: "Produkto kryptis",
  direzioneTitolo: "Kas toliau",
  direzioneTesto: "Šiuos blokus sprendžiame patikrinamais etapais, teikdami pirmenybę kokybei, saugai, prieinamumui ir vientisai patirčiai.",
  ticketEyebrow: "Iš jūsų bilietų",
  ticketTitolo: "Paprašė bendruomenė",
  ticketTesto: "Publikuojami prašymai perrašomi ir moderatoruojami prieš pasirodydami čia. Rodome pasiūlymo turinį, niekada — kas jį atsiuntė.",
  piede: "Immaginia yra atviroje beta. Techninės audito patikros, asmeniniai duomenys, vidinė finansinė informacija ir saugos detalės lieka už viešo plano ribų.",
  disponibile: [
    "Daugiapuslapis vizualinis redaktorius su tekstu, vaizdais, figūromis, sluoksniais, lygiavimu, istorija ir kopijavimu tarp projektų",
    "Formatai socialiams, spaudai, pristatymams, dokumentams, svetainės viršukalnėms ir suderintoms kampanijoms",
    "Eksportas į PNG, JPG, WebP, PDF, SVG, PPTX ir projekto JSON",
    "Padėtas vaizdų ir projektų generavimas, su retušu ir kokybės kontrolės įrankiais",
    "Brand Kit, paletės, šriftai, šablonai, aplankai, mėgstami ir asmeninė biblioteka",
    "Grafikai, lentelės, QR ir brūkšniniai kodai, schemos ir masinis kūrimas iš duomenų",
    "Vietinė video studija su laiko juosta, tekstu, muzika, filtrais, greičiu ir perėjimais",
    "Lentos, komentarai, peržiūros, versijos ir apsaugoti saitai bendradarbiavimui",
    "Galerija, portfelis, profiliai, struktūruota kritika ir atradimo įrankiai",
    "Įdiegiama PWA, mobilioji sąsaja, tamsus tema ir daugiakalbė pagalba",
    "Projekto dalijimasis WhatsApp su paruošta peržiūros nuoroda, tiesiai iš Dalintis meniu",
    "Projekto QR kodas rodomas iš Dalintis meniu, su neprivalomu PNG atsisiuntimu",
    "Sluoksnių pavadinimai matomi sluoksnių skydelyje, su savo perrašymu",
    "Grupavimas ir išgrupavimas tiesiai iš sluoksnių skydelio",
    "Išsaugojimo būsena vienu žvilgsniu: išsaugota, išsaugojama ar nepavyko, su pakartojimu vienu spustelėjimu",
  ],
  inCorso: [
    "Video studija: daugiataisė laiko juosta, garso importas, automatiniai reelai ir tiesioginis publikavimas socialiniuose tinkluose",
    "Vienas aiškus AI įėjimas į redaktorių, su aiškiais retušo teptukais — pridėti, pašalinti, pakeisti spalvą",
    "Magic Start ir AI drobė: nuo tuščio lapo iki pirmojo pasiūlymo iš tikrų, redaguotinų sluoksnių — visada patvirtinate jūs",
    "Patikrinama 3D atvaizdavimo kokybė, matuota ant fiksuotos scenų kolekcijos",
    "Vieninga kūrybinė biblioteka: mozaikos, vėl atveriami ir redaguojami grafikai, animuoti piktogramės su patikrinta kilmė",
    "Augantys šablonų katalogai: kuratorinės kolekcijos, turtingesnis Planner katalogas ir bendruomenės šablonai su vardais autoriais",
    "Pakartotinai naudojami stiliai su priskyrimo grandine ir pagal numatytąjį nustatymą privatūs atminties rinkiniai",
    "Protingesnis importas: PSD tekstas lieka tekstu, skaidrės grįžta redaguojamos",
    "Rūpestis sąsaja visur: lengvesnis skydelis, tvarkingesni paneliai",
    "Kalbėti visomis kalbomis, kurias žada pagrindinis puslapis, be anglų kalbos nuotėkio",
    "Atiduodanti bendruomenė: jaučiami apdovanojimai, saugoti ryšiai tarp kūrėjų ir klientų, srautas, vertinantis kokybę ir įvairovę",
    "Komerciniai AI modeliai Pro plane, su sąžiningo naudojimo ribomis, kurios jį išlaiko tvarų",
    "Tikros nuotraukos atkeliauja į įmontuotus šablonus: pirmasis yra viduje, kiti atkeliaus, kai vėl atsidarys nemokamo generavimo langas — kietos lubos lieka 50",
  ],
  prossimi: [
    {
      title: "Sąžiningumo puslapis",
      text: "Ko mes niekada nekursime — be reklamų, be jūsų duomenų pardavimo, be spąstų išeinant — ir ko dar nesukūrėme, su priežastimi.",
    },
    {
      title: "Praneškite, kas atrodo blogai",
      text: "Pranešimo mygtukas kontaktų prašymuose ir žinutėse: moderavimas įsikiša, o pranešusiam atsakoma.",
    },
    {
      title: "Rėmeliai kaip Canva",
      text: "Bet kuri uždara figūra — įskaitant atneštą SVG — tampa užpildomu rėmeliu, o nuotraukos atitempimas ją iškart apkarpo.",
    },
    {
      title: "Ryškesnis didinimas",
      text: "Didinimas, kuris atkuria smulkmenas, o ne tempia pikselius.",
    },
    {
      title: "AI hero dizainai su atskirtais sluoksniais",
      text: "Sugeneruoti hero vaizdai, kuriuose pavadinimas, paantraštė, mygtukas ir logotipas lieka redaguotini — niekada įkaitę į vaizdą.",
    },
    {
      title: "Dizainuokite ir spausdinkite 3D iškarpas",
      text: "Sukurkite iškirpimo šabloną ir išsiųskite jį spaudai.",
    },
    {
      title: "Redakcinis ir socialinis kalendorius",
      text: "Turinio planavimas laike, šalia įrankių, kurie jį kuria.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "uk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica uk
const uk: ContenutiRoadmap = {
  metaTitle: "Публічна дорожня карта · Immaginia",
  metaDescription: "Що Immaginia вже вміє, що ми зміцнюємо і що створимо далі: стан, пріоритети та майбутні функції.",
  navNovita: "Нове",
  navEsplora: "Огляд",
  navBeta: "Спробуйте бету",
  badgePubblicata: "Опублікована версія",
  badgeAnteprima: "Локальний перегляд",
  badgeRoadmap: "Дорожня карта",
  badgeAggiornata: "Оновлено",
  dataAggiornamento: "10 вересня 2026",
  titolo: "Творчий продукт, що стає багатшим, простішим і надійнішим.",
  sottotitolo: "Ця сторінка показує результати, пріоритети та напрямок продукту. Вона не публікує людей, внутрішні фінансові дані, облікові дані, операційні інциденти чи конфіденційні деталі інфраструктури.",
  revisioneServita: "Показана ревізія:",
  verificaProduzione: "Перевірити у продакшені",
  colonnaLiveEyebrow: "Наживо",
  colonnaLiveTitolo: "Доступно зараз",
  colonnaCorsoEyebrow: "Пріоритет",
  colonnaCorsoTitolo: "Зміцнюється",
  consegneEyebrow: "Доставлено",
  consegneTitolo: "Доставлено, з датою",
  consegneTesto: "Кожен рядок нижче генерується з того самого робочого журналу, що веде проєкт — ніколи не писаного рукою, тож ця сторінка не може відхилитися від правди. Дати — це дати поставки. Є й ремонти: реєстр, який визнає і виправляє, будує більше довіри, ніж той, що лише святкує.",
  consegneSenzaData: "раніше",
  direzioneEyebrow: "Напрямок продукту",
  direzioneTitolo: "Що далі",
  direzioneTesto: "Ми проходимо ці блоки перевірюваними етапами, віддаючи пріоритет якості, безпеці, доступності та цілісному досвіду.",
  ticketEyebrow: "З ваших тикетів",
  ticketTitolo: "Запрошено спільнотою",
  ticketTesto: "Опубліковані запити переписуються та проходять модерацію перед появою тут. Ми показуємо зміст пропозиції, ніколи — хто її надіслав.",
  piede: "Immaginia у відкритій бета. Технічні аудити, особисті дані, внутрішня фінансова інформація та деталі безпеки залишаються за межами публічної дорожньої карти.",
  disponibile: [
    "Багатосторінковий візуальний редактор із текстом, зображеннями, фігурами, шарами, вирівнюванням, історією та копіюванням між проєктами",
    "Формати для соцмереж, друку, презентацій, документів, веб-героїв і скоординованих кампаній",
    "Експорт у PNG, JPG, WebP, PDF, SVG, PPTX і JSON проєкту",
    "Підтримуване створення зображень і проєктів, з ретушшю та інструментами контролю якості",
    "Бренд-кит, палітри, шрифти, шаблони, папки, улюблене та особиста бібліотека",
    "Графіки, таблиці, QR і штрихкоди, схеми та масове створення з даних",
    "Локальна відеостудія з таймлайном, текстом, музикою, фільтрами, швидкістю та переходами",
    "Дошки, коментарі, огляди, версії та захищені посилання для спільної роботи",
    "Галерея, портфоліо, профілі, структурована критика та інструменти відкриття",
    "Встановлюваний PWA, мобільний інтерфейс, темний режим і багатомовна підтримка",
    "Поділитися проєктом у WhatsApp із готовим посиланням на огляд, прямо з меню Поділитися",
    "QR-код проєкту, показаний з меню Поділитися, з необов'язковим завантаженням PNG",
    "Назви шарів видимі в панелі шарів, із власним перейменуванням",
    "Групування та розгрупування прямо з панелі шарів",
    "Стан збереження з першого погляду: збережено, зберігається або невдача, з повторенням одним кліком",
  ],
  inCorso: [
    "Video Studio: багатодоріжкова шкала часу, імпорт аудіо, автоматичні reels і пряма публікація в соцмережі",
    "Один зрозумілий вхід до ШІ в редакторі, з явними пензлями ретуші — додати, вилучити, перефарбувати",
    "Magic Start і AI-полотно: з порожньої сторінки до першої пропозиції з справжніх, редагованих шарів — підтверджуєте завжди ви",
    "Перевірювана якість 3D-рендерів, виміряна на фіксованій колекції сцен",
    "Єдина творча бібліотека: мозаїки, графіки, що знову відкриваються й редагуються, анімовані іконки з перевіреним походженням",
    "Каталоги шаблонів, що ростуть: кураторські колекції, багатший каталог Planner і шаблони спільноти з названими авторами",
    "Багаторазові стилі з ланцюгом атрибуції та колекції пам'яті, приватні за замовчуванням",
    "Розумніший імпорт: текст PSD залишається текстом, слайди повертаються редагованими",
    "Дбати про інтерфейс всюди: легший дашборд, охайніші панелі",
    "Говорити всіма мовами, обіцяними головною сторінкою, без просочування англійської",
    "Спільнота, що віддає: відчутні винагороди, захищені контакти між авторами та клієнтами, стрічка, що цінує якість і різноманіття",
    "Комерційні ШІ-моделі в плані Pro, з лімітами fair-use, які тримають це стійким",
    "Справжні фотографії прибувають у вбудовані шаблони: перша на місці, наступні прибудуть, коли вікно безкоштовної генерації знову відкриється — жорсткий ліміт залишається 50",
  ],
  prossimi: [
    {
      title: "Сторінка чесності",
      text: "Чого ми ніколи не будуватимемо — без реклам, без продажу ваших даних, без пасток на виході — і чого ще не збудували, з причиною.",
    },
    {
      title: "Повідомте про те, що здається неправильним",
      text: "Кнопка скарги на запитах контакту та повідомленнях: модерування втручається, а той, хто повідомив, отримує відповідь.",
    },
    {
      title: "Рамки в стилі Canva",
      text: "Будь-яка замкнена фігура — включно з SVG, який ви принесете — стає рамкою для заповнення, а перетягування фото на неї обрізає фото на місці.",
    },
    {
      title: "Гостріше збільшення",
      text: "Збільшення, яке відновлює деталі замість розтягування пікселів.",
    },
    {
      title: "AI-герої з окремими шарами",
      text: "Згенеровані hero-візуали, де заголовок, підзаголовок, кнопка та логотип залишаються редагованими — ніколи не запечені в зображення.",
    },
    {
      title: "Проєктування та друк 3D-виробів",
      text: "Спроектуйте шаблон вирізування та відправте його в друк.",
    },
    {
      title: "Редакційний і соціальний календар",
      text: "Планування вмісту в часі, поруч з інструментами, які його створюють.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "be" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica be
const be: ContenutiRoadmap = {
  metaTitle: "Публічная дарожная карта · Immaginia",
  metaDescription: "Што Immaginia ўжо ўмее, што мы умацоўваем і што пабудуем далей: стан, прыярытэты і будучыя функцыі.",
  navNovita: "Новае",
  navEsplora: "Даследаваць",
  navBeta: "Паспрабуйце бэту",
  badgePubblicata: "Публікаваная версія",
  badgeAnteprima: "Лакальны прагляд",
  badgeRoadmap: "Дарожная карта",
  badgeAggiornata: "Абноўлена",
  dataAggiornamento: "10 верасня 2026",
  titolo: "Творчы прадукт, які робіцца багацейшым, прасцейшым і надзейнейшым.",
  sottotitolo: "Гэтая старонка паказвае вынікі, прыярытэты і напрамак прадукту. Яна не публікуе асоб, унутраныя фінансавыя даныя, уліковыя даныя, эксплуатацыйныя інцыдэнты або канфідэнцыйныя дэталі інфраструктуры.",
  revisioneServita: "Паказаная рэвізія:",
  verificaProduzione: "Праверыць у прадакшне",
  colonnaLiveEyebrow: "Жывое",
  colonnaLiveTitolo: "Даступна зараз",
  colonnaCorsoEyebrow: "Прыярытэт",
  colonnaCorsoTitolo: "Умацоўваецца",
  consegneEyebrow: "Дастаўлена",
  consegneTitolo: "Дастаўлена, з датай",
  consegneTesto: "Кожны радок ніжэй ствараецца з таго ж працоўнага рэгістра, які вядзе праект — ніколі не пісаны рукой, таму гэтая старонка не можа адысці ад праўды. Даты — гэта даты пастаўкі. Ёсць і рамонты: рэгістр, што прызнае і выпраўляе, стварае больш даверу, чым той, што толькі святкуе.",
  consegneSenzaData: "раней",
  direzioneEyebrow: "Напрамак прадукту",
  direzioneTitolo: "Што далей",
  direzioneTesto: "Мы праходзім гэтыя блокі правяраемымі крокамі, аддаючы перавагу якасці, бяспецы, даступнасці і цэласнаму досведу.",
  ticketEyebrow: "З вашых білетаў",
  ticketTitolo: "Запытана супольнасцю",
  ticketTesto: "Публікаваныя запыты перапісваюцца і мадэруюцца перад з'яўленнем тут. Мы паказваем змест прапановы, ніколі — таго, хто яе даслаў.",
  piede: "Immaginia ў адкрытай беце. Тэхнічныя аўдыты, асабістыя даныя, унутраная фінансавая інфармацыя і дэталі бяспекі застаюцца па-за публічнай дарожнай картай.",
  disponibile: [
    "Шматстаронкавы візуальны рэдактар з тэкстам, выявамі, фігурамі, слаямі, выраўноўваннем, гісторыяй і капіраваннем паміж праектамі",
    "Фарматы для сацыяльных сетак, друку, прэзентацый, дакументаў, вэб-герояў і каардынаваных кампаній",
    "Экспарт у PNG, JPG, WebP, PDF, SVG, PPTX і JSON праекта",
    "Падтрыманае стварэнне выяў і праектаў, з рэтушшу і інструментамі кантролю якасці",
    "Brand Kit, палетры, шрыфты, шаблоны, тэчкі, любімыя і асабістая бібліятэка",
    "Графікі, табліцы, QR і штрых-коды, схемы і масавае стварэнне з даных",
    "Лакальнае відэастудыя з таймлайнам, тэкстам, музыкай, фільтрамі, хуткасцю і пераходамі",
    "Дошкі, каментары, агляды, версіі і ахоўныя спасылкі для супрацоўніцтва",
    "Галерэя, партфоліо, профілі, структураваная крытыка і інструменты адкрыцця",
    "Усталёўвальная PWA, мабільны інтэрфейс, цёмная тэма і шматмоўная падтрымка",
    "Падзяліцца праектам у WhatsApp з гатовай спасылкай на агляд, проста з меню Падзяліцца",
    "QR-код праекта, паказаны з меню Падзяліцца, з неабавязковым PNG сцягваннем",
    "Назвы слаёў відныя ў панелі слаёў, з уласным перайменаваннем",
    "Групаванне і разгрупаванне проста з панелі слаёў",
    "Стан захавання з аднаго погляду: захавана, захоўваецца або не ўдалося, з паўторам адным націскам",
  ],
  inCorso: [
    "Відэастудыя: шматдарожкавы таймлайн, імпарт аўдыё, аўтаматычныя рилы і прамая публікацыя ў сацыяльныя сеткі",
    "Адзін ясны ўваход для ШІ ў рэдактары, з выразнымі пэндзлямі рэтушы — дадаць, выдаліць, перафарбаваць",
    "Magic Start і AI-палатно: з пустой старонкі да першай прапановы з сапраўдных, рэдагуемых слаёў — пацвярджае заўсёды вы",
    "Правяраемая якасць 3D-рэндэраў, вымераная на фіксаванай калекцыі сцэн",
    "Аб'яднаная крэатыўная бібліятэка: мазаікі, графікі, што зноў адкрываюцца і рэдагуюцца, анімаваныя іконкі з правераным паходжаннем",
    "Растучыя каталогі шаблонаў: куратарскія калекцыі, багацейшы каталог Planner і шаблоны супольнасці з іменнымі аўтарамі",
    "Шматразовыя стылі з ланцугом прыпісвання і калекцыі памяці, прыватныя па змаўчанні",
    "Разумнейшы імпарт: тэкст PSD застаецца тэкстам, слайды вяртаюцца рэдагуемымі",
    "Догляд за інтэрфейсам усюды: лягчэйшы дэшборд, апранутыя панелі",
    "Гаварыць на ўсіх мовах, абяцаных галоўнай старонкай, без прасочвання англійскай",
    "Супольнасць, што аддае: адчувальныя ўзнагароды, ахаваныя кантакты паміж творцамі і кліентамі, стужка, што цэніць якасць і разнастайнасць",
    "Камерцыйныя ШІ-мадэлі ў плане Pro, з лімітамі fair-use, якія трымаюць гэта ўстойлівым",
    "Сапраўдныя фотаздымкі прыбываюць у ўбудаваныя шаблоны: першая на месцы, наступныя прыйдуць, калі акно бясплатнай генерацыі зноў адкрыецца — жорсткая мяжа застаецца 50",
  ],
  prossimi: [
    {
      title: "Старонка шчырасці",
      text: "Чаго мы ніколі не пабудуем — без рэкламы, без продажу вашых даных, без пастак пры выхадзе — і чаго яшчэ не пабудавалі, з прычынай.",
    },
    {
      title: "Паведамляйце пра тое, што здаецца дрэнным",
      text: "Кнопка паведамлення на зваротных запытах і паведамленнях: мадэрацыя ўмешваецца, а той, хто паведаміў, атрымлівае адказ.",
    },
    {
      title: "Рамкі ў стылі Canva",
      text: "Любы замкнёны контур — у тым ліку SVG, які вы прыняселі — робіцца напаўняльнай рамкай, і перацягванне фатаграфіі выразае яе на месцы.",
    },
    {
      title: "Выразнейшае павелічэнне",
      text: "Павелічэнне, якое рэканструюе дэталь, а не расцягвае пікселі.",
    },
    {
      title: "AI-героі з асобнымі слаямі",
      text: "Генерыраваныя hero-візуалы, дзе загаловак, падзагаловак, кнопка і лагатып застаюцца рэдагуемымі — ніколі не запечаныя ў выяву.",
    },
    {
      title: "Дызайн і друк 3D-выразак",
      text: "Праектуйце шаблон выразкі і адпраўляйце яго ў друк.",
    },
    {
      title: "Рэдакцыйны і сацыяльны каляндар",
      text: "Планаванне зместу ў часе, побач з інструментамі, што яго ствараюць.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sq" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sq
const sq: ContenutiRoadmap = {
  metaTitle: "Fjala e hapur · Immaginia",
  metaDescription: "Çfarë bën Immaginia tashmë, çfarë po ngjitemi dhe çfarë do të ndërtojmë më pas: gjendja, prioritetet dhe funksionet e ardhshme.",
  navNovita: "Të reja",
  navEsplora: "Eksploro",
  navBeta: "Provo beta-n",
  badgePubblicata: "Versioni i publikuar",
  badgeAnteprima: "Paraparje lokale",
  badgeRoadmap: "Fjalimi i rrugës",
  badgeAggiornata: "Përditësuar",
  dataAggiornamento: "10 shtator 2026",
  titolo: "Një produkt krijues më i pasur, më i thjeshtë dhe më i besueshëm.",
  sottotitolo: "Kjo faqe tregon rezultate, prioritete dhe drejtimin e produktit. Nuk publikon njerëz, të dhëna financiare të brendshme, kredenciale, incidente operacionale ose detaje konfidenciale të infrastrukturës.",
  revisioneServita: "Rishikimi i shërbyer:",
  verificaProduzione: "Kontrollo në prodhim",
  colonnaLiveEyebrow: "Drejtpërdrejt",
  colonnaLiveTitolo: "I disponueshëm tani",
  colonnaCorsoEyebrow: "Prioritet",
  colonnaCorsoTitolo: "Po ngjitet",
  consegneEyebrow: "Dorëzuar",
  consegneTitolo: "Dorëzuar, me datë",
  consegneTesto: "Çdo rresht më poshtë gjenerohet nga i njëjti regjistrim pune që drejton projektin — kurrë i shkruar me dorë, kështu që kjo faqe nuk mund të largohet nga e vërteta. Datat janë data dorëzimi. Edhe riparimet janë renditur: një regjistër që pranon dhe rregullon ndërton më shumë besim se një që vetëm feston.",
  consegneSenzaData: "më parë",
  direzioneEyebrow: "Drejtimi i produktit",
  direzioneTitolo: "Çfarë vjen më pas",
  direzioneTesto: "I qasemi këtyre blloqeve në hapa të verifikueshëm, duke dhënë përparësi cilësisë, sigurisë, aksesueshmërisë dhe një përvoje të qëndrueshme.",
  ticketEyebrow: "Nga biletat tuaja",
  ticketTitolo: "Kërkuar nga komuniteti",
  ticketTesto: "Kërkesat e publikuara rishkruhen dhe moderohen përpara se të shfaqen këtu. Tregojmë përmbajtjen e propozimit, kurrë atë që e dërgoi.",
  piede: "Immaginia është në beta të hapur. Auditimet teknike, të dhënat personale, informacioni financiar i brendshëm dhe detajet e sigurisë mbeten jashtë fjalimit publik.",
  disponibile: [
    "Redaktues vizual me shumë faqe me tekst, imazhe, forma, shtresa, drejtim, historik dhe kopjim ndërmjet projekteve",
    "Formate për rrjete sociale, shtyp, prezantime, dokumente, hero web dhe fushata të koordinuara",
    "Eksportim në PNG, JPG, WebP, PDF, SVG, PPTX dhe JSON të projektit",
    "Gjenerim i ndihmuar imazhesh dhe projektesh, me retush dhe mjete kontrolli cilësie",
    "Brand Kit, paleta, fonte, shabllone, dosje, të preferuara dhe një bibliotekë personale",
    "Grafikë, tabela, QR dhe barkod, diagrame dhe krijim në masë nga të dhënat",
    "Studio lokal video me kohëzim, tekst, muzikë, filtra, shpejtësi dhe kalime",
    "Panele, komente, rishikime, versione dhe lidhje të mbrojtura për punë të përbashkët",
    "Galeri, portofol, profile, kritikë e strukturuar dhe mjete zbulimi",
    "PWA e instalueshme, ndërfaqe mobile, temë e errët dhe mbështetje shumëgjuhëshe",
    "Ndarje e projektit në WhatsApp me lidhje rishikimi gati, drejt nga menyja Ndaj",
    "Kod QR i projektit i shfaqur nga menyja Ndaj, me shkarkim PNG opsional",
    "Emrat e shtresave të dukshëm në panelin e shtresave, me riemërtim të vetin",
    "Grupim dhe çgrupim drejt nga paneli i shtresave",
    "Gjendja e ruajtjes me një vështrim: ruajtur, duke u ruajtur ose dështoi, me riprovim me një klik",
  ],
  inCorso: [
    "Video Studio: kohëzim me shumë pista, import zeri, reel automatik dhe publikim i drejtpërdrejtë në rrjete sociale",
    "Një hyrje e qartë për AI-në në redaktues, me furça retushe të qarta — shto, hiq, ringjyros",
    "Magic Start dhe kanvas me AI: nga një faqe boshe në një propozim të parë me shtresa reale, të modifikueshme — e konfirmon gjithmonë ti",
    "Cilësi e verifikueshme për renderime 3D, e matur në një koleksion fiksed skenash",
    "Një bibliotekë krijuese e unifikuar: mozaikë, grafikë që rihapen dhe modifikohen, ikona animuar me prejardhë të verifikuar",
    "Katalogë shabllonesh në rritje: koleksione të përziera, një katalog Planner më të pasur dhe shabllone komuniteti me kontribues me emër",
    "Stile të ripërdorshme me zinxhir atribucioni dhe koleksione kujtesë private si parazgjedhje",
    "Import më i zgjuar: teksti i PSD-së mbetet tekst, sllajdet kthehen të modifikueshme",
    "Kujdes për ndërfaqen kudo: një panel më i lehtë, panele më të rregullta",
    "Të flasësh çdo gjuhë që faqja kryesore premton, pa rrjedhje anglisht",
    "Një komunitet që kthen: shpërblime që ndjehen, kontakte të mbrojtura midis krijuesve dhe klientëve, një feed që vlerëson cilësinë dhe shumëllojshmërinë",
    "Modele AI komerciale në planin Pro, me kufij përdorimi të drejtë që e mbajnë të qëndrueshme",
    "Fotot reale po arrijnë në shabllonet e integruara: e para është brenda, të tjerat vijnë kur dritarja e gjenerimit falas rihapet — tava e fortë mbetet 50",
  ],
  prossimi: [
    {
      title: "Faqja e sinqeritetit",
      text: "Çfarë nuk do të ndërtojmë kurrë — pa reklama, pa shitjen e të dhënave tuaja, pa kurtha në dalje — dhe çfarë nuk kemi ndërtuar ende, me arsyen.",
    },
    {
      title: "Raporto çfarë duket keq",
      text: "Një buton raportimi në kërkesat e kontaktit dhe mesazhe: moderimi ndërhyn, dhe ai që raportoi merr përgjigje.",
    },
    {
      title: "Korniza në mënyrën Canva",
      text: "Çdo formë e mbyllur — përfshirë një SVG që sjell — bëhet kornizë që mbushet, dhe tërheqja e një fotoje e pret aty për aty.",
    },
    {
      title: "Zmadhim më i mprehtë",
      text: "Zmadhim që rindërton detajin në vend të shtrirjes së pikselave.",
    },
    {
      title: "Hero me AI dhe shtresa të veçanta",
      text: "Vizualë hero të prodhuar ku titulli, nëntitulli, butoni dhe logotë qëndrojnë të modifikueshme — kurrë të pjekura në imazh.",
    },
    {
      title: "Dizajno dhe printo prerje 3D",
      text: "Dizajno një shabllon prerjeje dhe dërgoje në shtyp.",
    },
    {
      title: "Kalendari editorial dhe social",
      text: "Planifikimi i përmbajtjes në kohë, pranë mjeteve që e krijojnë.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ca" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ca
const ca: ContenutiRoadmap = {
  metaTitle: "Full de ruta públic · Immaginia",
  metaDescription: "Què fa Immaginia ja, què consolidem i què construirem després: estat, prioritats i funcions properes.",
  navNovita: "Novetats",
  navEsplora: "Explora",
  navBeta: "Prova la beta",
  badgePubblicata: "Versió publicada",
  badgeAnteprima: "Vista prèvia local",
  badgeRoadmap: "Full de ruta",
  badgeAggiornata: "Actualitzat",
  dataAggiornamento: "10 de setembre de 2026",
  titolo: "Un producte creatiu més ric, més simple i més fiable.",
  sottotitolo: "Aquesta pàgina mostra resultats, prioritats i direcció del producte. No publica persones, dades financeres internes, credencials, incidents operatius ni detalls confidencials de la infraestructura.",
  revisioneServita: "Revisió servida:",
  verificaProduzione: "Comprova-ho en producció",
  colonnaLiveEyebrow: "En directe",
  colonnaLiveTitolo: "Disponible ara",
  colonnaCorsoEyebrow: "Prioritat",
  colonnaCorsoTitolo: "Es consolida",
  consegneEyebrow: "Lliurat",
  consegneTitolo: "Lliurat, amb data",
  consegneTesto: "Cada línia de sota es genera del mateix registre de treball que guia el projecte — mai escrita a mà, així aquesta pàgina no pot allunyar-se de la veritat. Les dates són dates de lliurament. També hi ha les reparacions: un registre que admet i corregeix genera més confiança que un que només celebra.",
  consegneSenzaData: "abans",
  direzioneEyebrow: "Direcció del producte",
  direzioneTitolo: "Què ve després",
  direzioneTesto: "Abordem aquests blocs en etapes verificables, donant prioritat a la qualitat, la seguretat, l'accessibilitat i una experiència coherent.",
  ticketEyebrow: "Dels vostres tiquets",
  ticketTitolo: "Sol·licitat per la comunitat",
  ticketTesto: "Les sol·licituds publicades es reescriuen i es moderen abans de aparèixer aquí. Mostrem el contingut de la proposta, mai qui la va enviar.",
  piede: "Immaginia és en beta oberta. Les auditories tècniques, les dades personals, la informació financera interna i els detalls de seguretat queden fora del full de ruta públic.",
  disponibile: [
    "Editor visual multipàgina amb textos, imatges, formes, capes, alineació, històric i còpia entre projectes",
    "Formats per a xarxes, impressió, presentacions, documents, herois web i campanyes coordinades",
    "Exportació a PNG, JPG, WebP, PDF, SVG, PPTX i JSON del projecte",
    "Generació assistida d'imatges i projectes, amb retoc i eines de control de qualitat",
    "Kit de marca, paletes, tipografies, plantilles, carpetes, preferits i una biblioteca personal",
    "Gràfics, taules, codis QR i de barres, diagrames i creació massiva a partir de dades",
    "Estudi de vídeo local amb línia de temps, text, música, filtres, velocitat i transicions",
    "Taules, comentaris, revisions, versions i enllaços protegits per treballar plegats",
    "Galeria, portafoli, perfils, crítica estructurada i eines de descoberta",
    "PWA instal·lable, interfície mòbil, tema fosc i suport multilingüe",
    "Compartir un projecte per WhatsApp amb enllaç de revisió a punt, des del menú Comparteix",
    "Un codi QR del projecte visible des del menú Comparteix, amb descàrrega PNG opcional",
    "Noms de capes visibles al panell de capes, amb canvi de nom propi",
    "Agrupar i desfer la agrupació des del panell de capes",
    "Estat del desat d'una ullada: desat, desant o fallat, amb reintent d'un clic",
  ],
  inCorso: [
    "Video Studio: línia de temps multipista, importació d'àudio, reels automàtics i publicació directa a xarxes",
    "Un punt d'entrada clar per a la IA a l'editor, amb pinzells de retoc explícits — afegir, treure, recolorejar",
    "Magic Start i un llenç amb IA: d'una pàgina en blanc a una primera proposta de capes reals i editables — sempre confirmes tu",
    "Qualitat verificable per als renders 3D, mesurada en una col·lecció fixa d'escenes",
    "Una biblioteca creativa unificada: mosaic, gràfics que es tornen a obrir i editar, icones animades amb procedència verificada",
    "Catàlegs de plantilles en creixement: col·leccions curades, un catàleg Planner més ric i plantilles de la comunitat amb col·laboradors amb nom",
    "Estils reutilitzables amb cadena d'atribució i col·leccions de memòria privades per defecte",
    "Importació més intel·ligent: el text del PSD segueix sent text, les diapositives tornen editables",
    "Cura de la interfície per tot arreu: un tauler més lleuger, panells més ordenats",
    "Parlar totes les llengües que promet la pàgina d'inici, sense fuites d'anglès",
    "Una comunitat que retorna: recompenses que es senten, contactes protegits entre creadors i clients, un fil que valora qualitat i varietat",
    "Models d'IA comercials dins del pla Pro, amb límits d'ús just que el mantenen sostenible",
    "Fotografies reals aterren a les plantilles integrades: la primera hi és, les següents arriben quan la finestra de generació gratuïta es reobri — el límit dur segueix sent 50",
  ],
  prossimi: [
    {
      title: "La pàgina de l'honestedat",
      text: "El que no construiríem mai — sense anuncis, sense vendre les teves dades, sense trampes en sortir — i el que encara no hem construït, amb el motiu.",
    },
    {
      title: "Informa del que sembli incorrecte",
      text: "Un botó d'informe a les peticions de contacte i missatges: la moderació hi entra, i qui ho informa rep resposta.",
    },
    {
      title: "Marcos a la manera Canva",
      text: "Qualsevol forma tancada — inclosa una SVG que portis — es converteix en un marc que pots omplir, i arrossegar-hi una foto la retalla al lloc.",
    },
    {
      title: "Ampliació més nítida",
      text: "Una ampliació que reconstrueix el detall en comptes d'estirar píxels.",
    },
    {
      title: "Herois amb IA i capes separades",
      text: "Visuals generats on el títol, el subtítol, el botó i el logotip segueixen editables — mai cuits a la imatge.",
    },
    {
      title: "Disseny i impressió de retalls 3D",
      text: "Dissenyar una plantilla de retall i enviar-la a imprimir.",
    },
    {
      title: "Calendari editorial i social",
      text: "Planificar contingut en el temps, al costat de les eines que el creen.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "eu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica eu
const eu: ContenutiRoadmap = {
  metaTitle: "Publiko ibilbidea · Immaginia",
  metaDescription: "Immaginiak dagoeneko egiten duena, finkatzen ari garena eta hurrengotik eraikiko duguna: egoera, lehentasunak eta datozen funtzioak.",
  navNovita: "Berriak",
  navEsplora: "Arakatu",
  navBeta: "Probatu beta",
  badgePubblicata: "Argitaratutako bertsioa",
  badgeAnteprima: "Aurrebista lokala",
  badgeRoadmap: "Ibilbidea",
  badgeAggiornata: "Eguneratuta",
  dataAggiornamento: "2026ko irailaren 10a",
  titolo: "Produktu sortzaile aberatsago, sinpleago eta fidagarriago bat.",
  sottotitolo: "Orri honek emaitzak, lehentasunak eta produktuaren norabidea erakusten ditu. Ez ditu pertsonak, barneko finantza-datuak, kredentzialak, operazio-istripuak edo azpiegituraren xehetasun konfidentzialak argitaratzen.",
  revisioneServita: "Zerbitzatutako berrikuspena:",
  verificaProduzione: "Egiaztatu ekoizpenetan",
  colonnaLiveEyebrow: "Zuzenean",
  colonnaLiveTitolo: "Orain eskuragarri",
  colonnaCorsoEyebrow: "Lehentasuna",
  colonnaCorsoTitolo: "Konsolidatzen",
  consegneEyebrow: "Entregatuta",
  consegneTitolo: "Entregatuta, datarekin",
  consegneTesto: "Beheko lerro bakoitza proiektua gidatzen duen lan-erregistro beretik sortzen da — inoiz eskuz idatzita ez, orri honek ezin du egiatik alde egin. Datak entrega-datak dira. Konponketak ere zerrendatuta daude: onartzen eta konpontzen duen erregistroak konfiantza gehiago sortzen du festa bakarrik egiten duena baino.",
  consegneSenzaData: "lehenago",
  direzioneEyebrow: "Produktuaren norabidea",
  direzioneTitolo: "Zer dator hurrengoan",
  direzioneTesto: "Bloke hauei ekiten diegu egiaztagarriko urratsetan, kalitateari, segurtasunari, irisgarritasunari eta esperientzia koherenteari lehentasuna emanez.",
  ticketEyebrow: "Zure tiketetatik",
  ticketTitolo: "Komunitateak eskatua",
  ticketTesto: "Argitaratutako eskaerak birformulatzen eta moderatzen dira hemen agertu aurretik. Proposamenaren edukia erakusten dugu, inoiz ez nork bidali zuen.",
  piede: "Immaginia beta irekian dago. Audit teknikoak, datu pertsonalak, barneko finantza-informazioa eta segurtasun-xehetasunak publiko ibilbidearen kanpo daude.",
  disponibile: [
    "Orrialde anitzeko editore bisuala, testuarekin, irudiekin, formekin, geruzez, lerrokaduraz, historiaz eta proiektuen arteko kopiatzearekin",
    "Formatuak sare sozialetarako, inprimatzeko, aurkezpenetarako, dokumentuetarako, web-heros eta koordinatutako kanpainetarako",
    "PNG, JPG, WebP, PDF, SVG, PPTX eta proiektuaren JSONera esportatzea",
    "Irudien eta proiektuen lagundutako sorkuntza, retushe eta kalitate-kontrol tresnekin",
    "Brand Kit, paletak, letra-tipoak, txantiloiak, karpetak, gogokoak eta liburutegi pertsonala",
    "Grafikoak, taulak, QR eta barra-kodeak, diagramak eta datuetatik sorkuntza masiboa",
    "Lokal bideo-estudioa denbora-lerroarekin, testuarekin, musikarekin, iragazkiekin, abiadurarekin eta trantsizioekin",
    "Taulek, iruzkinek, berrikuspenek, bertsioek eta babestutako loturek elkarlana egiteko",
    "Galeria, portafolioa, profilak, kritika egituratua eta aurkitzeko tresnak",
    "Instalagarri den PWA, mugikorraren interfazea, gai iluna eta hizkuntza anitzeko euskarria",
    "Proiektu bat WhatsAppen partekatzea prest dagoen berrikuspen-estekarekin, zuzenean Partekatu menutik",
    "Proiektuaren QR kodea Partekatu menuan erakusten, PNG deskarga aukerarekin",
    "Geruzen izenak ikusgai geruza-panelean, izen pertsonalizatuarekin",
    "Taldekatzea eta desegitea zuzenean geruza paneletik",
    "Gordetzeko egoera begi batez: gordeta, gordetzen edo huts egin du, klik batekin berriro saiatuz",
  ],
  inCorso: [
    "Video Studio: hainbat pistatako denbora-lerroa, audio inportazioa, reel automatikoak eta zuzeneko argitalpena sare sozialetan",
    "AIrako sarrera argi bat editorean, retushe-pintzel esplizituekin — gehitu, kendu, koloreztatu berriro",
    "Magic Start eta AI oihala: orrialde huts batetik benetako, editagarri diren geruzez osatutako lehen proposamen batera — beti zu baieztatzen duzu",
    "3D errendatzeen kalitate egiaztagarria, eszena-bilkura finko batean neurtua",
    "Sortzaile liburutegi bateratua: mosaikoak, berriz ireki eta edita daitezkeen grafikoak, jatorria egiaztatutako animaturiko ikonoak",
    "Hazten ari diren txantiloi-katalogoak: kuratutako bildumak, Planner katalogo aberatsagoa eta izena duten komunitateko txantiloiak",
    "Atribuzio-katea duten berrerabilgarri estiloen eta defautz pribatuak diren memoria-bilkuren",
    "Adimentsuago inportatzea: PSD testua testu izaten jarraitzen du, diapostrak editagarri bueltatzen dira",
    "Interfazearen zaintza nonahi: dashboard arinagoa, paneel garbiagoak",
    "Hasierako orriak agertzen dituen hizkuntza guztietan hitz egitea, ingelesik isuri gabe",
    "Itzultzen duen komunitate bat: sentitzen diren sariak, sortzaile eta bezeroen arteko kontaktu babestuak, kalitatea eta aniztasuna baliotsutzat dituen jarioa",
    "Pro planoko AI modelo komertzialak, usage justuko mugekin, jasangarri mantentzen dituztenak",
    "Benetako argazkiak sartzen ari dira txantiloi integratuetan: lehenengoa barruan dago, hurrengoak iristen dira doako sorkuntzaren leihoa berriz irekitzen denean — muga gogorra 50etan mantentzen da",
  ],
  prossimi: [
    {
      title: "Zintzasunaren orria",
      text: "Ez dugu inoiz eraikiko — iragarkirik gabe, zure datuen salmentarik gabe, irteerako amarrurik gabe — eta oraindik eraiki ez duguna, arrazoia esanda.",
    },
    {
      title: "Salatu oker dudala iruditzen zaizuna",
      text: "Salaketa-botoia kontaktu eskaeretan eta mezuetan: moderazioa sartzen da, eta salatzaileari erantzuna itzultzen zaio.",
    },
    {
      title: "Markoak Canva modura",
      text: "Itxitako forma bakoitza — dakartzan SVG barne — betetzeko marko bihurtzen da, eta argazkia hara arrastatzean bertan mozten du.",
    },
    {
      title: "Ziurrago handitzea",
      text: "Xehetasuna berreraikitzen duen handitzea, pixelei tira egin beharrean.",
    },
    {
      title: "AI-heroiak geruza bananduekin",
      text: "Sortutako hero-bisualak, non izenburua, azpititulua, botoia eta logotipoa editagarri mantentzen diren — inoiz irudian eginda.",
    },
    {
      title: "3D mozketak diseinatu eta inprimatu",
      text: "Mozketa-txantiloi bat diseinatu eta inprimatzera bidali.",
    },
    {
      title: "Argitalpen eta gizarte-egutegia",
      text: "Edukiak denboran zehar planifikatzea, sortzen duten tresnen ondoan.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ga" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ga
const ga: ContenutiRoadmap = {
  metaTitle: "Léarscáil phoiblí · Immaginia",
  metaDescription: "Cad a dhéanann Immaginia cheana féin, cad atá muid ag daingniú agus cad a thógfaimid ar aghaidh: stádas, tosaíochtaí agus feidhmeanna atá le teacht.",
  navNovita: "Nuacht",
  navEsplora: "Déan iniúchadh",
  navBeta: "Bain triail as an beta",
  badgePubblicata: "Build foilsithe",
  badgeAnteprima: "Réamhamharc áitiúil",
  badgeRoadmap: "Léarscáil",
  badgeAggiornata: "Nuashonraithe",
  dataAggiornamento: "10 Meán Fómhair 2026",
  titolo: "Táirge cruthaitheach níos saibhre, níos simplí agus níos iontaofa.",
  sottotitolo: "Taispeánann an leathanach seo torthaí, tosaíochtaí agus treo an táirge. Ní fhoilsíonn sé daoine, sonraí airgeadais inmheánacha, dintióireacha, teagmhais oibríochtúla ná sonraí faoi rún na bonneagair.",
  revisioneServita: "Athbhreithniú seirbhíse:",
  verificaProduzione: "Seiceáil an táirgeadh",
  colonnaLiveEyebrow: "Beo",
  colonnaLiveTitolo: "Ar fáil anois",
  colonnaCorsoEyebrow: "Tosaíocht",
  colonnaCorsoTitolo: "Á neartú",
  consegneEyebrow: "Seachadtha",
  consegneTitolo: "Seachadtha, le dáta",
  consegneTesto: "Gintear gach líne thíos ón gclár oibre céanna a threoraíonn an tionscadal — ní scríofa riamh de láimh, mar sin ní féidir leis an leathanach seo druidim ón bhfírinne. Is dátaí seachadta iad na dátaí. Tá na deisiúcháin liostáilte freisin: tógann clár a admhaíonn agus a dheisíonn níos mó muiníne ná ceann a cheiliúrann amháin.",
  consegneSenzaData: "roimhe seo",
  direzioneEyebrow: "Treo an táirge",
  direzioneTitolo: "Cad a thagann chugainn",
  direzioneTesto: "Déanaimid láimhseáil na mbloic seo i gcéimeanna inrialaithe, ag tabhairt tosaíochta do cháilíocht, slándáil, inrochtaineacht agus eispéireas comhsheasmhach.",
  ticketEyebrow: "Ó do thicéid",
  ticketTitolo: "Iarrtha ag an bpobal",
  ticketTesto: "Ath scríobhtar agus modhraítear iarratais phoiblí sula dtaispeántar iad anseo. Taispeánaimid inneach an mholtais, ach ní riamh cé a sheol é.",
  piede: "Tá Immaginia i mbeta oscailte. Fanann na hiniúchtaí teicniúla, sonraí pearsanta, faisnéis airgeadais inmheánach agus sonraí slándála amach as léarscáil phoiblí.",
  disponibile: [
    "Eagarthóir amhairc il-leathanaigh le téacs, íomhánna, cruthanna, ciseail, ailíniú, stair agus cóipeáil idir tionscadail",
    "Formáidí do na meáin shóisialta, cló, láithreoirí, doiciméid, laochra gréasáin agus feachtais chomhordaithe",
    "Easpórtáil go PNG, JPG, WebP, PDF, SVG, PPTX agus JSON an tionscadail",
    "Giniúint cabhrach íomhánna agus tionscadal, le retouching agus uirlisí rialaithe cáilíochta",
    "Brand Kit, palettaí, clófhoirne, teimpléid, fillteáin, ceanáin agus leabharlann phearsanta",
    "Cairteacha, táblaí, QR agus códanna barrais, léaráidí agus cruthú mástórach ó shonraí",
    "Stúideo físe áitiúil le líne ama, téacs, ceol, scagairí, luas agus aistrithe",
    "Boird, tuairimí, athbhreithnithe, leaganacha agus naisc chosanta le obair le chéile",
    "Gailearaí, portfóilió, próifílí, eas namharc struchtúrtha agus uirlisí fionnuachta",
    "PWA inshuiteáilte, comhéadan soghluaiste, téema dorcha agus tacaíocht ilteangach",
    "Roinnt tionscadail ar WhatsApp le nasc athbhreithnithe réidh, díreach ón roghnchlár roinnt",
    "Cód QR an tionscadail le feiceáil ón roghchlár Comhroinnt, le íoslódáil roghnach PNG",
    "Ainmneacha siseil infheicthe sa phainéal siseal, le athainmniú saincheaptha",
    "Grúpáil agus díghrúpáil díreach ón bpainéal siseal",
    "Stádas sábhála ar an gcéad spléach: sábháilte, á shábháil nó theip air, le triail arís i gceann cliceáil",
  ],
  inCorso: [
    "Video Studio: líne ama il-rian, allmhairí fuaime, reels uathoibríocha agus foilsitheoireacht dhireach ar na líonraí sóisialta",
    "Ionad isteach amháin soiléir do AI san eagarthóir, le scuaba retouching follasaí — cuir leis, bain, athdhath",
    "Magic Start agus AI-canbhás: ó leathanach folamh go dtí an chéad mholadh de chisealaí fíor, in-eagarthóir — deimhníonn tusa i gcónaí",
    "Cáilíocht dheimhnitheach do 3D-renders, tástáilte ar bhailiúchán seasta radharcanna",
    "Leabharlann chruthaitheach aontaithe: mósaicigh, cairteacha is féidir a athoscailt agus a chur in eagar, deilfíní beo le hús a dhearbhú",
    "Catalógaí teimpléad atá ag fás: bailiúcháin cúrála, catalóg Planner níos saibhre agus teimpléid pobail le rannpháirtithe ainmnithe",
    "Stíleanna in-athúsáide le slabhra tuilleamhair agus bailiúcháin chuimhne príobháideacha de réir réamhshocraithe",
    "Iompórtáil níos cliste: téacs PSD fanann téacs, sleamhnáin thagann siad ar ais in-eagarthóir",
    "Cúram comhéadain in áit ar bith: dashboard níos éadroime, panail níos néata",
    "Ag caint gach teanga a gheallann an baile, gan sceitheadh Béarla",
    "Pobal a thugann ar ais: luachanna is féidir a mhothú, teagmháis chosanta idir chruthaitheoirí agus cliaint, fothrach a luachálann cáilíocht agus éagsúlacht",
    "Múnlaí AI tráchtála laistigh den phlean Pro, le teorainneacha fair-use a choinníonn sé in-marthanach",
    "Fíor-ghrianghraif ag teacht i dtír sna teimpléid inbhuanaithe: tá an chéad cheann istigh, tiocfaidh na cinn eile nuair a osclóidh an fhuinneog saor in aisce arís — fanann an t-uasbhruach ar 50",
  ],
  prossimi: [
    {
      title: "An leathanach ionracais",
      text: "Cad nach dtógfaimid riamh — gan fógraí, gan do shonraí a dhíol, gan gialla ar an mbealach amach — agus cad nach bhfuil tógtha againn fós, leis an bhfáth.",
    },
    {
      title: "Tuairiscigh a mhothaíonn mícheart",
      text: "Cnaipe tuairiscithe ar iarratais teagmhála agus teachtaireachtaí: téann modhnóireacht i gceannas, agus faigheann an duine a thuairiscigh freagra.",
    },
    {
      title: "Frámaí ar an mbealach Canva",
      text: "Éiríonn gach cruth dúnta — SVG a thugann tú leat ina measc — ina fráma is féidir a líonadh, agus tarraingíonn tú grianghraf chuige bearrtar é ar an gceathrú.",
    },
    {
      title: "Méadú níos géire",
      text: "Méadú a atógann an mioneilimint in áirt a shíneadh picteilíní.",
    },
    {
      title: "AI-heroí le ciseail ar leithligh",
      text: "Amharchaipéisí ginte áit a bhfanann teideal, fotheidil, cnaipe agus lógó in-eagarthóir — riamh bácáilte sa pictiúr.",
    },
    {
      title: "Dear agus print 3D gearrthóga",
      text: "Dear teimpléad gearrtha agus seol é go cló.",
    },
    {
      title: "Féilire eagarthóireachta agus sóisialta",
      text: "Pleanáil ábhar thar am, in aice leis na huirlisí a chruthaíonn é.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "mt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica mt
const mt: ContenutiRoadmap = {
  "metaTitle": "Ir-Roadmap Pubblika · Immaginia",
  "metaDescription": "X'Immaginia diġà tagħmel, x'qed nissaħħu u x'qed nibnu mbagħad: l-istat, l-prijoritajiet u l-karatteristiċi li ġejjin.",
  "navNovita": "X'ġdid",
  "navEsplora": "Esplora",
  "navBeta": "Ipprova l-beta",
  "badgePubblicata": "Bini ppubblikat",
  "badgeAnteprima": "Prevista lokali",
  "badgeRoadmap": "Roadmap",
  "badgeAggiornata": "Aġġornata",
  "dataAggiornamento": "14 ta' Settembru 2026",
  "titolo": "Prodott kreativ aktar rikk, aktar sempliċi u aktar affidabbli.",
  "sottotitolo": "Din il-paġna turi r-riżultati, l-prijoritajiet u d-direzzjoni tal-prodott. Mhix tippubblika persuni, dejta finanzjarja interna, kredenzjali, inċidenti operattivi jew dettalji ta' infrastruttura kunfidenzjali.",
  "revisioneServita": "Reviżjoni moqdija:",
  "verificaProduzione": "Iċċekkja l-produzzjoni",
  "colonnaLiveEyebrow": "Live",
  "colonnaLiveTitolo": "Disponibbli issa",
  "colonnaCorsoEyebrow": "Priorità",
  "colonnaCorsoTitolo": "Qed tiġi msaħħa",
  "consegneEyebrow": "Consegnat",
  "consegneTitolo": "Consegnat, bil-jiem",
  "consegneTesto": "Kull linja hawn taħt tiġi ġenerata mill-istess ġurnal tax-xogħol li jmexxi l-proġett — miktuba qatt b'id, biex din il-paġna ma tista' tieħu 'l bogħod mill-verità. Id-data hija d-data tal-konsegna. It-tiswijiet jidhru wkoll: reġistru li jammetti u jissewwi jibni aktar fiduċja minn wieħed li jfakbar biss.",
  "consegneSenzaData": "qabel",
  "direzioneEyebrow": "Direzzjoni tal-prodott",
  "direzioneTitolo": "X'ġejjin",
  "direzioneTesto": "Aħda dawn il-blokki fi stadji li jistgħu jiġu vverifikati, bħall-prijorità għall-kwalità, is-sigurtà, l-aċċessibbiltà u l-esperjenza konsistenti.",
  "ticketEyebrow": "Mit-talbiet tiegħek",
  "ticketTitolo": "Mitlub mill-komunità",
  "ticketTesto": "It-talbiet ppubblikati huma riscritti u moderati qabel ma jidhru hawn. Nuru l-kontenut tal-proposta, qatt min bagħtha.",
  "piede": "Immaginia tinsab f'beta miftuħa. L-awditi tekniċi, id-dejta personali, l-informazzjoni finanzjarja interna u d-dettalji tas-sigurtà jibqaw barra mir-roadmap pubblika.",
  "disponibile": [
    "Editur viżiv ta' paġni multipli bil-test, stampi, forom, saffi, allinjament, kronoloġija u kopja bejn il-proġetti",
    "Formati għas-soċjal, it-tipografija, il-preżentazzjonijiet, id-dokumenti, l-eroi tal-web u l-kampjni koordinati",
    "Esportazzjoni għal PNG, JPG, WebP, PDF, SVG, PPTX u JSON tal-proġett",
    "Ġenerazzjoni mgħejnuna ta' stampi u proġetti, bl-għodda tat-tiswija u l-kontroll tal-kwalità",
    "Brand Kit, paletti, tipi, mudelli, karciera, preferiti u librerija personali",
    "Graff, tabelli, QR u barkodi, diagrammi u kreazzjoni f'data partita",
    "Video Studio lokali b'linja ta' żmien, mużika, filtri, veloċità u transizzjonijiet",
    "Bords, kummenti, reviżjonijiet, verżjonijiet u ħoloq protetti biex taħdem flimkien",
    "Gallerija, portafollju, profili, kritika strutturata u għodda ta' skoperta",
    "PWA installabbli, interfaċċja għat-telefon, temi skuri u appoġġ multilingwi",
    "Qsim ta' proġett fuq WhatsApp b'ħolqa ta' reviżjoni lesta, dirett mill-menu Qsim",
    "Kodiċi QR tal-proġett murija fuq l-iskrin mill-menu Qsim, b'niżżel PNG fakultattiv",
    "Ismijiet tas-saffi viżibbli fil-pannell tas-Saffi, b'tibdil tal-isem",
    "Grupp u żarmar dirett mill-pannell tas-Saffi",
    "Stat tas-salvagwaja f'daqqa: issalvat, qed isalva jew falla, b'riprova f'klik wieħed",
  ],
  "inCorso": [
    "Video Studio: linja ta' żmien b'pisti multipli, importazzjoni ta' awdjo, reels awtomatiċi u pubblikazzjoni diretta fis-soċjal",
    "Punt ta' dħul wieħel għall-AI fl-editur, blpinelli ta' ritok ikjarati — żid, neħħi, ibdel il-kulur",
    "Magic Start u canvas AI: minn paġna vojta għall-ewwel proposta magħmula minn saffi veri u li jistgħu jinbidlu — dejkonfermi int",
    "Kwalità verifikabbli għal renderings 3D, imkejla fuq kollezzjoni fissata ta' xenarji",
    "Librerija kreativa unifikata: mużajk, grafOffi li jistgħu jerġgħu jinfetħu u jinbidlu, ikoni animati bi preġenza verifikata",
    "Katalgi ta' mudelli li jikbru: kollezzjonijiet magħżula, katalgu Planner aktar rikk, u mudelli tal-komunità b'kontributuri imsemmija",
    "Stili riutilizabbli b'katina ta' attribuzzjoni, u kollezzjonijiet ta' memorja privati b'default",
    "Importazzjoni u reflow aktar intelliġenti: test PSD li jibqa' test, diapositives li jerġgħu lura editabbli, layouts li jadattaw meta jinbidel il-format",
    "Kura tal-interfaċċja 'l kullimkien: dashboard aktar ħafif, pannelli aktar ordnati",
    "Titkellem kull lingua li l-paġna ewlenija twiegħed, bla tqila tal-Ingliż",
    "Komunità li tirritorna: premji li tistgħu tħossuhom, kunatti protetti bejn ħlejjaq u klijenti, feed li japprezza l-kwalità u l-varjetà",
    "Mudelli AI kummerċjali fil-pjan Pro, bil-limiti ta' użu ġust li jżommuha sostenibbli",
    "Ritratti veri qedin jaslu fil-mudelli integrati: l-ewwel waħda daħħlet, li jmiss jiġi meta jerġa' jinfetaħ it-tieqa ta' ġenerazzjoni bla ħlas — it-tnaqqis jibqa' f'50",
  ],
  "prossimi": [
    {
      title: "Ingħedbu u vetturi AI aktar preċiżi",
      text: "Ingħedbu li jibnu d-dettall minflok jestendi pixxels, u triq minn stampa għal grafika vettorjali editabbli.",
    },
    {
      title: "Disegni AI tal-eroi b'saffi separati",
      text: "Stampi tal-eroi ġenerati fejn it-titlu, is-sottotitolo, il-buttuna u l-logo jibqgħu editabbli — qatt miktuba fl-istampa.",
    },
    {
      title: "Disinja u istampa 3D die-cut",
      text: "Disinja mudell die-cut u ħdu għall-istampa.",
    },
    {
      title: "Kalendarju editorjali u soċjali",
      text: "Ippjana l-kontenut fuq iż-żmien, ħdejn l-għodda li joħolquh.",
    },
    {
      title: "Mill-proġett għall-mudell għall-komunità",
      text: "Aqsam proġett bħala mudell b'kunsens espliċitu, pubblikazzjoni riveduta u rtir li qatt ma jmessa kopji ta' nies oħra.",
    },
    {
      title: "Tiswijiet awdjo aktar fondi",
      text: "Tqatà ta' clip fin-nofs, drag preċiż u pisti multipli.",
    },
    {
      title: "Mużika: tara x'inhi tilgħab",
      text: "Tlejjixa rotanti timmarka l-pista li qied tilgħab, u barra tal-progress li tniżżel imur 'l quddiem jew 'l wara fil-kanzunetta.",
    },
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "is" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica is
const is: ContenutiRoadmap = {
  "metaTitle": "Opinber vegvísir · Immaginia",
  "metaDescription": "Það sem Immaginia gerir þegar, það sem við erum að styrkja og það sem verður byggt næst: staða, forgangur og væntanlegir eiginleikar.",
  "navNovita": "Nýtt",
  "navEsplora": "Kanna",
  "navBeta": "Prófa beta-útgáfuna",
  "badgePubblicata": "Útgefin útgáfa",
  "badgeAnteprima": "Staðbundin forskoðun",
  "badgeRoadmap": "Vegvísir",
  "badgeAggiornata": "Uppfært",
  "dataAggiornamento": "14. september 2026",
  "titolo": "Skapandi vöra sem er ríkari, einfaldari og áreiðanlegri.",
  "sottotitolo": "Þessi síða sýnir niðurstöður, forgang og stefnu vörunnar. Hún birtir ekki manneskjur, innri fjármálaupplýsingar, auðkenni, rekstraratvik eða trúnaðarupplýsingar um innviði.",
  "revisioneServita": "Yfirferð aðgengileg:",
  "verificaProduzione": "Athugaðu framleiðsluna",
  "colonnaLiveEyebrow": "Beint",
  "colonnaLiveTitolo": "Fáanlegt núna",
  "colonnaCorsoEyebrow": "Forgangur",
  "colonnaCorsoTitolo": "Í þróun",
  "consegneEyebrow": "Afhent",
  "consegneTitolo": "Afhent, með dagsetningum",
  "consegneTesto": "Sérhver lína hér fyrir neðan er mynduð úr sama vinnubók og reisir verkefninu — aldrei skrifuð í hönd, svo þessi síða getur ekki missti sig frá sannleikanum. Dagsetningarnar eru afhendingardagar. Viðgerðir eru einnig taldar upp: skráning sem viðurkennir og lagar skapar meira traust en sú sem aðeins lofar.",
  "consegneSenzaData": "fyrr",
  "direzioneEyebrow": "Stefna vörunnar",
  "direzioneTitolo": "Hvað kemur næst",
  "direzioneTesto": "Við takum á þessa kafla í sannanlegum skrefum, með forgang að gæðum, öryggi, aðgengi og samræmdri upplifun.",
  "ticketEyebrow": "Frá beiðnum ykkar",
  "ticketTitolo": "Beitt af samfélaginu",
  "ticketTesto": "Birtar beiðnir eru endurskrifaðar og yfirgnættar áður en þær birtast hér. Við sýnum innihald tillögunnar, aldrei hvern sendi hana.",
  "piede": "Immaginia er í opinni betaútgáfu. Tæknilegar skoðanir, persónuupplýsingar, innri fjármálaupplýsingar og öryggisupplýsingar halda sig utan á opinbera vegvísinum.",
  "disponibile": [
    "Fjölsíðna vinnusvæði með texta, myndum, formum, lögum, jöfnun, ferilskrá og afritun milli verkefna",
    "Snið fyrir samfélagsmiðla, prentun, kynningar, skjöl, vefhetjur og samræmdar herferðir",
    "Útflutningur í PNG, JPG, WebP, PDF, SVG, PPTX og verkefnis-JSON",
    "Aðstoðuð myndun mynda og verkefna, með úrbótum og gæðaeftirliti",
    "Brand Kit, litaspjöld, letur, sniðmát, möppur, eftirlæti og persónulegt safn",
    "Grafnið, töflur, QR og strikamerki, skýringarmyndir og magnsköpun úr gögnum",
    "Staðbundið myndbandsstúdíó með tímalínu, tónlist, síum, hraða og yfirsendingum",
    "Taflor, athugasemdir, yfirferð, útgáfur og verndaðir tenglar fyrir samvinnu",
    "Gallerí, eignasafn, prófílar, uppbyggð gagnrýni og uppgötvanartól",
    "Uppsetjanleg PWA, farsímaviðmót, dökkt þema og fjölmálsþjónusta",
    "Deiling verkefnis á WhatsApp með tiltökum yfirferðartengli, beint úr deilingarvalmyndinni",
    "QR-kóði verkefnis sýndur á skjá úr deilingarvalmyndinni, með valkvæðri PNG-niðurhalun",
    "Nöfn laga sýnileg í lagalistanum, með sérsniðinni endurnefningu",
    "Hópun og afhópun beint úr lagalistanum",
    "Vistunarstaða í einu sæti: vistað, í vistun eða bilað, með endurtekningu á einum smelli",
  ],
  "inCorso": [
    "Myndbandsstúdíó: fjölbrautartímalína, hljóðinnflutningur, sjálfvirk myndskeið og bein birting á samfélagsmiðlum",
    "Einn skýr inngangur að gervigreind í ritlinum, með skýrum úrbótarpenslum — bæta við, fjarlægja, litabreyta",
    "Magic Start og gervigreindardúkur: frá tómum blaðsíðu til fyrstu tillögu úr raunverulegum, breytanlegum lögum — þú staðfestir alltaf",
    "Sannanleg gæði fyrir 3D-myndir, mæld á föstum safni aðstæðna",
    "Sameinað skapandi safn: mósak, töflur sem má opna og breyta, hreyfimyndir með sannanlegum uppruna",
    "Vaxandi sniðmátasafn: valin söfn, ríkari Planner-safn og samfélags-sniðmát með nefndum höfundum",
    "Endurnýtanlegir stílar með rekjanlega uppruna, og minningasöfn sem eru einkabyggð sem sjálfgefið",
    "Snjallari innflutningur og endurflæði: PSD-texti sem helst texti, glærur sem koma til baka breytanlegar, útlit aðlagast þegar sniðið breytist",
    "Útgáfuviðmót víðsvegar: léttari mælaborð, skipulagðari valmyndir",
    "Að tala hvert tungumál sem forsíðan lofar, án ensku að leka inn",
    "Samfélag sem gefur aftur: verðlaun sem finnast, verndað tengsl milli skapara og viðskiptavina, fréttastreymur sem metur gæði og fjölbreytni",
    "Verslunargervigreindarlíkön í Pro-áskriftinni, með sanngjörnum notkunarmörkum sem gera hana sjálfbæra",
    "Raunverulegar myndir koma í innbyggðu sniðmátin: fyrsta er komin, næsta kemur þegar hagstæði myndunargluggi opnast — hámarkið er 50",
  ],
  "prossimi": [
    {
      title: "Betri stækkun og gervigreindarvigur",
      text: "Stækkun sem endurgerir smáatriði í stað þess að teygja myndir, og leið frá mynd til breytanlegrar vigurmyndar.",
    },
    {
      title: "Gervigreindar hetjuhönnun með aðskilin lög",
      text: "Mynduð hetjumyndir þar sem titill, undirtitill, hnappur og merki eru breytanleg — aldrei bakuð í myndina.",
    },
    {
      title: "Hönnun og prentun á 3D-snið",
      text: "Hannaðu sniðmát fyrir 3D-snið og sendu í prentun.",
    },
    {
      title: "Fræðslu- og samfélagsdagatal",
      text: "Skipulagðu efni yfir tíma, hjá tólum sem búa það til.",
    },
    {
      title: "Frá verkefni til sniðmáts til samfélags",
      text: "Deildu verkefni sem sniðmát með skýru samþykki, yfirferð útgáfu og tilkall sem aldrei snýr öðrum eintökum.",
    },
    {
      title: "Dýptari hljóðúrbætur",
      text: "Klipping á miðjum hljóðklippu, nákvæm drátt og margar brautir.",
    },
    {
      title: "Tónlist: þú sérð hvað spilar",
      text: "Snúnandi glói merkir lag sem spilar, og draganleg framvindustika gerir kleift að fara fram eða til baka í laginu.",
    },
  ],
};

/** Le lingue che hanno un testo scritto a mano. Tutte le altre appoggiano `en`. */
export const CONTENUTI: Record<string, ContenutiRoadmap> = { en, it, es, fr, de, pt, ru, zh, ar, ja, ko, nl, pl, el, sv, da, no, fi, cs, sk, hu, ro, bg, hr, sl, et, lv, lt, uk, be, sq, ca, eu, ga, mt, is };

/**
 * VOCE 186 — i locale entrati con il meccanismo `scripts/traduci-roadmap.mjs`
 * la cui traduzione ASSISTITA non è ancora stata riletta da una persona.
 * Il comando `verifica <locale>` toglie da qui. La lista vuota = tutto verificato.
 */
export const BOZZE_NON_VERIFICATE: readonly string[] = ["es","fr","de","pt","ru","zh","ar","ja","ko","nl","pl","el","sv","da","no","fi","cs","sk","hu","ro","bg","hr","sl","et","lv","lt","uk","be","sq","ca","eu","ga","mt","is"];

/** La lingua base. Non e' un ripiego: e' la lingua nativa del prodotto. */
export const LINGUA_BASE = "en";

/**
 * Dal codice lingua ai contenuti, con ripiego sull'inglese.
 *
 * Accetta sia `it` sia `it-IT`: `LANDING_LOCALES[...].language` restituisce
 * la forma lunga (`pt-BR`), il cookie quella corta. Guardare solo le prime due
 * lettere le fa combaciare senza una seconda tabella da tenere allineata.
 */
export const contenutiPerLingua = (lingua: string | null | undefined): ContenutiRoadmap => {
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  return CONTENUTI[corta] ?? CONTENUTI[LINGUA_BASE];
};

/** Le lingue tradotte davvero, per le prove e per il censimento. */
export const LINGUE_TRADOTTE = Object.keys(CONTENUTI);
