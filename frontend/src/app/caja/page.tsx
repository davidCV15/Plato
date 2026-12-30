"use client";

import { useEffect, useState } from "react";
import {
  type EstadoCaja,
  tipoMovimientoCajaLabels,
  estadoCajaLabels,
  estadoCajaSchema,
  tipoMovimientoCajaSchema,
} from "@plato/shared";
import {
  getCajas,
  getCaja,
  abrirCaja,
  cerrarCaja,
  getMovimientosCaja,
  getArqueoCaja,
  type AbrirCajaInputAPI,
  type CerrarCajaInputAPI,
} from "@/lib/api";
import { useAuth, hasPermission } from "@/lib/auth";

interface CajaAPI {
  id: string;
  usuarioId: string;
  apertura: string;
  cierre: string | null;
  montoInicial: number;
  montoFinal: number | null;
  diferencia: number | null;
  estado: EstadoCaja;
  estadoLabel: string;
  notas: string | null;
  usuarioNombre?: string;
}

interface MovimientoCajaAPI {
  id: string;
  cajaId: string;
  tipo: string;
  tipoLabel: string;
  monto: number;
  descripcion: string | null;
  referenciaId: string | null;
  creadoEn: string;
  creadoPorId: string;
}

interface ArqueoCajaAPI {
  cajaId: string;
  montoInicial: number;
  montoFinal: number;
  diferencia: number;
  totalVentas: number;
  totalPagos: number;
  totalAnulaciones: number;
  totalDescuentos: number;
  cantidadMovimientos: number;
}

function formatDateTime(date: string | Date) {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(value);
}

