"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE COSE DI SISTEMA, CHIUSE (28/7) — Marco: «mi pulisci la pagina?».
//
// Pagine del sito, email in uscita e diagnostica dello storage stavano aperte
// in mezzo a tutto il resto: tre blocchi lunghi che si toccano una volta ogni
// tanto. Il costo l'abbiamo visto oggi — il pulsante che serviva c'era, ed era
// introvabile lo stesso.
//
// Stanno insieme perche' sono lo stesso mestiere (configurazione, non lavoro
// quotidiano) e chiuse perche' rare. E in un contenitore, non tre righe in
// `page.tsx`: quel file ha un budget bloccante ed era al tetto — la regola e'
// estrarre, non alzarlo. E' lo stesso rimedio gia' usato per la manutenzione.
// ─────────────────────────────────────────────────────────────────────────────
import { AdminBlocco } from "./admin-blocco";
import { AdminMisuraPanel } from "./admin-misura-panel";
import { AdminPagesEditor } from "./admin-pages-editor";
import { AdminSmtpPanel } from "./admin-smtp-panel";
import { AdminStoragePanel } from "./admin-storage-panel";
import { AdminAiPanel } from "./admin-ai-panel";
import { AdminPublishPanel } from "./admin-publish-panel";

export const AdminSystemSection = ({ adminKey }: { adminKey: string }) => (
  <div className="space-y-3">
    <AdminBlocco
      titolo="Pagine del sito"
      sottotitolo="Testi e tema delle pagine pubbliche."
    >
      <AdminPagesEditor adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Google Analytics"
      sottotitolo="Su quale proprieta' finiscono le visite. Vuoto = misurazione spenta."
    >
      <AdminMisuraPanel adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Email in uscita (SMTP)"
      sottotitolo="Si configura una volta. Aprilo se le email non partono."
    >
      <AdminSmtpPanel adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Diagnostica storage"
      sottotitolo="Quali variabili ci sono e se il bucket risponde."
    >
      <AdminStoragePanel adminKey={adminKey} />
    </AdminBlocco>
    {/* Blocco L9 (9/8): «quanto stiamo spendendo» era una domanda senza
        risposta, e un numero che nessuno vede si scopre dalla fattura. */}
    <AdminBlocco
      titolo="Consumi AI e interruttore"
      sottotitolo="Quanto abbiamo consumato questo mese, da dove viene, e le due leve per fermarlo."
    >
      <AdminAiPanel adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Pubblicazione da Linux"
      sottotitolo="Anteprime, via libera PRONTO e orario della pubblicazione ufficiale."
    >
      <AdminPublishPanel adminKey={adminKey} />
    </AdminBlocco>
  </div>
);
