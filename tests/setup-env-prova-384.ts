// Il segreto finto DEVE esistere prima che il modulo della rotta venga
// importato (verifyAuth lo legge alla creazione della rotta di default).
process.env.AUTH_SECRET ??= "segreto-di-prova-384";
// fal.ai: la chiave finta per le prove (nessuna chiamata vera esce dal banco)
process.env.FAL_KEY ??= "chiave-di-prova";
