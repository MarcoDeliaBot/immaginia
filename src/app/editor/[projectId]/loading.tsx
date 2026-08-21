// Skeleton dell'EDITOR (Fase 3 polish): mentre il progetto e il bundle
// arrivano, l'utente vede già la sagoma dell'interfaccia che sta per
// aprirsi (navbar, barra strumenti, canvas, pannello) — mai più schermo
// bianco. Solo CSS, zero JS: peso nullo.
export default function EditorLoading() {
  return (
    <div className="h-screen flex flex-col bg-muted">
      {/* navbar */}
      <div className="h-[68px] border-b bg-card flex items-center gap-4 px-4">
        <div className="size-9 rounded-xl bg-violet-100 animate-pulse" />
        <div className="h-8 w-44 rounded-md bg-muted animate-pulse" />
        <div className="h-8 w-16 rounded-md bg-muted animate-pulse" />
        <div className="h-8 w-24 rounded-md bg-muted animate-pulse" />
        <div className="ml-auto flex items-center gap-3">
          <div className="h-8 w-24 rounded-md bg-muted animate-pulse" />
          <div className="h-8 w-28 rounded-md bg-violet-100 animate-pulse" />
          <div className="size-9 rounded-full bg-muted animate-pulse" />
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        {/* barra strumenti sinistra */}
        <div className="w-[100px] border-r bg-card py-4 flex flex-col items-center gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="size-9 rounded-lg bg-muted animate-pulse" />
              <div className="h-2.5 w-12 rounded bg-muted animate-pulse" />
            </div>
          ))}
        </div>
        {/* canvas */}
        <div className="flex-1 flex items-center justify-center p-10">
          <div className="w-[62%] max-w-[720px] aspect-[3/4] bg-card rounded-md shadow-[0_2px_16px_rgba(0,0,0,0.08)] animate-pulse" />
        </div>
        {/* pannello destro */}
        <div className="w-[300px] border-l bg-card p-4 space-y-4 hidden lg:block">
          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-full bg-muted animate-pulse" />
            ))}
          </div>
          <div className="h-4 w-32 rounded bg-muted animate-pulse" />
          <div className="h-2.5 w-full rounded bg-muted animate-pulse" />
          <div className="h-2.5 w-full rounded bg-muted animate-pulse" />
          <div className="h-11 w-full rounded-xl bg-muted animate-pulse" />
          <div className="h-11 w-full rounded-xl bg-muted animate-pulse" />
        </div>
      </div>
    </div>
  );
}
