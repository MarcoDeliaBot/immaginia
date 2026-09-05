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
  dataAggiornamento: "10 September 2026",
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
    "Video Studio: a multi-track timeline, automatic reels and direct publishing to social networks",
    "One clear entry point for AI in the editor, with explicit retouch brushes — add, remove, recolour",
    "Magic Start: from a blank page to a first proposal made of real, editable layers — you always confirm",
    "Verifiable quality for 3D renders, measured on a fixed collection of scenes",
    "A unified creative library: mosaics, charts you can reopen and edit, animated icons with verified provenance",
    "Growing template catalogues: curated collections, a richer Planner catalogue, and community templates with named contributors",
    "Reusable styles with a chain of attribution",
    "Smarter import: PSD text that stays text, slides that come back editable",
    "Interface care across the board: tidier panels",
    "Speaking every language the home page promises, with no English leaking through",
    "A community that gives back: rewards you can feel, a feed that values quality and variety",
    "Commercial AI models inside the Pro plan, with fair-use limits that keep it sustainable",
    "Real photos are landing in the built-in templates: the first one is in, the next ones arrive as the free generation window reopens — the hard cap stays at 50",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "The honesty page",
      text: "What we will never build — no ads, no selling your data, no traps on the way out — and what we have not built yet, told with the reason.",
    },
    {
      title: "Report what feels wrong",
      text: "A report button on contact requests and messages: moderation steps in, and the person who reported hears back.",
    },
    {
      title: "Frames, the Canva way",
      text: "Any closed shape — including an SVG you bring — becomes a frame you can fill, and dragging a photo onto it clips the photo in place.",
    },
    {
      title: "Sharper upscaling",
      text: "Upscaling that reconstructs detail instead of stretching pixels.",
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
  dataAggiornamento: "10 settembre 2026",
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
    "Studio Video: timeline a più tracce, reel automatici e pubblicazione diretta sulle reti sociali",
    "Un ingresso solo per l'AI dentro l'editor, con pennelli di ritocco espliciti — aggiungi, togli, ricolora",
    "Magic Start: dal foglio bianco a una prima proposta fatta di livelli veri e modificabili — confermi sempre tu",
    "Qualità verificabile dei render 3D, misurata su una raccolta fissa di scene",
    "Una libreria creativa unificata: mosaici, grafici che si riaprono e si modificano, icone animate con provenienza verificata",
    "Cataloghi di modelli che crescono: collezioni curate, un catalogo Planner più ricco e template della community con i loro autori",
    "Stili riusabili con la catena di attribuzione",
    "Import più intelligenti: i testi dei PSD restano testo, le diapositive tornano modificabili",
    "Cura dell'interfaccia dappertutto: schermate verificate da telefono, pannelli in ordine, gerarchia del testo più chiara e contrasti misurati",
    "Parlare davvero tutte le lingue che la home promette, senza inglese che sfugge",
    "Una community che restituisce: ricompense che si sentono, un feed che premia qualità e varietà",
    "I modelli AI commerciali dentro il piano Pro, con limiti d'uso equi che lo rendono sostenibile",
    "Le fotografie vere entrano nei template pronti: la prima è dentro, le prossime arrivano appena la finestra gratuita di generazione si riapre — il tetto resta fermo a 50",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "La pagina dell'onestà",
      text: "Cosa non faremo mai — niente pubblicità, niente vendita dei tuoi dati, niente trappole all'uscita — e cosa non abbiamo ancora, detto col motivo.",
    },
    {
      title: "Segnala ciò che non va",
      text: "Un pulsante «segnala» sulle richieste di contatto e sui messaggi: la moderazione interviene e chi ha segnalato riceve risposta.",
    },
    {
      title: "Cornici alla Canva",
      text: "Qualsiasi forma chiusa — anche una SVG portata da te — diventa una cornice da riempire, e trascinando la foto sulla forma si incornicia al volo.",
    },
    {
      title: "Ingrandimento più nitido",
      text: "Un ingrandimento che ricostruisce il dettaglio invece di stirare i pixel.",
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
    "Traducción completa de imágenes y OCR que reconoce la fuente original además de las palabras",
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
    "Traduction complète des images et OCR qui reconnaît la police d'origine autant que les mots",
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
    "Vollständige Bildübersetzung und OCR, das die Originalschrift ebenso erkennt wie die Worte",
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
    "Tradução completa de imagens e OCR que reconhece a fonte original além das palavras",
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
    "Полный перевод изображений и OCR, узнающий оригинальный шрифт, а не только слова",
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
    "完整的图像翻译，以及能识别原始字体的 OCR 文字识别",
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

/** Le lingue che hanno un testo scritto a mano. Tutte le altre appoggiano `en`. */
export const CONTENUTI: Record<string, ContenutiRoadmap> = { en, it, es, fr, de, pt, ru, zh };

/**
 * VOCE 186 — i locale entrati con il meccanismo `scripts/traduci-roadmap.mjs`
 * la cui traduzione ASSISTITA non è ancora stata riletta da una persona.
 * Il comando `verifica <locale>` toglie da qui. La lista vuota = tutto verificato.
 */
export const BOZZE_NON_VERIFICATE: readonly string[] = ["es","fr","de","pt","ru","zh"];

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
