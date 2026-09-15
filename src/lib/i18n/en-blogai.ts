// ── VOCE 265 — le etichette del pannello «Crea con l'AI» del Blog (Admin).
// Gruppo estratto come gli altri (mcp, social, …): le chiavi EN stanno qui e
// il pannello chiama `registraDizionarioExtra`. Le altre 35 lingue le hanno
// nei loro dizionari (payload di scripts/i18n-add.mjs).
export const enBlogAi = {
  "blogAi.titolo": "Create with AI",
  "blogAi.nota": "The assistant writes a draft: you read it, change it and publish it yourself. It never publishes on its own.",
  "blogAi.argomento": "Topic",
  "blogAi.argomentoPlaceholder": "What is the article about? Who is it for? Why is it useful?",
  "blogAi.titoloArticolo": "Article title",
  "blogAi.tags": "Tags (comma separated)",
  "blogAi.parole": "How many words?",
  "blogAi.lingua": "In which language?",
  "blogAi.tono": "Tone",
  "blogAi.tonoProfessionale": "Professional",
  "blogAi.tonoAmichevole": "Friendly",
  "blogAi.tonoTecnico": "Technical",
  "blogAi.keyword": "Main SEO keyword (optional)",
  "blogAi.genera": "Generate the draft",
  "blogAi.testoInCorso": "Writing the article…",
  "blogAi.immagineInCorso": "Generating the images…",
  "blogAi.bozzaProna": "Draft saved: it is loaded in the editor below. Read it, change it, publish it yourself.",
  "blogAi.erroreModello": "The model did not answer (or answered off-format twice). Try again in a while.",
  "blogAi.immagineMancata": "One image failed: the draft was saved without it. You can add one by hand.",
  "blogAi.annulla": "Cancel",
} as const;

