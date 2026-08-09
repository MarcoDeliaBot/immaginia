"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SOLO SVILUPPO: i componenti della console admin, tutti insieme e in TUTTI i
// loro stati. In produzione risponde 404.
//
// ── PERCHE' ESISTE ──
// Un componente consegnato senza un posto dove guardarlo e' una funzione senza
// prova in browser, ed e' la lezione che in questo progetto e' costata tre
// consegne (27/7, il timbro clone). Qui ogni mattone della fase 3 e' reso nei
// suoi stati — a riposo, sotto il dito, con la messa a fuoco, premuto, spento,
// in salvataggio, fallito, vuoto — cosi' `smoke-admin-ui` puo' misurarli: gli
// stati che dipendono dal mouse nessuna prova automatica li vedrebbe mai.
//
// ⚠️ I DATI DI QUESTA PAGINA SONO DICHIARATAMENTE FINTI, e non escono da qui.
// E' l'unico posto della console dove e' giusto che lo siano: serve a guardare
// i componenti, non i numeri. Ogni componente accetta anche `null`, e la
// colonna «senza dati» qui sotto e' proprio la prova che lo dice invece di
// mostrare uno zero.
// ─────────────────────────────────────────────────────────────────────────────
import { notFound } from "next/navigation";
import { useState } from "react";

import "@/app/admin/admin-tema.css";
import "@/app/admin/admin-componenti.css";
import {
  Contrassegno,
  Filtro,
  Interruttore,
  Pannello,
  Pastiglia,
} from "@/app/admin/admin-ui-base";
import {
  CardNumero,
  GraficoArea,
  GraficoBarre,
  Misuratore,
  Scintilla,
} from "@/app/admin/admin-ui-numeri";
import { AdminMigratePanel } from "@/app/admin/admin-migrate-panel";
import { Tabella, type Colonna } from "@/app/admin/admin-ui-tabella";
import {
  Cassetto,
  Coppie,
  Dialogo,
  FornitoreAvvisi,
  useAvvisi,
} from "@/app/admin/admin-ui-livelli";

interface Riga {
  id: string;
  nome: string;
  email: string;
  piano: string;
  progetti: number;
}

const RIGHE: Riga[] = [
  { id: "a", nome: "Riga di prova A", email: "a@esempio.test", piano: "Pro", progetti: 12 },
  { id: "b", nome: "Riga di prova B", email: "b@esempio.test", piano: "Free", progetti: 3 },
];

const COLONNE: Colonna<Riga>[] = [
  { chiave: "nome", intestazione: "Nome" },
  { chiave: "email", intestazione: "Email" },
  {
    chiave: "piano",
    intestazione: "Piano",
    cella: (r) => (
      <Contrassegno tono={r.piano === "Pro" ? "accento" : "neutro"}>{r.piano}</Contrassegno>
    ),
  },
  { chiave: "progetti", intestazione: "Progetti", numerica: true },
];

const ANDAMENTO = [4, 6, 5, 9, 7, 12, 10, 14, 13, 18];

