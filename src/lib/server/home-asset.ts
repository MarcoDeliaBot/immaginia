// ─────────────────────────────────────────────────────────────────────────────
// IL CATALOGO DELLE IMMAGINI SCEGLIBILI (voce 44).
//
// «Asset selezionabili» vuol dire **scelti da un elenco**, e la differenza con
// un campo dove si scrive un indirizzo non è di comodità: è di sicurezza.
//
// Un campo libero accetta `https://qualunque-cosa/immagine.png`. Quell'immagine
// finirebbe sulla pagina più vista del sito, e ogni visitatore farebbe una
// richiesta a un server di terzi che non abbiamo scelto noi — cioè un
// segnalatore di visite che nessuno ha autorizzato, oltre a diventare un buco
// il giorno in cui quel dominio cambia padrone. Con un elenco, l'unica cosa che
// può finire in pagina è un file **nostro**.
//
// L'elenco si costruisce leggendo `public/`, non scrivendo a mano i nomi: una
// lista scritta a mano invecchia al primo file aggiunto.
// ─────────────────────────────────────────────────────────────────────────────

import fs from "fs";
import path from "path";

import {
  CARTELLE_IMMAGINI_AMMESSE,
  IMMAGINI_AMMESSE_SINGOLE,
  immagineAmmessa,
} from "@/lib/home-sezioni";

export interface AssetHome {
  /** Il percorso pubblico, es. `/templates/mega-sale.png`. */
  file: string;
  /** Come si chiama nel pannello. */
  etichetta: string;
  /** Quanto pesa, in kilobyte: si sceglie sapendo che cosa si carica addosso. */
  kb: number;
}

const ESTENSIONI = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".svg"]);

const etichettaDa = (file: string): string =>
  path
    .basename(file, path.extname(file))
    .replace(/[-_]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const pesoKb = (assoluto: string): number => {
  try {
    return Math.max(1, Math.round(fs.statSync(assoluto).size / 1024));
  } catch {
    return 0;
  }
};

/**
 * Le immagini fra cui si può scegliere.
 *
 * Non lancia mai: se `public/` non è leggibile — e in qualche ambiente di
 * esecuzione non lo è — si torna un elenco vuoto, e il pannello dice «nessuna
 * immagine disponibile» invece di crollare portandosi dietro l'intera console.
 */
export const catalogoImmagini = (): AssetHome[] => {
  const radice = path.join(process.cwd(), "public");
  const trovate: AssetHome[] = [];

  for (const cartella of CARTELLE_IMMAGINI_AMMESSE) {
    const assoluta = path.join(radice, cartella);
    let voci: string[] = [];
    try {
      voci = fs.readdirSync(assoluta);
    } catch {
      continue;
    }
    for (const voce of voci) {
      if (!ESTENSIONI.has(path.extname(voce).toLowerCase())) continue;
      const file = `${cartella}${voce}`;
      // ⚠️ Si ripassa dalla stessa guardia che userà il salvataggio: un file
      // che il catalogo propone ma il salvataggio scarta è un pannello che
      // mente, e si scopre solo premendo «pubblica».
      if (!immagineAmmessa(file)) continue;
      trovate.push({
        file,
        etichetta: etichettaDa(voce),
        kb: pesoKb(path.join(assoluta, voce)),
      });
    }
  }

  for (const file of IMMAGINI_AMMESSE_SINGOLE) {
    const assoluto = path.join(radice, file.slice(1));
    if (!fs.existsSync(assoluto)) continue;
    trovate.push({
      file,
      etichetta: etichettaDa(file),
      kb: pesoKb(assoluto),
    });
  }

  return trovate.sort((a, b) => a.file.localeCompare(b.file));
};
