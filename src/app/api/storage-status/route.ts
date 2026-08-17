// ─────────────────────────────────────────────────────────────────────────────
// DIAGNOSI STORAGE — pubblica ma SENZA SEGRETI (Marco 23/7). Serve a capire dal
// vivo, in produzione, se le env STORAGE_* sono DAVVERO presenti nella funzione
// deployata (causa numero uno di "bucket vuoto": le env aggiunte su Vercel non
// vengono applicate finché non parte un nuovo deploy, o sono sull'ambiente
// sbagliato). Espone SOLO booleani "questa env è impostata?": nessun valore,
// nessuna chiave, nessun endpoint. Non fa NESSUNA chiamata a R2, quindi non è
// abusabile per generare scritture. Il round-trip vero (put/get/delete) sta
// nell'endpoint admin protetto /api/admin/storage-health.
// ─────────────────────────────────────────────────────────────────────────────
import { readStorageEnv, isStorageConfigured } from "@/lib/storage";
import { runStorageSelfTest } from "@/lib/storage/selftest";

export const dynamic = "force-dynamic";

/**
 * Una prova vera ogni 30 secondi, non una a ogni richiesta.
 *
 * Il controllo SCRIVE sul bucket: senza un freno, chiunque conosca l'indirizzo
 * potrebbe farlo ripetere all'infinito. La chiave e' fissa e il contenuto e' di
 * venti byte, quindi il danno sarebbe solo il costo delle operazioni — ma
 * lasciarlo aperto sarebbe comunque una porta che non serve a nessuno.
 */
let ultimaProva = { quando: 0, esito: null as Awaited<ReturnType<typeof runStorageSelfTest>> | null };

/**
 * Solo chi ha il ruolo puo' far scrivere su R2: la prova costa operazioni.
 * ⚠️ Quale ruolo lo decide `lib/server/admin-auth.ts`, e SOLO quello: qui
 * dentro non si riscrive `ruolo === "..."`, perche' una copia della regola
 * invecchia da sola. Il 17/8 e' successo esattamente questo — la copia diceva
 * «solo superuser» mentre il pannello era gia' tornato ad aprire all'admin.
 */
const eAmministratore = async (): Promise<boolean> => {
  try {
    const { auth } = await import("@/auth");
    const { ruoloApreIlPannello } = await import("@/lib/server/admin-auth");
    const s = await auth();
    const ruolo = (s?.user as { role?: string } | undefined)?.role;
    return ruoloApreIlPannello(ruolo ?? null);
  } catch {
    return false; // ⚠️ nel dubbio si chiude
  }
};

export async function GET(request: Request) {
  const env = readStorageEnv();
  const vuoleProva = new URL(request.url).searchParams.get("check") === "1";
  const set = (v?: string) => Boolean(v && v.trim());

  // La prova vera si chiede con `?check=1`. Non e' accesa di default perche'
  // scrive, e perche' un controllo di salute che tocca un servizio esterno a
  // ogni chiamata diventa lui stesso una fonte di traffico.
  // ⚠️ LA PROVA SCRIVE SU R2, QUINDI ORA VUOLE UN AMMINISTRATORE (8/8).
  // Fino a oggi `?check=1` era aperta a chiunque, senza account: due
  // operazioni R2 a chiamata, con l'unico freno di una variabile in memoria —
  // che su piu' istanze non e' un freno. La diagnostica SENZA scrittura
  // (`readStorageEnv`) resta pubblica: non costa niente e serve a capire se lo
  // storage e' configurato.
  let check: Awaited<ReturnType<typeof runStorageSelfTest>> | null = null;
  if (vuoleProva && !(await eAmministratore())) {
    return Response.json(
      { error: "non-autorizzato", messaggio: "La prova di scrittura richiede un amministratore." },
      { status: 401 },
    );
  }
  if (vuoleProva) {
    const adesso = Date.now();
    if (ultimaProva.esito && adesso - ultimaProva.quando < 30_000) {
      check = ultimaProva.esito;
    } else {
      check = await runStorageSelfTest();
      ultimaProva = { quando: adesso, esito: check };
    }
  }

  return Response.json(
    {
      ok: true,
      // "configured" = tutte le env indispensabili presenti (endpoint, bucket,
      // access key, secret). Se è false ma qui sotto vedi che mancano solo
      // alcune, sai ESATTAMENTE quale reimpostare su Vercel.
      configured: isStorageConfigured(env),
      env: {
        STORAGE_ENDPOINT: set(env.endpoint),
        STORAGE_REGION: set(env.region),
        STORAGE_BUCKET: set(env.bucket),
        STORAGE_ACCESS_KEY: set(env.accessKeyId),
        STORAGE_SECRET_KEY: set(env.secretAccessKey),
        STORAGE_PUBLIC_URL: set(env.publicUrl),
      },
      // `configured` dice che le variabili ci sono. `check` dice che
      // FUNZIONANO — ed e' una cosa diversa, che si chiede con `?check=1`.
      ...(check ? { check } : {}),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
