// ─────────────────────────────────────────────────────────────────────────────
// IL BLOCCO JSON-LD, IN UN POSTO SOLO (1/8).
//
// Serializzare dati strutturati richiede `dangerouslySetInnerHTML`: React
// sfuggirebbe i caratteri e Google leggerebbe un JSON rotto. È l'unica strada,
// ed è anche l'unica riga di questo progetto che disattiva `react/no-danger`.
//
// Stava in `(marketing)/modelli/_chrome.tsx`. È salita qui quando le briciole
// di pane (voce 17) hanno smesso di essere una cosa dei soli modelli: due copie
// avrebbero voluto dire **due** disattivazioni della regola, e c'è un budget
// bloccante sul loro numero — che esiste proprio per impedire che diventino
// normali.
//
// ⚠️ Il contenuto è sempre un oggetto che costruiamo noi, mai testo che arriva
// da fuori: qui dentro non deve entrare niente che non abbiamo scritto.
// ─────────────────────────────────────────────────────────────────────────────

export const JsonLd = ({ data }: { data: Record<string, unknown> }) => (
  <script
    type="application/ld+json"
    // eslint-disable-next-line react/no-danger
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
  />
);
