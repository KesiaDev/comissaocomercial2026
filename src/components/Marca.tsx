export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
      <span
        aria-hidden
        className={`grid size-9 place-items-center rounded-2xl text-sm ${claro ? "bg-card text-primary" : "bg-hero text-primary-foreground"}`}
      >
        LL
      </span>
      <span>
        LL Mídia <span className={claro ? "opacity-80" : "text-primary"}>Comissões</span>
      </span>
    </span>
  );
}
