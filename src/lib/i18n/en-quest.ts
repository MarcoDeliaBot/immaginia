// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DI QUEST E ATTESTATI, FUORI DAL PACCHETTO INIZIALE (9/8, voce 32).
//
// ── PERCHE' ESISTONO QUI ──
// `en.ts` e' l'unico dizionario che sta nel pacchetto iniziale: e' il fallback
// SINCRONO di `t()`, quindi non si puo' caricare pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso.
//
// Queste 78 chiavi le usano il pannello Quest della Dashboard, le sfide, e le
// etichette degli attestati pubblici. **Nessun file dell'editor ne nomina una**,
// verificato prima di estrarle: se anche una sola fosse usata li', la
// registrazione dell'editor le rimetterebbe nel pacchetto iniziale e il
// guadagno sarebbe zero — e' la trappola descritta nel cancello che sorveglia
// questi pezzi.
//
// ── ⚠️ PERCHE' PROPRIO ADESSO ──
// La scala proporzionale delle foto (9/8) ha sforato il tetto del pacchetto
// dell'editor di 1.337 byte grezzi. La regola del progetto e' che il tetto non
// si alza: si paga il posto. Questo e' il posto, ed e' anche il pezzo piu'
// grosso che restava da portare fuori — 3.921 byte che l'editor non mostra mai.
//
// ── ⚠️ NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO ──
// Il tipo `TranslationKey` le include passando da `chiavi.ts`, che e' un file
// di soli tipi e non esiste a runtime. Se `en.ts` toccasse questo modulo anche
// solo con `import type`, webpack li terrebbe insieme e il risparmio sparirebbe.
// ─────────────────────────────────────────────────────────────────────────────
export const enQuest = {
  "quest.title": "Immaginia Quest",
  "quest.eyebrow": "Your creative journey",
  "quest.level": "Current level",
  "quest.next": "Next goal",
  "quest.progress": "{current} of {target}",
  "quest.completed": "{current} of {total} completed",
  "quest.trophyRoom": "Trophy Room",
  "quest.path.create": "Create",
  "quest.path.explore": "Explore",
  "quest.path.contribute": "Contribute",
  "quest.path.work": "Work",
  "quest.level.spark": "Spark",
  "quest.level.explorer": "Explorer",
  "quest.level.creator": "Creator",
  "quest.level.artisan": "Artisan",
  "quest.level.author": "Author",
  "quest.level.master": "Master",
  "quest.level.icon": "Icon",
  "quest.projects.1": "Create your first project",
  "quest.projects.5": "Create 5 projects",
  "quest.projects.10": "Create 10 projects",
  "quest.projects.20": "Create 20 projects",
  "quest.projects.50": "Create 50 projects",
  "quest.projects.100": "Create 100 projects",
  "quest.exports.1": "Complete your first export",
  "quest.exports.10": "Complete 10 exports",
  "quest.exports.50": "Complete 50 exports",
  "quest.opens.1": "Discover your first public design",
  "quest.opens.20": "Explore 20 public designs",
  "quest.opens.100": "Explore 100 public designs",
  "quest.likesGiven.1": "Give your first like",
  "quest.likesGiven.10": "Appreciate 10 designs",
  "quest.likesGiven.100": "Appreciate 100 designs",
  "quest.following.1": "Follow your first creator",
  "quest.following.10": "Follow 10 creators",
  "quest.activeDays.3": "Create or explore on 3 different days",
  "quest.activeDays.7": "Create or explore on 7 different days",
  "quest.commentsGiven.1": "Write your first constructive comment",
  "quest.commentsGiven.10": "Write 10 constructive comments",
  "quest.commentsGiven.50": "Write 50 constructive comments",
  "quest.likesReceived.1": "Receive your first like",
  "quest.likesReceived.10": "Receive likes from 10 people",
  "quest.likesReceived.100": "Receive likes from 100 people",
  "quest.commentsReceived.1": "Receive your first comment",
  "quest.commentsReceived.10": "Receive 10 comments",
  "quest.followers.1": "Gain your first follower",
  "quest.followers.10": "Gain 10 followers",
  "quest.published.1": "Publish your first design",
  "quest.published.5": "Publish 5 designs",
  "quest.published.20": "Build a portfolio of 20 designs",
  "quest.remixesGiven.1": "Complete your first remix",
  "quest.remixesGiven.5": "Complete 5 remixes",
  "quest.remixesReceived.1": "Have your work remixed once",
  "quest.remixesReceived.10": "Have your work remixed 10 times",
  "quest.remixesReceived.100": "Have your work remixed 100 times",
  "quest.challenge.title": "Challenges of the week",
  "quest.challenge.subtitle": "Three goals, the same for everyone, until Sunday.",
  "quest.challenge.week": "Week {week}",
  "quest.challenge.done": "{current} of {total} completed · {xp} XP earned",
  "quest.challenge.projects": "Start 2 new projects",
  "quest.challenge.exports": "Export 3 designs",
  "quest.challenge.published": "Publish a design in the gallery",
  "quest.challenge.comments": "Leave 3 useful comments",
  "quest.challenge.likes": "Like 10 designs you enjoyed",
  "quest.challenge.remix": "Reuse a public design as a template",
  "quest.challenge.opens": "Open 15 designs in the gallery",
  "quest.challenge.follow": "Follow 2 creators",
  "quest.certificate.title": "Verifiable certificates",
  "quest.certificate.subtitle": "Share the link: anyone can check the signature, no account needed.",
  "quest.certificate.open": "Open certificate",
  "quest.certificate.level": "Level reached",
  "quest.certificate.path": "Path completed",
  "quest.compact.open": "See missions",
  "quest.compact.close": "Close missions",
  "quest.compact.summary": "{xp} XP · {trophies} of {total} milestones",
  "quest.stat.missions": "Missions completed",
  "quest.stat.streak": "Streak",
  "quest.stat.next": "Next goal",
} as const;

