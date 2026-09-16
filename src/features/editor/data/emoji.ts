// ─────────────────────────────────────────────────────────────────────────────
// GLI EMOJI COME STICKER (voce 246, bucket 1 del censimento app).
//
// ── LA SCELTA, DETTA PERCHÉ È NEL FILE ──
// Il censimento (docs/RICERCA-APPS.md, bucket 1) metteva gli emoji tra le app
// gratuite a costo zero. La forma qui scelta è la meno rischiosa di tutte:
// gli emoji sono CARATTERI testuali resi dal font di sistema — niente
// immagini scaricate, niente set grafici da attribuire (Twemoji/Noto
// immagini avrebbero voluto credito CC-BY), niente chiave, niente rete. Il
// costo è zero per costruzione e nessun dato dell'utente esce dal browser.
//
// ── CRITERIO DELLA LISTA ──
// Curata a mano, ordine social-primo (reazioni, cuori, festa, gesti, volti,
// animali, cibo, oggetti): le prime righe sono quelle che una storia social
// usa davvero. Solo emoji a codice singolo, niente varianti di tono della
// pelle (l'utente le ha nel proprio font di sistema, dove il Sistema operativo
// le gestisce), niente sequenze ZWJ che certi font spezzano.
// ─────────────────────────────────────────────────────────────────────────────

/** I gruppi, in ordine: l'ordine È la curatela, le etichette no. */
export const EMOJI_GRUPPI: readonly { emoji: readonly string[] }[] = [
  {
    // reazioni e cuori: le più usate in assoluto
    emoji: [
      "🔥", "💯", "✨", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍",
      "⭐", "🌟", "💫", "🎉", "🎊",
    ],
  },
  {
    // volti ed emozioni
    emoji: [
      "😀", "😁", "😂", "🤣", "😊", "😍", "🥰", "😎", "🤩", "🥳", "😏",
      "😐", "😮", "😢", "😭", "😡", "🤔", "🤗", "🤫", "🤭", "😴", "🤒",
      "🤯", "🥶", "🥵", "😱", "🤠", "🥸",
    ],
  },
  {
    // gesti e persone
    emoji: [
      "👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "👏", "🙌", "🤝",
      "🙏", "💪", "👀", "🗣️", "🧠", "👶",
    ],
  },
  {
    // festa e lavoro
    emoji: [
      "🎂", "🎁", "🎈", "🥂", "🍾", "🎓", "🏆", "🎯", "🎮", "🎤",
      "🎬", "📸", "🎨", "🧩", "💡", "🔑",
    ],
  },
  {
    // natura e animali
    emoji: [
      "🌈", "🌞", "🌙", "🍀", "🌸", "🌺", "🌻", "🌹", "🐱", "🐶",
      "🦊", "🐻", "🐼", "🐨", "🦁", "🐸", "🐙", "🦋", "🐝", "🌵",
    ],
  },
  {
    // cibo
    emoji: [
      "🍕", "🍔", "🍟", "🌮", "🍿", "🍩", "🍪", "☕", "🍵", "🍺",
      "🍉", "🍓", "🥑", "🧀", "🍫", "🧁",
    ],
  },
  {
    // oggetti e viaggio
    emoji: [
      "📱", "💻", "📷", "🚗", "✈️", "🏠", "⚽", "🏀", "🎸", "🎹",
      "📚", "✏️", "💎", "🚀", "🕹️", "🧸",
    ],
  },
];

/** Tutti gli emoji, in ordine di gruppo: la griglia della vista. */
export const EMOJI_TUTTI: readonly string[] = EMOJI_GRUPPI.flatMap((g) => g.emoji);
