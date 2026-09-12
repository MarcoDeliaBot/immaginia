// ─────────────────────────────────────────────────────────────────────────────
// VOCE 160 — L'AUDIO DEI PROGETTI CON DURATA (17/8).
//
// ── PERCHÉ «PROGETTO CON DURATA» E NON «STUDIO VIDEO» ──
// La regola è quella di Canva, decisa da Marco: l'audio esiste in tutto ciò
// che si RIPRODUCE — video oggi, presentazioni (141) e reel (4) domani — e
// non esiste nei progetti statici, dove il comando è assente, non spento.
// Questo modulo non sa che esiste uno Studio Video: conosce progetti che
// hanno una durata e dentro cui l'audio ha un tempo. Quando le presentazioni
// arriveranno, l'audio entra senza riscritture.
//
// ── I CINQUE COMANDI (e solo quelli) ──
// Taglio delle estremità trascinando, punto d'inizio sulla timeline, volume,
// dissolvenza in entrata e in uscita — e, dalla voce 165, il TAGLIO IN MEZZO:
// la traccia si divide al cursore in due che suonano (`dividiTraccia`). Il
// loop, la velocità e il tono restano nella voce del sorpasso, non qui.
//
// ── UNA TRACCIA DALLA UI, MOLTE DAL MODELLO ──
// Canva dà una traccia nelle slide e fino a 50 nei video: se inchiodassimo
// l'uno nel modello, ci chiuderemmo da soli la porta del sorpasso. Il modello
// è una LISTA; l'interfaccia di oggi ne mostra una. Le funzioni qui non hanno
// un «una sola» dentro: operano su una traccia, quante sono sono quante sono.
// ─────────────────────────────────────────────────────────────────────────────

/** Sotto questo tempo una traccia non si afferra più: lo stesso limite dei testi. */
export const MIN_DURATA_AUDIO = 0.2;

/**
 * Una traccia audio di un progetto con durata.
 *
 * `start` è l'istante SULLA TIMELINE in cui comincia a suonare; `trimIn` e
 * `trimOut` sono il taglio SULLA SORGENTE, in secondi del file originale.
 * I byte non stanno qui: `assetId` è il gancio al deposito locale, così il
 * documento resta piccolo e serializzabile.
 */
export interface TracciaAudio {
  readonly id: string;
  readonly assetId: string;
  readonly name: string;
  /** Istante sulla timeline del progetto, in secondi. */
  readonly start: number;
  /** Inizio del taglio sulla sorgente, in secondi. */
  readonly trimIn: number;
  /**
   * Fine del taglio sulla sorgente. `0` vuol dire «tutto il file»: è il valore
   * che nasce un file di cui non si conosce ancora la durata, e la pagina lo
   * guarisce appena la legge. Anche i progetti salvati ieri dalla musica di
   * una volta sola partono da qui.
   */
  readonly trimOut: number;
  /** 0..1 */
  readonly volume: number;
  /** Dissolvenza in entrata, secondi. */
  readonly fadeIn: number;
  /** Dissolvenza in uscita, secondi. */
  readonly fadeOut: number;
  /**
   * Voce 238 — l'attribuzione della musica libera, quando la traccia viene da
   * Openverse: la frase di credito che la licenza pretende (CC0 esime, CC-BY
   * no). Viaggia col documento e con l'export; assente sui caricamenti.
   */
  readonly crediti?: string;
  /** Voce 238 — la licenza in forma leggibile («CC0 1.0», «CC BY 4.0»), per
   *  il badge accanto alla traccia. Assente sui caricamenti. */
  readonly licenza?: string;
}

export const nuovaTraccia = (
  assetId: string,
  name: string,
): TracciaAudio => ({
  id: "a" + Math.random().toString(36).slice(2, 9),
  assetId,
  name,
  start: 0,
  trimIn: 0,
  trimOut: 0,
  volume: 0.8,
  fadeIn: 0,
  fadeOut: 0,
});

/**
 * La durata della porzione che suona. Con `trimOut` a zero (durata non ancora
 * letta) non si può sapere: si torna 0 e chi disegna la timeline lo tratta
 * come «barra da misurare appena il file dice la sua».
 */
