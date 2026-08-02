// Telaio condiviso delle pagine /modelli (header + footer + JSON-LD).
//
// Header e footer sono saliti in `features/marketing/site-chrome.tsx` il 2/8,
// quando il confronto con Canva è diventato la seconda pagina a chiederli: qui
// resta il solo ri-export, così i percorsi di importazione dei modelli non
// cambiano. Vedi il commento in cima a quel file per il perché.
export { SiteHeader, SiteFooter } from "@/features/marketing/site-chrome";

// Blocco JSON-LD (dati strutturati per Google). Server-only.
// Il blocco JSON-LD sta in `components/json-ld.tsx` dal 1/8: e' l'unico posto
// che disattiva `react/no-danger`, e c'e' un budget sul loro numero.
export { JsonLd } from "@/components/json-ld";
