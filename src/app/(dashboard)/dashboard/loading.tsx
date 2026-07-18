// Skeleton della DASHBOARD (Fase 3 polish): sagoma di hero + griglia
// progetti al primo caricamento della rotta. Solo CSS, zero JS.
export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-screen-xl w-full px-4 py-6 space-y-8">
      {/* hero */}
      <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-violet-200 via-fuchsia-100 to-sky-100 animate-pulse">
        <div className="px-6 pt-12 pb-10 flex flex-col items-center gap-6">
          <div className="h-8 w-72 rounded-lg bg-white/60" />
          <div className="h-11 w-full max-w-xl rounded-full bg-white/80" />
          <div className="flex gap-6">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="size-12 rounded-2xl bg-white/70" />
                <div className="h-2.5 w-12 rounded bg-white/60" />
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* barra filtri */}
      <div className="flex items-center gap-3">
        <div className="h-9 w-40 rounded-lg bg-slate-100 animate-pulse" />
        <div className="h-9 w-28 rounded-lg bg-slate-100 animate-pulse" />
        <div className="ml-auto h-9 w-32 rounded-lg bg-slate-100 animate-pulse" />
      </div>
      {/* griglia progetti */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xl border overflow-hidden bg-white">
            <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
            <div className="p-3 space-y-2">
              <div className="h-3.5 w-2/3 bg-slate-100 animate-pulse rounded" />
              <div className="h-3 w-1/2 bg-slate-100 animate-pulse rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