export const durataTraccia = (t: TracciaAudio): number =>
  t.trimOut > t.trimIn ? t.trimOut - t.trimIn : 0;

/** Quando smette di suonare sulla timeline. */
export const fineTraccia = (t: TracciaAudio): number => t.start + durataTraccia(t);

const blocca = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

/**
 * PUNTO D'INIZIO: sposta la traccia sulla timeline. La traccia non comincia
 * prima di zero e non scappa oltre la fine del montaggio: da lì non si
 * recupera col mouse.
 */
export const spostaTraccia = (
  t: TracciaAudio,
  deltaSec: number,
  totale: number,
): { start: number } => {
  let start = blocca(t.start + deltaSec, 0, Math.max(0, totale));
  return { start };
};

/**
 * TAGLIO DELLE ESTREMITÀ, trascinando un bordo.
 *
 * Il bordo di INIZIO è il gesto più delicato: accorciare da sinistra vuol
 * dire che la traccia comincia più tardi E che la sorgente entra più avanti
 * — il contenuto resta quello che era, incorniciato più stretto. Il bordo di
 * FINE tocca solo `trimOut`. In entrambi i casi sotto `MIN_DURATA_AUDIO` non
 * si scende: una barra che non si afferra più non è un taglio, è un incidente.
 */
export const tagliaBordo = (
  t: TracciaAudio,
  bordo: "inizio" | "fine",
  deltaSec: number,
  durataSorgente = 0,
): Partial<TracciaAudio> => {
  const tetto = durataSorgente > 0 ? durataSorgente : Number.POSITIVE_INFINITY;
  if (bordo === "inizio") {
    // durata ancora sconosciuta: si sposta solo l'inizio, il taglio aspetta
    // che il file dica quanto dura
    if (durataTraccia(t) === 0) {
      return { start: Math.max(0, t.start + deltaSec) };
    }
    const min = -t.trimIn;
    const max = Math.min(
      durataTraccia(t) - MIN_DURATA_AUDIO,
      tetto - t.trimIn - MIN_DURATA_AUDIO,
    );
    const spostamento = blocca(deltaSec, min, Math.max(min, max));
    return {
      start: Math.max(0, t.start + spostamento),
      trimIn: t.trimIn + spostamento,
    };
  }
  // il segno è quello delle clip: delta POSITIVO allarga (il bordo va a
  // destra), delta NEGATIVO accorcia. Il tetto è la fine della sorgente:
  // un taglio non può allungarsi oltre il file che esiste.
  const min = t.trimIn + MIN_DURATA_AUDIO;
  const max = tetto === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : Math.max(min, tetto);
  return { trimOut: blocca(t.trimOut + deltaSec, min, max) };
};

/**
 * VOLUME con le dissolvenze applicate: il guadagno vero all'istante `t` della
 * timeline. Fuori dal tempo della traccia è zero — non «l'ultimo valore», che
 * all'uscita farebbe sentire la coda.
 *
 * L'anteprima e l'esportazione leggono lo STESSO calcolo da qui: se ognuno se
 * lo facesse da solo, il giorno in cui uno dei due cambia l'altro direbbe
 * un'altra cosa, e il file non sarebbe quello che l'anteprima ha promesso.
 */
export const volumeA = (t: TracciaAudio, istante: number): number => {
  const inizio = t.start;
  const fine = fineTraccia(t);
  if (istante < inizio || istante > fine || fine <= inizio) return 0;
  const dalVia = istante - inizio;
  const allaFine = fine - istante;
  const entrata = t.fadeIn > 0 ? Math.min(1, dalVia / t.fadeIn) : 1;
  const uscita = t.fadeOut > 0 ? Math.min(1, allaFine / t.fadeOut) : 1;
  return blocca(t.volume * entrata * uscita, 0, 1);
};

