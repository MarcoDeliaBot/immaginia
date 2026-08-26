// L'indirizzo del server e il browser nascono tutti e due in `e2e-base.mjs`
// (12/8). Qui c'era una seconda copia di `launchOptions` che leggeva
// `CHROMIUM_PATH` e basta: due definizioni della stessa cosa, e quella che
// sapeva meno era proprio la piu' usata. Questo file resta perche' una
// sessantina di prove importano da qui.
export { BASE_URL, launchOptions, percorsoBrowser, scattoDiagnostico } from "./e2e-base.mjs";
