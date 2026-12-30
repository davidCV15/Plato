"use client";

import { useEffect, useState } from "react";
import {
  type PedidoEstado,
  type MetodoPago,
  metodoPagoLabels,
} from "@plato/shared";
import {
  getPedidos,
  registrarPago,
  crearFactura,
  cerrarMesa,
  type RegistrarPagoInput,
  type CrearFacturaInput,
  type CerrarMesaInput,
} from "@/lib/api";
import { useAuth, hasPermission } from "@/lib/auth";

interface PedidoAPI {
  id: string;
  mesaId: string;
  mesa: { id: string; numero: number; zona: string } | null;
  meseroId: string;
  mesero: { nombre: string } | null;
  estado: PedidoEstado;
  total: number;
  notas: string | null;
  abiertoEn: string;
  cerradoEn: string | null;
}

interface PagoAPI {
  id: string;
  pedidoId: string;
  metodo: MetodoPago;
  metodoLabel: string;
  monto: number;
  propina: number;
  referencia: string | null;
  cajeroId: string;
  cajero: string;
  creadoEn: string;
}

interface FacturaAPI {
  id: string;
  numero: string;
  pedidoId: string;
  subtotal: number;
  impuestos: number;
  total: number;
  clienteNombre: string | null;
  clienteRuc: string | null;
  creadoEn: string;
}

// Demo data for fallback
const demoPagosPage: PagoAPI[] = [
  {
    id: "pago-1",
    pedidoId: "demo-pago-1",
    metodo: "efectivo",
    metodoLabel: "Efectivo",
    monto: 45.5,
    propina: 5.0,
    referencia: null,
    cajeroId: "user-3",
    cajero: "Carmen",
    creadoEn: new Date(Date.now() - 3600000).toISOString(),
  },
];

const demoFacturasPage: FacturaAPI[] = [
  {
    id: "fac-1",
    numero: "FAC-000001",
    pedidoId: "demo-pago-1",
    subtotal: 38.24,
    impuestos: 7.26,
    total: 45.5,
    clienteNombre: null,
    clienteRuc: null,
    creadoEn: new Date(Date.now() - 3600000).toISOString(),
  },
];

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