/**
 * Il filtro ffmpeg che cuoce la traccia nel file esportato: taglio, ritardo
 * rispetto al montaggio, volume e dissolvenze — nella riga che il filtro
 * `amix` aspetta. Puro: una stringa, uguale per lo stesso stato, così si può
 * provare senza eseguire ffmpeg nemmeno una volta.
 *
 * ⚠️ Le dissolvenze sono relative al PEZZO che suona (dopo `asetpts` il tempo
 * riparte da zero), non alla sorgente: scrivere gli istanti della sorgente è
 * l'errore che fa partire la dissolvenza quando non tocca a lei.
 */
export const filtroUscita = (t: TracciaAudio, ingresso: number): string => {
  const pezzi: string[] = [];
  if (t.trimOut > t.trimIn) {
    pezzi.push(`atrim=${t.trimIn.toFixed(3)}:${t.trimOut.toFixed(3)}`);
    pezzi.push("asetpts=N/SR/TB");
  }
  if (t.start > 0) {
    const ms = Math.round(t.start * 1000);
    pezzi.push(`adelay=${ms}|${ms}`);
  }
  if (t.volume < 1) {
    pezzi.push(`volume=${t.volume.toFixed(2)}`);
  }
  const durata = durataTraccia(t);
  if (t.fadeIn > 0) {
    pezzi.push(`afade=t=in:st=0:d=${t.fadeIn.toFixed(3)}`);
  }
  if (t.fadeOut > 0 && durata > 0) {
    const inizioUscita = Math.max(0, durata - t.fadeOut);
    pezzi.push(`afade=t=out:st=${inizioUscita.toFixed(3)}:d=${t.fadeOut.toFixed(3)}`);
  }
  return `[${ingresso}:a]${pezzi.join(",")}[a${t.id}]`;
};

/**
 * VOCE 165 — IL TAGLIO IN MEZZO: la traccia si divide al cursore in due che
 * suonano. La SINISTRA resta dove era e conserva l'id (è lei che resta
 * selezionata); la DESTRA nasce con un id nuovo, comincia dove finisce la
 * sinistra e riparte dal punto giusto della SORGENTE. Le dissolvenze
 * ripartono per metà (D2): l'entrata resta alla sinistra, l'uscita va alla
 * destra — una dissolvenza d'ingresso a metà brano non significa niente.
 * Volume, assetId, name, crediti e licenza viaggiano in entrambe.
 *
 * `null` se il taglio non c'entra: fuori da (inizio + MIN, fine − MIN) una
 * delle due metà non si afferrerebbe più, e un taglio che genera un incidente
 * non è un taglio. Con `trimOut` a zero (durata non letta) si usa
 * `durataSorgente`, se il chiamante la sa.
 */
export const dividiTraccia = (
  t: TracciaAudio,
  istante: number,
  durataSorgente = 0,
): [TracciaAudio, TracciaAudio] | null => {
  const durataNota =
    t.trimOut > t.trimIn
      ? durataTraccia(t)
      : durataSorgente > 0
        ? Math.max(0, durataSorgente - t.trimIn)
        : 0;
  if (durataNota <= 0) return null;
  const inizio = t.start + MIN_DURATA_AUDIO;
  const fine = t.start + durataNota - MIN_DURATA_AUDIO;
  if (istante <= inizio || istante >= fine) return null;
  const taglioSorgente = t.trimIn + (istante - t.start);
  const sinistra: TracciaAudio = { ...t, trimOut: taglioSorgente, fadeOut: 0 };
  const destra: TracciaAudio = {
    ...t,
    id: "a" + Math.random().toString(36).slice(2, 9),
    start: istante,
    trimIn: taglioSorgente,
    // una sorgente di cui non si sa ancora la fine (trimOut a zero) che ha
    // una metà destra non può restare «durata ignota»: la chiusura al file,
    // se il chiamante la sa, altrimenti resta aperta come prima.
    trimOut: t.trimOut > 0 ? t.trimOut : durataSorgente > 0 ? durataSorgente : 0,
    fadeIn: 0,
  };
  return [sinistra, destra];
};

/**
 * VOCE 165 — GLI ARGOMENTI DELL'EXPORT a N tracce: generalizza la riga
 * scritta a mano per la traccia unica. Un `-i` per ciascuna traccia (le metà
 * di un taglio possono puntare allo stesso file: ffmpeg lo legge due volte),
 * i filtri in catena e l'`amix` che somma voci + N audio. Puro: le prove lo
 * confrontano con gli argomenti di oggi senza eseguire ffmpeg.
 */