export default function CajaPage() {
  const { user, isLoading: authLoading } = useAuth();

  // Data state
  const [cajas, setCajas] = useState<CajaAPI[]>([]);
  const [cajaSeleccionada, setCajaSeleccionada] = useState<CajaAPI | null>(null);
  const [movimientos, setMovimientos] = useState<MovimientoCajaAPI[]>([]);
  const [arqueo, setArqueo] = useState<ArqueoCajaAPI | null>(null);
  const [source, setSource] = useState<"api" | "demo">("demo");

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"abrir" | "cerrar" | null>(null);

  // Form state: abrir caja
  const [abrirMontoInicial, setAbrirMontoInicial] = useState("");
  const [abrirNotas, setAbrirNotas] = useState("");

  // Form state: cerrar caja
  const [cerrarMontoFinal, setCerrarMontoFinal] = useState("");
  const [cerrarNotas, setCerrarNotas] = useState("");

  // Permissions
  const canWriteCajas = user ? hasPermission(user, "cajas:write") : false;
  const canReadCajas = user ? hasPermission(user, "cajas:read") : false;

  // Load data
  const loadCajas = async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getCajas();
      setCajas(result.data);
      setSource("api");
    } catch {
      setCajas([]);
      setSource("demo");
    } finally {
      setIsLoading(false);
    }
  };

  const loadCajaDetalle = async (id: string) => {
    try {
      const [caja, movs, arqueoData] = await Promise.all([
        getCaja(id),
        getMovimientosCaja(id),
        getArqueoCaja(id),
      ]);
      setCajaSeleccionada(caja);
      setMovimientos(movs);
      setArqueo(arqueoData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar detalle de caja");
    }
  };

  useEffect(() => {
    loadCajas();
  }, []);

  // Handlers
  const handleAbrirCaja = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const data: AbrirCajaInputAPI = {
        montoInicial: Number(abrirMontoInicial),
        notas: abrirNotas || null,
      };
      const nuevaCaja = await abrirCaja(data);
      setCajas((prev) => [nuevaCaja, ...prev]);
      setModal(null);
      resetAbrirForm();
      await loadCajas();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al abrir caja");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCerrarCaja = async () => {
    if (!cajaSeleccionada) return;
    setIsSubmitting(true);
    setError("");
    try {
      const data: CerrarCajaInputAPI = {
        montoFinal: Number(cerrarMontoFinal),
        notas: cerrarNotas || null,
      };
      await cerrarCaja(cajaSeleccionada.id, data);
      setModal(null);
      resetCerrarForm();
      await loadCajas();
      if (cajaSeleccionada.id) {
        await loadCajaDetalle(cajaSeleccionada.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cerrar caja");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAbrirForm = () => {
    setAbrirMontoInicial("");
    setAbrirNotas("");
  };

  const resetCerrarForm = () => {
    setCerrarMontoFinal("");
    setCerrarNotas("");
  };

  const openAbrir = () => {
    setModal("abrir");
    resetAbrirForm();
  };

  const openCerrar = (caja: CajaAPI) => {
    setCajaSeleccionada(caja);
    setModal("cerrar");
    resetCerrarForm();
  };

  const closeModal = () => {
    setModal(null);
    setError("");
  };

  const cajaAbierta = cajas.find((c) => c.estado === "ABIERTA");

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">Caja y Turnos</h1>
          <p className="mt-1 text-sm text-stone-500">Apertura, cierre de caja y arqueo de turnos</p>
        </div>
        <div className="flex gap-2">
          {canWriteCajas && !cajaAbierta && (
            <button
              onClick={openAbrir}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Abrir Caja
            </button>
          )}
          {canWriteCajas && cajaAbierta && (
            <button
              onClick={() => openCerrar(cajaAbierta)}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
            >
              Cerrar Caja
            </button>
          )}
        </div>
      </div>

      {/* Source indicator */}
      {source === "demo" ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <span aria-hidden="true">⚠️</span>
          <p>
            La API no está disponible: se muestran datos de demostración. Inicia el servidor con{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">pnpm dev:backend</code> para
            ver datos en vivo.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-emerald-700">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Conectado a la API en vivo
        </div>
      )}

      {/* Error toast */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            ×
          </button>
        </div>
      )}

      {/* Cajas */}
      <section aria-label="Cajas" className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Cajas</h2>
            <p className="text-xs text-stone-500">{cajas.length} turnos registrados</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse rounded-xl border border-stone-200 bg-white p-4 space-y-2">
                <div className="h-4 w-1/3 bg-stone-200 rounded" />
                <div className="h-4 w-full bg-stone-200 rounded" />
              </div>
            ))}
          </div>
        ) : cajas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-stone-500">
            <p className="text-sm">No hay cajas registradas</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-stone-500 border-b border-stone-200">
                  <th className="pb-2 pr-4">Turno</th>
                  <th className="pb-2 pr-4">Usuario</th>
                  <th className="pb-2 pr-4">Apertura</th>
                  <th className="pb-2 pr-4">Cierre</th>
                  <th className="pb-2 pr-4">Monto Inicial</th>
                  <th className="pb-2 pr-4">Estado</th>
                  <th className="pb-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cajas.map((caja) => (
                  <tr key={caja.id} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="py-3 pr-4 font-medium text-stone-900">
                      {caja.id.slice(-6)}
                    </td>
                    <td className="py-3 pr-4 text-stone-600">{caja.usuarioNombre ?? "—"}</td>
                    <td className="py-3 pr-4 text-stone-500">{formatDateTime(caja.apertura)}</td>
                    <td className="py-3 pr-4 text-stone-500">
                      {caja.cierre ? formatDateTime(caja.cierre) : "—"}
                    </td>
                    <td className="py-3 pr-4 font-medium text-stone-900 tabular-nums">
                      {formatMoney(caja.montoInicial)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${
                        caja.estado === "ABIERTA"
                          ? "bg-amber-50 text-amber-700 ring-amber-600/20"
                          : "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                      }`}>
                        {caja.estadoLabel}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => loadCajaDetalle(caja.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 transition"
                        title="Ver detalle"
                      >
                        <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Detalle de caja seleccionada */}
      {cajaSeleccionada && (
        <section aria-label="Detalle de caja" className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <button
                onClick={() => setCajaSeleccionada(null)}
                className="mb-2 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700"
              >
                <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Volver
              </button>
              <h2 className="text-2xl font-semibold tracking-tight text-stone-900">Caja #{cajaSeleccionada.id.slice(-6)}</h2>
              <p className="mt-1 text-sm text-stone-500">
                Usuario: {cajaSeleccionada.usuarioNombre ?? "—"} ·
                Apertura: {formatDateTime(cajaSeleccionada.apertura)}
              </p>
            </div>
            <div className="flex gap-2">
              {canWriteCajas && cajaSeleccionada.estado === "ABIERTA" && (
                <button
                  onClick={() => openCerrar(cajaSeleccionada)}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  Cerrar Caja
                </button>
              )}
            </div>
          </div>

          {/* Estado y montos */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">Estado</p>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${
                cajaSeleccionada.estado === "ABIERTA"
                  ? "bg-amber-50 text-amber-700 ring-amber-600/20"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
              }`}>
                {cajaSeleccionada.estadoLabel}
              </span>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">Monto Inicial</p>
              <p className="text-lg font-semibold text-stone-900 tabular-nums">
                {formatMoney(cajaSeleccionada.montoInicial)}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">Monto Final</p>
              <p className="text-lg font-semibold text-stone-900 tabular-nums">
                {cajaSeleccionada.montoFinal ? formatMoney(cajaSeleccionada.montoFinal) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">Diferencia</p>
              <p className={`text-lg font-semibold tabular-nums ${
                cajaSeleccionada.diferencia && cajaSeleccionada.diferencia > 0
                  ? "text-emerald-700"
                  : cajaSeleccionada.diferencia && cajaSeleccionada.diferencia < 0
                  ? "text-rose-700"
                  : "text-stone-900"
              }`}>
                {cajaSeleccionada.diferencia ? formatMoney(cajaSeleccionada.diferencia) : "—"}
              </p>
            </div>
          </div>

          {/* Arqueo */}
          {arqueo && (
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-stone-900 mb-3">Arqueo de Caja</h3>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-stone-500">Ventas</p>
                  <p className="text-sm font-semibold text-stone-900">{formatMoney(arqueo.totalVentas)}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">Pagos</p>
                  <p className="text-sm font-semibold text-stone-900">{formatMoney(arqueo.totalPagos)}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">Anulaciones</p>
                  <p className="text-sm font-semibold text-stone-900">{formatMoney(arqueo.totalAnulaciones)}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">Descuentos</p>
                  <p className="text-sm font-semibold text-stone-900">{formatMoney(arqueo.totalDescuentos)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Movimientos */}
          {movimientos.length > 0 && (
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-stone-900 mb-3">Movimientos</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-medium text-stone-500 border-b border-stone-200">
                      <th className="pb-2 pr-4">Fecha</th>
                      <th className="pb-2 pr-4">Tipo</th>
                      <th className="pb-2 pr-4">Monto</th>
                      <th className="pb-2 pr-4">Descripción</th>
                      <th className="pb-2 pr-4">Creado por</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movimientos.map((m) => (
                      <tr key={m.id} className="border-b border-stone-100">
                        <td className="py-3 pr-4 text-stone-500">{formatDateTime(m.creadoEn)}</td>
                        <td className="py-3 pr-4 text-stone-600">{m.tipoLabel}</td>
                        <td className="py-3 pr-4 font-medium text-stone-900 tabular-nums">
                          {formatMoney(m.monto)}
                        </td>
                        <td className="py-3 pr-4 text-stone-600">{m.descripcion ?? "—"}</td>
                        <td className="py-3 pr-4 text-stone-500">{m.creadoPorId.slice(-6)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Modal: Abrir Caja */}
      {modal === "abrir" && canWriteCajas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-stone-900">Abrir Caja</h3>
                <p className="text-sm text-stone-500">
                  Inicia un nuevo turno de caja con el monto inicial
                </p>
              </div>
              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Monto Inicial</label>
                <input
                  type="number"
                  step="0.01"
                  value={abrirMontoInicial}
                  onChange={(e) => setAbrirMontoInicial(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Notas (opcional)</label>
                <textarea
                  value={abrirNotas}
                  onChange={(e) => setAbrirNotas(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Observaciones de apertura"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={closeModal}
                className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleAbrirCaja}
                disabled={isSubmitting || !abrirMontoInicial || Number(abrirMontoInicial) < 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? "Abriendo..." : "Abrir Caja"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cerrar Caja */}
      {modal === "cerrar" && cajaSeleccionada && canWriteCajas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-stone-900">Cerrar Caja</h3>
                <p className="text-sm text-stone-500">
                  Caja #{cajaSeleccionada.id.slice(-6)} · Monto inicial: {formatMoney(cajaSeleccionada.montoInicial)}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Monto Final</label>
                <input
                  type="number"
                  step="0.01"
                  value={cerrarMontoFinal}
                  onChange={(e) => setCerrarMontoFinal(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
                <p className="text-xs text-stone-500 mt-1">
                  Total contado en caja al cierre
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Notas (opcional)</label>
                <textarea
                  value={cerrarNotas}
                  onChange={(e) => setCerrarNotas(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Observaciones de cierre"
                />
              </div>

              <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
                <p className="text-xs text-stone-600">
                  Se calculará automáticamente la diferencia entre el monto inicial y el final.
                </p>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={closeModal}
                className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleCerrarCaja}
                disabled={isSubmitting || !cerrarMontoFinal || Number(cerrarMontoFinal) < 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              >
                {isSubmitting ? "Cerrando..." : "Cerrar Caja"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}