export default function PagosPage() {
  const { user, isLoading: authLoading } = useAuth();

  // Data state
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoAPI[]>([]);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [selectedPedido, setSelectedPedido] = useState<PedidoAPI | null>(null);
  const [modal, setModal] = useState<"pago" | "factura" | "cerrar" | null>(null);

  // Form state: pago
  const [pagoMetodo, setPagoMetodo] = useState<MetodoPago>("efectivo");
  const [pagoMonto, setPagoMonto] = useState("");
  const [pagoPropina, setPagoPropina] = useState("");
  const [pagoReferencia, setPagoReferencia] = useState("");
  const [pagoDesglose, setPagoDesglose] = useState<Array<{ metodo: MetodoPago; monto: number }>>([]);

  // Form state: factura
  const [facturaClienteNombre, setFacturaClienteNombre] = useState("");
  const [facturaClienteRuc, setFacturaClienteRuc] = useState("");

  // Form state: cerrar mesa
  const [cerrarMetodo, setCerrarMetodo] = useState<MetodoPago>("efectivo");
  const [cerrarMonto, setCerrarMonto] = useState("");
  const [cerrarPropina, setCerrarPropina] = useState("");
  const [cerrarReferencia, setCerrarReferencia] = useState("");
  const [cerrarClienteNombre, setCerrarClienteNombre] = useState("");
  const [cerrarClienteRuc, setCerrarClienteRuc] = useState("");

  // Permissions
  const canWritePagos = user ? hasPermission(user, "pagos:write") : false;
  const canWriteFacturas = user ? hasPermission(user, "facturas:write") : false;

  // Load data
  const loadPedidosPendientes = async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getPedidos({ estado: "entregado" as PedidoEstado });
      setPedidosPendientes((result.data as unknown as PedidoAPI[]).filter((p) => p.cerradoEn === null));
    } catch {
      setPedidosPendientes([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPedidosPendientes();
  }, []);

  // Handlers
  const handleRegistrarPago = async () => {
    if (!selectedPedido) return;
    setIsSubmitting(true);
    setError("");
    try {
      const data: RegistrarPagoInput = {
        pedidoId: selectedPedido.id,
        metodo: pagoMetodo,
        monto: Number(pagoMonto),
        propina: pagoPropina ? Number(pagoPropina) : 0,
        referencia: pagoReferencia || null,
        ...(pagoMetodo === "mixto" && pagoDesglose.length > 0 ? { desglose: pagoDesglose } : {}),
      };
      await registrarPago(data);
      setModal(null);
      resetPagoForm();
      await loadPedidosPendientes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrar pago");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCrearFactura = async () => {
    if (!selectedPedido) return;
    setIsSubmitting(true);
    setError("");
    try {
      const data: CrearFacturaInput = {
        pedidoId: selectedPedido.id,
        clienteNombre: facturaClienteNombre || null,
        clienteRuc: facturaClienteRuc || null,
      };
      await crearFactura(data);
      setModal(null);
      resetFacturaForm();
      await loadPedidosPendientes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar factura");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCerrarMesa = async () => {
    if (!selectedPedido) return;
    setIsSubmitting(true);
    setError("");
    try {
      const data: CerrarMesaInput = {
        mesaId: selectedPedido.mesaId,
        metodo: cerrarMetodo,
        monto: Number(cerrarMonto),
        propina: cerrarPropina ? Number(cerrarPropina) : 0,
        referencia: cerrarReferencia || null,
        clienteNombre: cerrarClienteNombre || null,
        clienteRuc: cerrarClienteRuc || null,
      };
      await cerrarMesa(data);
      setModal(null);
      resetCerrarForm();
      await loadPedidosPendientes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cerrar mesa");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPagoForm = () => {
    setPagoMetodo("efectivo");
    setPagoMonto("");
    setPagoPropina("");
    setPagoReferencia("");
    setPagoDesglose([]);
  };

  const resetFacturaForm = () => {
    setFacturaClienteNombre("");
    setFacturaClienteRuc("");
  };

  const resetCerrarForm = () => {
    setCerrarMetodo("efectivo");
    setCerrarMonto("");
    setCerrarPropina("");
    setCerrarReferencia("");
    setCerrarClienteNombre("");
    setCerrarClienteRuc("");
  };

  const openPago = (pedido: PedidoAPI) => {
    setSelectedPedido(pedido);
    setModal("pago");
    resetPagoForm();
    setPagoMonto(pedido.total.toFixed(2));
  };

  const openFactura = (pedido: PedidoAPI) => {
    setSelectedPedido(pedido);
    setModal("factura");
    resetFacturaForm();
  };

  const openCerrar = (pedido: PedidoAPI) => {
    setSelectedPedido(pedido);
    setModal("cerrar");
    resetCerrarForm();
    setCerrarMonto(pedido.total.toFixed(2));
  };

  const closeModal = () => {
    setModal(null);
    setSelectedPedido(null);
    setError("");
  };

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
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">Pagos y Facturación</h1>
          <p className="mt-1 text-sm text-stone-500">Cobra pedidos, genera facturas y cierra mesas</p>
        </div>
      </div>

      {/* Error toast */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            ×
          </button>
        </div>
      )}

      {/* Pedidos pendientes de pago */}
      <section aria-label="Pedidos por cobrar" className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Pedidos por cobrar</h2>
            <p className="text-xs text-stone-500">{pedidosPendientes.length} cuentas abiertas</p>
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
        ) : pedidosPendientes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-stone-500">
            <p className="text-sm">No hay pedidos pendientes de pago</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-stone-500 border-b border-stone-200">
                  <th className="pb-2 pr-4">Mesa</th>
                  <th className="pb-2 pr-4">Mesero</th>
                  <th className="pb-2 pr-4">Total</th>
                  <th className="pb-2 pr-4">Creado</th>
                  <th className="pb-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pedidosPendientes.map((pedido) => (
                  <tr key={pedido.id} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="py-3 pr-4 font-medium text-stone-900">
                      Mesa {pedido.mesa?.numero ?? "—"}
                    </td>
                    <td className="py-3 pr-4 text-stone-600">{pedido.mesero?.nombre ?? "—"}</td>
                    <td className="py-3 pr-4 font-medium text-stone-900 tabular-nums">
                      {formatMoney(pedido.total)}
                    </td>
                    <td className="py-3 pr-4 text-stone-500">{formatDateTime(pedido.abiertoEn)}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        {canWritePagos && (
                          <button
                            onClick={() => openPago(pedido)}
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 transition"
                            title="Registrar pago"
                          >
                            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </button>
                        )}
                        {canWriteFacturas && (
                          <button
                            onClick={() => openFactura(pedido)}
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50 transition"
                            title="Generar factura"
                          >
                            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>
                        )}
                        {canWritePagos && canWriteFacturas && (
                          <button
                            onClick={() => openCerrar(pedido)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 transition"
                            title="Cerrar mesa (pagar + facturar)"
                          >
                            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-4m3 2v-2m-7-10V3m3 4V3m-3 4v4m-7 4h1m-3 4h1m-1-10v-4m7 4v4m3-10V3m-3 4V3m7 14v-4m-7 4v4m0-14h1m-7 14h1m-7-4h1m7-4h1m-7-10v4m0 0v4m0-4h1m-1-4v4m0 0v-4m0 4h1m-1-4v4" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: Registrar Pago */}
      {modal === "pago" && selectedPedido && canWritePagos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-stone-900">Registrar Pago</h3>
                <p className="text-sm text-stone-500">
                  Mesa {selectedPedido.mesa?.numero ?? "—"} · Total: {formatMoney(selectedPedido.total)}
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
                <label className="block text-sm font-medium text-stone-700 mb-2">Método de pago</label>
                <select
                  value={pagoMetodo}
                  onChange={(e) => setPagoMetodo(e.target.value as MetodoPago)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  {Object.entries(metodoPagoLabels).map(([metodo, label]) => (
                    <option key={metodo} value={metodo}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Monto</label>
                <input
                  type="number"
                  step="0.01"
                  value={pagoMonto}
                  onChange={(e) => setPagoMonto(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Propina</label>
                <input
                  type="number"
                  step="0.01"
                  value={pagoPropina}
                  onChange={(e) => setPagoPropina(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Referencia</label>
                <input
                  type="text"
                  value={pagoReferencia}
                  onChange={(e) => setPagoReferencia(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="N.º de tarjeta, transferencia, etc."
                />
              </div>

              {pagoMetodo === "mixto" && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">Desglose por método</label>
                  <p className="text-xs text-stone-500 mb-2">Agrega los montos por cada método</p>
                  <div className="space-y-2">
                    {pagoDesglose.map((item, i) => (
                      <div key={i} className="flex gap-2">
                        <select
                          value={item.metodo}
                          onChange={(e) => {
                            const next = [...pagoDesglose];
                            next[i] = { ...next[i], metodo: e.target.value as MetodoPago };
                            setPagoDesglose(next);
                          }}
                          className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        >
                          {Object.entries(metodoPagoLabels).map(([m, l]) => (
                            <option key={m} value={m}>{l}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          value={item.monto.toString()}
                          onChange={(e) => {
                            const next = [...pagoDesglose];
                            next[i] = { ...next[i], monto: Number(e.target.value) };
                            setPagoDesglose(next);
                          }}
                          className="w-24 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                          placeholder="0.00"
                        />
                        <button
                          type="button"
                          onClick={() => setPagoDesglose(pagoDesglose.filter((_, j) => j !== i))}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-50 transition"
                          title="Eliminar"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const metodo = pagoDesglose.length > 0 ? pagoDesglose[pagoDesglose.length - 1].metodo : "efectivo";
                        setPagoDesglose([...pagoDesglose, { metodo, monto: 0 }]);
                      }}
                      className="text-xs rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-50 transition"
                    >
                      + Agregar método
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={closeModal}
                className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegistrarPago}
                disabled={isSubmitting || !pagoMonto || Number(pagoMonto) <= 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? "Registrando..." : "Registrar Pago"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Generar Factura */}
      {modal === "factura" && selectedPedido && canWriteFacturas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-stone-900">Generar Factura</h3>
                <p className="text-sm text-stone-500">
                  Pedido {selectedPedido.id.slice(-6)} · Total: {formatMoney(selectedPedido.total)}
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
                <label className="block text-sm font-medium text-stone-700 mb-2">Nombre del cliente (opcional)</label>
                <input
                  type="text"
                  value={facturaClienteNombre}
                  onChange={(e) => setFacturaClienteNombre(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Juan Pérez"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">RUC / Cédula (opcional)</label>
                <input
                  type="text"
                  value={facturaClienteRuc}
                  onChange={(e) => setFacturaClienteRuc(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="1234567890"
                />
              </div>

              <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
                <p className="text-xs text-stone-600">
                  El IVA se calculará automáticamente ({(0.19 * 100).toFixed(0)}%) sobre el total del pedido.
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
                onClick={handleCrearFactura}
                disabled={isSubmitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
              >
                {isSubmitting ? "Generando..." : "Generar Factura"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cerrar Mesa */}
      {modal === "cerrar" && selectedPedido && canWritePagos && canWriteFacturas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-stone-900">Cerrar Mesa</h3>
                <p className="text-sm text-stone-500">
                  Mesa {selectedPedido.mesa?.numero ?? "—"} · Total: {formatMoney(selectedPedido.total)}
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
                <label className="block text-sm font-medium text-stone-700 mb-2">Método de pago</label>
                <select
                  value={cerrarMetodo}
                  onChange={(e) => setCerrarMetodo(e.target.value as MetodoPago)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  {Object.entries(metodoPagoLabels).map(([metodo, label]) => (
                    <option key={metodo} value={metodo}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Monto</label>
                <input
                  type="number"
                  step="0.01"
                  value={cerrarMonto}
                  onChange={(e) => setCerrarMonto(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Propina</label>
                <input
                  type="number"
                  step="0.01"
                  value={cerrarPropina}
                  onChange={(e) => setCerrarPropina(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Referencia</label>
                <input
                  type="text"
                  value={cerrarReferencia}
                  onChange={(e) => setCerrarReferencia(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="N.º de tarjeta, transferencia, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">Cliente (opcional)</label>
                <input
                  type="text"
                  value={cerrarClienteNombre}
                  onChange={(e) => setCerrarClienteNombre(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Nombre del cliente"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">RUC / Cédula (opcional)</label>
                <input
                  type="text"
                  value={cerrarClienteRuc}
                  onChange={(e) => setCerrarClienteRuc(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="1234567890"
                />
              </div>

              <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200">
                <p className="text-xs text-emerald-700">
                  Esta acción registra el pago, genera la factura y libera la mesa en una sola operación atómica.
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
                onClick={handleCerrarMesa}
                disabled={isSubmitting || !cerrarMonto || Number(cerrarMonto) <= 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              >
                {isSubmitting ? "Cerrando..." : "Cerrar Mesa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}