export const argomentiMix = (
  tracce: readonly TracciaAudio[],
  nomiFile: readonly string[],
): string[] => {
  const args: string[] = [];
  for (const nome of nomiFile) args.push("-i", nome);
  args.push(
    "-filter_complex",
    `${tracce.map((t, i) => filtroUscita(t, i + 1)).join(";")};[0:a]${tracce
      .map((t) => `[a${t.id}]`)
      .join("")}amix=inputs=${tracce.length + 1}:duration=first:dropout_transition=0[a]`,
    "-map", "0:v",
    "-map", "[a]",
  );
  return args;
};

// ── IL FORMATO DI USCITA: se non suona, si dice PRIMA ────────────────────────

export type FormatoUscitaDurata = "mp4" | "webm" | "gif" | "png";

/**
 * I formati che portano l'audio. Un progetto con durata che ha dell'audio ed
 * esce in uno degli altri NON suona: se chi esporta lo scegliesse in silenzio
 * il file arriverebbe muto e nessuno glielo avrebbe detto. Il controllo sta
 * qui perché la lista è del modello, non dell'interfaccia: il giorno in cui
 * un'uscita nuova non suona, basta scriverla una volta.
 */
export const FORMATI_CHE_SUONANO: ReadonlySet<FormatoUscitaDurata> = new Set([
  "mp4",
  "webm",
]);

export const formatoSuona = (f: FormatoUscitaDurata): boolean =>
  FORMATI_CHE_SUONANO.has(f);

/** Vero quando l'avviso PRIMA dell'esportazione serve. */
export const serveAvvisoFormato = (
  f: FormatoUscitaDurata,
  quanteTracce: number,
): boolean => quanteTracce > 0 && !formatoSuona(f);

// ── LA MIGRAZIONE DAI DOCUMENTI VECCHI ───────────────────────────────────────

/**
 * La musica di una volta sola (`{assetId, name, volume}` sul documento) diventa
 * una traccia del modello nuovo: dall'inizio, tutto il file, lo stesso volume.
 * I progetti salvati ieri si riaprono oggi senza perdere niente — e la durata
 * vera la guarisce la pagina appena legge il file.
 */
export const daMusicaLegacy = (
  musica: { assetId: string; name: string; volume: number } | null,
): TracciaAudio | null => {
  if (!musica) return null;
  return {
    ...nuovaTraccia(musica.assetId, musica.name),
    volume: blocca(musica.volume, 0, 1),
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 165, tranche 2 (244) — L'AUDIO ENTRA NELLA CRONOLOGIA.
//
// Il documento porta le tracce SENZA i byte (il gancio è `assetId`): quando
// «Annulla» o «Ripristina» rimette un documento, le tracce salvate devono
// ritrovare i byte vivi della sessione, o l'anteprima resta muta.
//
// La ricerca è per `assetId`, NON per id: le metà di un taglio condividono i
// byte ma la destra nasce con un id nuovo — dopo «Annulla» delle forbici i
// vivi sono tornati a una traccia sola, e «Ripristina» deve rimettere DUE
// barre che puntano allo stesso file. Cercando per id, la destra cadrebbe.
// Una traccia senza vivi cade: silenzio, non un <audio> morto.
// ─────────────────────────────────────────────────────────────────────────────
export const riattaccaAudio = <
  V extends { traccia: TracciaAudio; file: File; url: string; durataSorgente: number },
>(
  salvate: readonly TracciaAudio[],
  vivi: readonly V[],
): V[] =>
  salvate.flatMap((s) => {
    const vivo = vivi.find((v) => v.traccia.assetId === s.assetId);
    if (!vivo) return [];
    // i tempi tornano dal DOCUMENTO (la cronologia dice dove stava la traccia),
    // i byte dal vivo: meglio dei due mondi, e nessuna copia di File.
    return [{ ...vivo, traccia: s }];
  });
