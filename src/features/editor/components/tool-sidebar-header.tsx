interface ToolSidebarHeaderProps {
  title: string;
  description?: string;
};

export const ToolSidebarHeader = ({
  title,
  description
}: ToolSidebarHeaderProps) => {
  return (
    // `data-tool-sidebar-header` è la ZONA DI PRESA della tavola su telefono
    // (16/8): il guscio accetta il trascinamento solo da qui e dalla maniglia,
    // mai dal contenuto — così scorrere l'elenco delle cornici non chiude
    // niente. `touch-none` serve al browser, che decide al primo contatto se
    // quel punto scorre o no; `select-none` evita che trascinando col mouse si
    // selezioni il titolo invece di muovere la tavola.
    <div
      data-tool-sidebar-header
      className="p-4 border-b space-y-1 h-[68px] max-lg:touch-none max-lg:select-none max-lg:cursor-grab max-lg:active:cursor-grabbing"
    >
      <p className="text-sm font-medium">
        {title}
      </p>
      {description && (
        <p className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
};
