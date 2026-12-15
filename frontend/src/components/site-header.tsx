"use client";

import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { useState } from "react";

const navigation = [
  { label: "Operación", href: "/" },
  { label: "Mesas", href: "/mesas" },
  { label: "Cocina", href: "/cocina" },
  { label: "Caja", href: "/caja" },
];

const rolLabels: Record<string, string> = {
  ADMIN: "Administrador",
  GERENTE: "Gerente",
  CAJERO: "Cajero",
  MESERO: "Mesero",
  COCINA: "Cocina",
};

export function SiteHeader() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) {
    // Header mínimo mientras carga auth
    return (
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-sm">
              P
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-stone-900">Plato</p>
              <p className="text-[11px] text-stone-500">Cargando sesión...</p>
            </div>
          </div>
        </div>
      </header>
    );
  }

  const iniciales = user.nombre
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-sm">
            P
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight text-stone-900">Plato</p>
            <p className="text-[11px] text-stone-500">
              {rolLabels[user.rol] ?? user.rol} · {user.nombre}
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-1 sm:flex">
          {navigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                index === 0
                  ? "rounded-lg bg-stone-100 px-3 py-1.5 text-sm font-medium text-stone-900"
                  : "rounded-lg px-3 py-1.5 text-sm font-medium text-stone-500 transition hover:bg-stone-50 hover:text-stone-800"
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden rounded-lg p-2 text-stone-500 hover:bg-stone-100"
            aria-label="Menú"
          >
            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          <span className="hidden text-xs text-stone-500 md:inline">
            {user.nombre} · {rolLabels[user.rol] ?? user.rol}
          </span>
          <span className="grid size-8 place-items-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
            {iniciales}
          </span>

          <button
            onClick={logout}
            className="ml-2 hidden rounded-lg px-3 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-700 sm:inline-flex"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-stone-200 px-4 py-3 space-y-2">
          {navigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={
                index === 0
                  ? "block rounded-lg bg-stone-100 px-3 py-2 text-sm font-medium text-stone-900"
                  : "block rounded-lg px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-50"
              }
            >
              {item.label}
            </Link>
          ))}
          <button
            onClick={() => { logout(); setMobileMenuOpen(false); }}
            className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}
