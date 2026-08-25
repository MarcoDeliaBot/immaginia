// Attrezzo condiviso dei criteri 148-151: un modulo «puro» conta come
// consegnato solo se una SUPERFICIE del prodotto lo importa — un componente,
// una pagina o una rotta API. Un import da un altro file di utils/ non basta:
// il 25/8 quattro nuclei puri (magic-start, stile-remix, modello-raccolte,
// libro-collaborativo) esistevano e nessuna interfaccia li montava.
export const cercaImportatori = async (nomeModulo) => {
  const { readFile, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const superfici = [];
  const visita = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) await visita(p);
      else if (/\.(ts|tsx)$/.test(e.name) && !p.includes(nomeModulo)) {
        // contano solo componenti, pagine app/ e hook: le utils fra loro no
        const superficie =
          p.includes("/components/") ||
          p.includes("/hooks/") ||
          p.startsWith("src/app/");
        if (!superficie) continue;
        const c = await readFile(p, "utf8");
        if (c.includes(`/${nomeModulo}"`) || c.includes(`/${nomeModulo}'`))
          superfici.push(p);
      }
    }
  };
  await visita("src");
  return superfici;
};
