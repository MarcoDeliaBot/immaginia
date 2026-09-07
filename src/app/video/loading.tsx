// Skeleton di caricamento del segmento Studio Video (incarico 133): copia la forma dello
// stampo di casa (`src/app/(dashboard)/dashboard/loading.tsx`) — solo CSS,
// zero JS, sagome animatepulse sulle proporzioni delle lezioni del segmento.
export default function VideoLoading() {
  return (
    <div className="mx-auto max-w-screen-xl w-full px-4 py-6 space-y-8">
      {/* intestazione */}
      <div className="flex items-center justify-between gap-3">
        <div className="h-8 w-56 rounded-lg bg-muted animate-pulse" />
        <div className="h-9 w-36 rounded-lg bg-muted animate-pulse" />
      </div>
      {/* righe di pannello */}
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border overflow-hidden bg-card">
            <div className="h-12 bg-muted/70 animate-pulse" />
            <div className="p-4 space-y-2">
              <div className="h-3.5 w-2/3 bg-muted animate-pulse rounded" />
              <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
