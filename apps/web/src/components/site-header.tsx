const navigation = [
  { label: "Operación", href: "#operacion" },
  { label: "Mesas", href: "#mesas" },
  { label: "Cocina", href: "#cocina" },
  { label: "Caja", href: "#caja" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-sm">
            P
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight text-stone-900">Plato</p>
            <p className="text-[11px] text-stone-500">Turno actual · Salón principal</p>
          </div>
        </div>

        <nav className="hidden items-center gap-1 sm:flex">
          {navigation.map((item, index) => (
            <a
              key={item.href}
              href={item.href}
              className={
                index === 0
                  ? "rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-900"
                  : "rounded-lg px-3 py-1.5 text-sm font-medium text-stone-500 transition hover:bg-stone-50 hover:text-stone-800"
              }
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-stone-500 md:inline">Laura · Mesera</span>
          <span className="grid size-8 place-items-center rounded-full bg-stone-200 text-[11px] font-semibold text-stone-600">
            LM
          </span>
        </div>
      </div>
    </header>
  );
}
