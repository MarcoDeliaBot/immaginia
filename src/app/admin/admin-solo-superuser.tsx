// VOCE 157 — la vista che vede un admin con sessione: niente dati, niente
// modulo della chiave. Vive fuori dalla page.tsx perche' la pagina ha un
// tetto di righe, e il tetto e' il prompt che chiede l'estrazione.
export const VistaSoloSuperuser = () => (
  <main className="min-h-[70vh] flex items-center justify-center p-6">
    <div
      data-testid="admin-solo-superuser"
      className="w-full max-w-md rounded-2xl border bg-adm-surface p-8 shadow-sm space-y-4"
    >
      <h1 className="text-[22px] font-bold text-adm-fg">
        Solo il superuser apre il pannello di controllo
      </h1>
      <p className="text-[15px] text-adm-muted">
        Questo account ha il ruolo admin, che dal 17 agosto non entra
        più nel pannello. I dati, i ruoli e le impostazioni restano al
        superuser.
      </p>
    </div>
  </main>
);
