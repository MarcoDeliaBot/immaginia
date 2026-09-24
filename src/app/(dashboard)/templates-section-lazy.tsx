"use client";

// LETTERA 462 (dieta): la sezione Modelli esce dal pacchetto iniziale della
// Dashboard e arriva DOPO la prima vernice (stesso gesto dei pannelli Quest,
// voce 82: ssr:false). È l'ultima sezione della pagina, sotto i progetti: la
// prima schermata non cambia (prova in docs/prove/462/), ma chi apre la
// Dashboard non paga più il suo codice per vedere i propri progetti.
import dynamic from "next/dynamic";

const TemplatesSection = dynamic(
  () => import("./templates-section").then((m) => m.TemplatesSection),
  { ssr: false, loading: () => null },
);
export { TemplatesSection };