const Corpo = () => {
  const avvisi = useAvvisi();
  const [filtro, setFiltro] = useState("tutti");
  const [flag, setFlag] = useState(true);
  const [cassetto, setCassetto] = useState(false);
  const [dialogo, setDialogo] = useState(false);

  return (
    <div className="adm" style={{ minHeight: "100vh" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 20px 80px" }}>
        <p className="adm-eyebrow">Anteprima di sviluppo</p>
        <h2 style={{ marginTop: 8 }}>Componenti della console</h2>
        <p className="adm-meta" style={{ marginTop: 8 }} data-testid="avviso-finti">
          I dati di questa pagina sono finti e non escono da qui.
        </p>

        {/* ── ⚠️ IL PANNELLO DELLA MIGRAZIONE, PER POTERNE MISURARE I COLORI ──
            Non e' un componente di base come gli altri di questa pagina: sta
            qui perche' il suo riquadro di esito e' l'unica cosa che Marco legge
            dopo un rilascio, e fino al 9/8 **non c'era nessun posto dove
            guardarlo**. La sonda del contrasto misurava i token del tema su una
            pagina che il pannello non conteneva: sarebbe rimasta verde con
            qualunque classe scritta nel componente — cioe' provava un'altra
            cosa. Montandolo qui, la prova legge i colori dell'elemento VERO.
            La chiave e' finta e la chiamata la intercetta la prova. */}
        <Pannello titolo="Migrazione database" nota="Dopo un rilascio: crea tabelle e colonne nuove" style={{ marginTop: 24 }}>
          <div data-testid="demo-migrazione">
            <AdminMigratePanel adminKey="chiave-finta-di-anteprima" />
          </div>
        </Pannello>

        {/* ── segnali, in tutti i toni ── */}
        <Pannello titolo="Segnali" nota="Pastiglie e contrassegni" style={{ marginTop: 24 }}>
          <div className="adm-riga-demo" data-testid="demo-segnali">
            <Pastiglia>Neutro</Pastiglia>
            <Pastiglia tono="allerta">Sviluppo</Pastiglia>
            <Contrassegno tono="ok">Attivo</Contrassegno>
            <Contrassegno tono="allerta">In revisione</Contrassegno>
            <Contrassegno tono="guasto">Sospeso</Contrassegno>
            <Contrassegno tono="accento">Pro</Contrassegno>
            <Contrassegno tono="neutro" pallino={false}>
              Senza pallino
            </Contrassegno>
          </div>
        </Pannello>

        {/* ── filtri, sei stati ── */}
        <Pannello
          titolo="Filtri"
          nota="Sei stati, tutti visibili insieme"
          style={{ marginTop: 20 }}
        >
          <div className="adm-riga-demo" data-testid="demo-filtri">
            <Filtro attivo={filtro === "tutti"} onClick={() => setFiltro("tutti")}>
              Tutti
            </Filtro>
            <Filtro attivo={filtro === "pro"} onClick={() => setFiltro("pro")}>
              Pro
            </Filtro>
            <Filtro attivo={false} className="is-hover">
              Sotto il dito
            </Filtro>
            <Filtro attivo={false} className="is-focus">
              Messa a fuoco
            </Filtro>
            <Filtro attivo={false} className="is-active">
              Premuto
            </Filtro>
            <Filtro attivo={false} disabled>
              Spento
            </Filtro>
          </div>
        </Pannello>

        {/* ── pulsanti, tutti i tipi e gli stati ── */}
        <Pannello titolo="Comandi" nota="Un solo pieno per schermata" style={{ marginTop: 20 }}>
          <div className="adm-riga-demo" data-testid="demo-comandi">
            <button type="button" className="adm-btn adm-btn-primario">
              Primario
            </button>
            <button type="button" className="adm-btn adm-btn-primario is-hover">
              Primario sotto il dito
            </button>
            <button type="button" className="adm-btn adm-btn-secondario">
              Secondario
            </button>
            <button type="button" className="adm-btn adm-btn-fantasma">
              Fantasma
            </button>
            <button type="button" className="adm-btn adm-btn-guasto">
              Distruttivo
            </button>
            <button type="button" className="adm-btn adm-btn-primario" disabled>
              Spento
            </button>
            <button type="button" className="adm-btn adm-btn-secondario is-focus">
              Messa a fuoco
            </button>
          </div>
        </Pannello>

        {/* ── numeri, compreso il caso «non c'e'» ── */}
        <div className="adm-griglia-4" style={{ marginTop: 20 }} data-testid="demo-numeri">
          <CardNumero
            etichetta="Con variazione"
            valore="1.284"
            variazione={{ testo: "+12% sul mese", verso: "su" }}
            andamento={ANDAMENTO}
          />
          <CardNumero
            etichetta="In calo"
            valore="2,8"
            unita="%"
            variazione={{ testo: "-0,4 punti", verso: "giu" }}
          />
          <CardNumero etichetta="Senza variazione" valore="41" nota="Ultimi 30 giorni" />
          <CardNumero
            etichetta="Il server non lo espone"
            valore={null}
            nota="Nessun dato disponibile"
          />
        </div>

        <div className="adm-griglia-2" style={{ marginTop: 20 }}>
          <Pannello titolo="Grafico ad area" nota="SVG scritto a mano, nessuna libreria">
            <GraficoArea dati={ANDAMENTO} etichetta="Andamento di prova" />
          </Pannello>
          <Pannello titolo="Grafico a barre" nota="Quota sul totale">
            <GraficoBarre
              righe={[
                { etichetta: "Prima voce", valore: 42, testo: "42%" },
                { etichetta: "Seconda voce", valore: 28, testo: "28%" },
                { etichetta: "Terza voce con un nome lungo", valore: 11, testo: "11%" },
              ]}
            />
          </Pannello>
        </div>

        <Pannello titolo="Barra di consumo" nota="Viola verso fucsia" style={{ marginTop: 20 }}>
          <Misuratore valore={68} massimo={100} etichetta="Budget di prova" />
          <div style={{ marginTop: 16 }} data-testid="demo-misuratore-vuoto">
            <Misuratore valore={null} massimo={100} etichetta="Senza dati" />
          </div>
          <div style={{ marginTop: 16 }} className="adm-riga-demo">
            <span className="adm-meta">Scintilla da sola:</span>
            <Scintilla dati={ANDAMENTO} />
          </div>
        </Pannello>

        {/* ── tabella: piena, vuota, in caricamento ── */}
        <Pannello
          titolo="Tabella"
          nota="Sotto i 720px diventa schede"
          spaziatura={false}
          azione={
            <button type="button" className="adm-btn adm-btn-secondario adm-btn-sm">
              Esporta
            </button>
          }
          style={{ marginTop: 20 }}
        >
          <Tabella
            etichetta="Righe di prova"
            colonne={COLONNE}
            righe={RIGHE}
            chiaveRiga={(r) => r.id}
            onApri={() => setCassetto(true)}
          />
        </Pannello>

        <div className="adm-griglia-2" style={{ marginTop: 20 }}>
          <Pannello titolo="Tabella vuota" spaziatura={false}>
            <Tabella
              etichetta="Vuota"
              colonne={COLONNE}
              righe={[]}
              chiaveRiga={(r) => r.id}
            />
          </Pannello>
          <Pannello titolo="Tabella che carica" spaziatura={false}>
            <Tabella
              etichetta="In caricamento"
              colonne={COLONNE}
              righe={[]}
              chiaveRiga={(r) => r.id}
              caricamento
            />
          </Pannello>
        </div>

        {/* ── interruttori, quattro stati ── */}
        <Pannello titolo="Interruttori" nota="Quattro stati" style={{ marginTop: 20 }}>
          <div data-testid="demo-interruttori">
            <Interruttore
              acceso={flag}
              onChange={setFlag}
              etichetta="Acceso, e si puo' cambiare"
              descrizione="Premilo: cambia davvero."
            />
            <Interruttore acceso={false} etichetta="Spento" descrizione="A riposo." />
            <Interruttore
              acceso
              etichetta="In salvataggio"
              descrizione="Non si puo' premere due volte."
              stato="salvataggio"
            />
            <Interruttore
              acceso={false}
              etichetta="Non salvato"
              descrizione="Il server ha rifiutato."
              stato="errore"
            />
            <Interruttore acceso={false} etichetta="Chiuso a chiave" disabled />
          </div>
        </Pannello>

        {/* ── livelli ── */}
        <Pannello titolo="Livelli" nota="Cassetto, dialogo, avvisi" style={{ marginTop: 20 }}>
          <div className="adm-riga-demo">
            <button
              type="button"
              className="adm-btn adm-btn-secondario"
              data-testid="apri-cassetto"
              onClick={() => setCassetto(true)}
            >
              Apri il cassetto
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-guasto"
              data-testid="apri-dialogo"
              onClick={() => setDialogo(true)}
            >
              Azione distruttiva
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-secondario"
              data-testid="mostra-avviso"
              onClick={() => avvisi.mostra("Fatto: e' un avviso di prova.", "ok")}
            >
              Mostra un avviso
            </button>
          </div>
        </Pannello>
      </div>

      <Cassetto
        aperto={cassetto}
        onChiudi={() => setCassetto(false)}
        titolo="Riga di prova A"
        sottotitolo="a@esempio.test"
        piede={
          <>
            <button type="button" className="adm-btn adm-btn-secondario adm-btn-sm">Un&apos;azione</button>
            <button
              type="button"
              className="adm-btn adm-btn-guasto adm-btn-sm"
              onClick={() => setDialogo(true)}
            >
              Sospendi
            </button>
          </>
        }
      >
        <Coppie
          dati={[
            { nome: "Piano", valore: <Contrassegno tono="accento">Pro</Contrassegno> },
            { nome: "Progetti", valore: "12" },
            { nome: "Email", valore: "a@esempio.test" },
          ]}
        />
        <GraficoBarre righe={[{ etichetta: "Uso di prova", valore: 7, testo: "7" }]} />
      </Cassetto>

      <Dialogo
        aperto={dialogo}
        titolo="Sospendere l'account?"
        testo="E' un dialogo di prova: non succede niente."
        conferma="Sospendi"
        distruttivo
        onConferma={() => {
          setDialogo(false);
          avvisi.mostra("Confermato (per finta).", "ok");
        }}
        onAnnulla={() => setDialogo(false)}
      />
    </div>
  );
};

export default function AnteprimaComponentiAdmin() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }
  return (
    <FornitoreAvvisi>
      <Corpo />
    </FornitoreAvvisi>
  );
}
