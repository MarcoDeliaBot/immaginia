"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MANUTENZIONE — le operazioni che si fanno una volta (27/7).
//
// Migrazione del database e bonifica delle immagini stavano staccate in fondo
// al pannello, in mezzo alle cose di tutti i giorni. Sono lo stesso mestiere:
// si eseguono una volta, si guarda l'esito, e non si toccano piu'. Stando
// insieme si trovano insieme.
//
// E c'e' una ragione di misura, che vale la pena dire: `page.tsx` ha un budget
// bloccante ed era al tetto. Montare due pannelli invece di uno costava due
// righe che non c'erano. Un contenitore che ha senso di suo risolve tutte e
// due le cose — quel tetto esiste proprio per provocare questa scelta invece
// di far crescere il file un'altra volta.
// ─────────────────────────────────────────────────────────────────────────────
import { AdminBlocco } from "./admin-blocco";
import { AdminCestinoPanel } from "./admin-cestino-panel";
import { AdminMigratePanel } from "./admin-migrate-panel";
import { AdminOffloadPanel } from "./admin-offload-panel";
import { AdminRecoveryPanel } from "./admin-recovery-panel";
import { AdminStoragePanel } from "./admin-storage-panel";

// L'ORDINE E' CAMBIATO (28/7): il recupero delle immagini sta in cima ed e'
// l'unico aperto. E' quello che serve adesso — un guasto che ha toccato tredici
// progetti — mentre migrazione e bonifica si lanciano una volta e si
// dimenticano. Chi apre questa pagina oggi cerca le sue foto, non la migrazione.
//
// ── E ADESSO E' CHIUSO ANCHE LUI (2/8) ──
// Resta in cima, ma non piu' aperto. La ragione del 28/7 aveva una data
// dentro: «e' quello che serve ADESSO», per un guasto di quel giorno. Quel
// guasto e' chiuso da cinque giorni, e intanto il pannello aperto costava 1.259
// pixel — su un telefono, un'intera schermata e mezza di roba che nessuno sta
// cercando. Una scelta motivata da un'emergenza va rivista quando l'emergenza
// finisce, altrimenti non era una scelta: era un residuo. Se il guasto torna,
// riaprirlo e' un tocco — ed e' il primo titolo che si legge qui dentro.
export const AdminMaintenanceSection = ({ adminKey }: { adminKey: string }) => (
  <div className="space-y-3">
    <AdminRecoveryPanel adminKey={adminKey} />
    <AdminBlocco
      titolo="Migrazione database"
      sottotitolo="Dopo un rilascio: crea tabelle e colonne nuove. Sicura e ripetibile."
    >
      <AdminMigratePanel adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Immagini ancora dentro il database"
      sottotitolo="Bonifica una-tantum: sposta su storage le immagini dei progetti vecchi."
    >
      <AdminOffloadPanel adminKey={adminKey} />
    </AdminBlocco>
    {/* La voce 79. Sta fra le cose di manutenzione perche' e' lo stesso
        mestiere della migrazione: si guarda prima di agire, e non si tocca
        tutti i giorni.
        ⚠️ IL SOTTOTITOLO E' CAMBIATO L'8/8, e va tenuto vero. Diceva «conta e
        basta, non cancella niente» — giusto finche' il riquadro faceva solo la
        prova a vuoto, **falso** dal momento in cui dentro c'e' «Elimina
        definitivamente». Un'etichetta rassicurante sopra un pulsante che
        distrugge e' peggio di nessuna etichetta: e' quella che fa aprire il
        riquadro senza guardare. */}
    {/* ⚠️ SUBITO DOPO LA MIGRAZIONE, e non e' un caso: le tabelle del tetto
        nascono con le scritture CHIUSE, quindi chi ha appena migrato deve
        trovare qui il modo di aprirle senza cercarlo. */}
    <AdminBlocco
      titolo="Spazio su R2: apri o chiudi le scritture"
      sottotitolo="Il tetto che impedisce gli addebiti. Nasce chiuso: si apre dichiarando quanto spazio e' gia' occupato."
    >
      <AdminStoragePanel adminKey={adminKey} />
    </AdminBlocco>
    <AdminBlocco
      titolo="Cestino: guarda, poi cancella"
      sottotitolo="Prima conta che cosa sparirebbe. Poi, se vuoi, cancella davvero."
    >
      <AdminCestinoPanel adminKey={adminKey} />
    </AdminBlocco>
  </div>
);
