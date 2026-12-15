"use client";

import { useEffect, useState } from "react";
import {
  type PedidoEstado,
  type DetallePedidoEstado,
  type Mesa,
  type Producto,
  type CreatePedidoInput,
  type UpdatePedidoInput,
  type CreateDetallePedidoInput,
  type UpdateDetallePedidoInput,
  PEDIDO_ESTADOS,
  DETALLE_PEDIDO_ESTADOS,
  pedidoEstadoLabels,
  detallePedidoEstadoLabels,
  esTransicionValida,
} from "@plato/shared";
import { StatCard } from "@/components/stat-card";
import {
  getPedidos,
  getPedidosCocina,
  createPedido,
  updatePedido,
  createDetallePedido,
  updateDetallePedido,
  deleteDetallePedido,
} from "@/lib/api";
import { getMesasClient, getProductos } from "@/lib/api";
import { useAuth, hasPermission } from "@/lib/auth";

// Tipos extendidos que coinciden con la respuesta real de la API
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
  detalles: DetallePedidoAPI[];
}

interface DetallePedidoAPI {
  id: string;
  productoId: string;
  producto: { nombre: string; precio: number } | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  estado: DetallePedidoEstado;
  notas: string | null;
}

interface ProductoAPI extends Producto {
  activo: boolean;
}

const pedidoEstadoStyle: Record<PedidoEstado, { dot: string; badge: string }> = {
  pendiente: { dot: "bg-stone-400", badge: "bg-stone-100 text-stone-600 ring-stone-500/20" },
  en_preparacion: { dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  listo: { dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  entregado: { dot: "bg-blue-500", badge: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  cobrado: { dot: "bg-emerald-700", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  anulado: { dot: "bg-rose-500", badge: "bg-rose-50 text-rose-700 ring-rose-600/20" },
};

const detalleEstadoStyle: Record<DetallePedidoEstado, { badge: string }> = {
  pendiente: { badge: "bg-stone-100 text-stone-600 ring-stone-500/20" },
  en_preparacion: { badge: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  listo: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  entregado: { badge: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  anulado: { badge: "bg-rose-50 text-rose-700 ring-rose-600/20" },
};

// Demo data for fallback
const demoPedidos: PedidoAPI[] = [
  {
    id: "demo-1",
    mesaId: "mesa-1",
    mesa: { id: "mesa-1", numero: 1, zona: "Salón" },
    meseroId: "user-1",
    mesero: { nombre: "Laura" },
    estado: "en_preparacion",
    total: 45.5,
    notas: null,
    abiertoEn: new Date().toISOString(),
    cerradoEn: null,
    detalles: [
      { id: "d1", productoId: "p1", producto: { nombre: "Ceviche Mixto", precio: 12.5 }, cantidad: 2, precioUnitario: 12.5, subtotal: 25, estado: "en_preparacion", notas: "Sin cebolla" },
      { id: "d2", productoId: "p2", producto: { nombre: "Cerveza", precio: 5.0 }, cantidad: 3, precioUnitario: 5.0, subtotal: 15, estado: "pendiente", notas: null },
      { id: "d3", productoId: "p3", producto: { nombre: "Arroz con pollo", precio: 13.5 }, cantidad: 1, precioUnitario: 13.5, subtotal: 13.5, estado: "listo", notas: "Sin cilantro" },
    ],
  },
  {
    id: "demo-2",
    mesaId: "mesa-2",
    mesa: { id: "mesa-2", numero: 5, zona: "Terraza" },
    meseroId: "user-2",
    mesero: { nombre: "Andrés" },
    estado: "entregado",
    total: 78.0,
    notas: null,
    abiertoEn: new Date(Date.now() - 3600000).toISOString(),
    cerradoEn: null,
    detalles: [
      { id: "d4", productoId: "p4", producto: { nombre: "Seco de chivo", precio: 16.0 }, cantidad: 2, precioUnitario: 16.0, subtotal: 32, estado: "entregado", notas: null },
      { id: "d5", productoId: "p5", producto: { nombre: "Jugo natural", precio: 3.5 }, cantidad: 2, precioUnitario: 3.5, subtotal: 7, estado: "entregado", notas: null },
      { id: "d6", productoId: "p6", producto: { nombre: "Flan", precio: 4.0 }, cantidad: 2, precioUnitario: 4.0, subtotal: 8, estado: "listo", notas: null },
    ],
  },
];

const demoMesasSimple: Mesa[] = [
  { id: "mesa-1", numero: 1, capacidad: 2, zona: "Salón", estado: "ocupada", mesero: "Laura" },
  { id: "mesa-2", numero: 5, capacidad: 4, zona: "Terraza", estado: "ocupada", mesero: "Andrés" },
  { id: "mesa-3", numero: 3, capacidad: 4, zona: "Salón", estado: "libre", mesero: null },
  { id: "mesa-4", numero: 4, capacidad: 6, zona: "Terraza", estado: "libre", mesero: null },
];

const demoProductosSimple: ProductoAPI[] = [
  { id: "p1", categoriaId: "cat-1", nombre: "Ceviche Mixto", descripcion: null, precio: 12.5, disponible: true, activo: true, imagenUrl: null },
  { id: "p2", categoriaId: "cat-1", nombre: "Cerveza", descripcion: null, precio: 5.0, disponible: true, activo: true, imagenUrl: null },
  { id: "p3", categoriaId: "cat-2", nombre: "Arroz con pollo", descripcion: null, precio: 13.5, disponible: true, activo: true, imagenUrl: null },
  { id: "p4", categoriaId: "cat-2", nombre: "Seco de chivo", descripcion: null, precio: 16.0, disponible: true, activo: true, imagenUrl: null },
  { id: "p5", categoriaId: "cat-3", nombre: "Jugo natural", descripcion: null, precio: 3.5, disponible: true, activo: true, imagenUrl: null },
  { id: "p6", categoriaId: "cat-3", nombre: "Flan", descripcion: null, precio: 4.0, disponible: true, activo: true, imagenUrl: null },
];

function formatDateTime(date: string | Date) {
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(date));
}

function getMeseroNombre(pedido: PedidoAPI): string {
  return pedido.mesero?.nombre ?? "—";
}

function getProductoNombre(detalle: DetallePedidoAPI): string {
  return detalle.producto?.nombre ?? "Producto desconocido";
}

export default function PedidosPage() {
  const { user, isLoading: authLoading } = useAuth();

  // Data state
  const [pedidos, setPedidos] = useState<PedidoAPI[]>([]);
  const [pedidosCocina, setPedidosCocina] = useState<PedidoAPI[]>([]);
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [productos, setProductos] = useState<ProductoAPI[]>([]);
  const [source, setSource] = useState<"api" | "demo">("demo");

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroMesa, setFiltroMesa] = useState("");
  const [filtroFechaDesde, setFiltroFechaDesde] = useState("");
  const [filtroFechaHasta, setFiltroFechaHasta] = useState("");
  const [view, setView] = useState<"list" | "detail" | "create" | "cocina">("list");
  const [selectedPedido, setSelectedPedido] = useState<PedidoAPI | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPedido, setEditingPedido] = useState<PedidoAPI | null>(null);

  // Permissions
  const canWrite = user ? hasPermission(user, "pedidos:write") : false;
  const canViewCocina = user ? hasPermission(user, "pedidos:read") && ["COCINA", "ADMIN", "GERENTE"].includes(user.rol) : false;

  // Load data
  const loadPedidos = async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getPedidos({
        mesaId: filtroMesa || undefined,
        estado: filtroEstado as PedidoEstado | undefined,
        desde: filtroFechaDesde || undefined,
        hasta: filtroFechaHasta || undefined,
      });
      setPedidos(result.data as unknown as PedidoAPI[]);
      setSource("api");
    } catch {
      setPedidos(demoPedidos);
      setSource("demo");
    } finally {
      setIsLoading(false);
    }
  };

  const loadPedidosCocina = async () => {
    try {
      const result = await getPedidosCocina();
      setPedidosCocina(result as unknown as PedidoAPI[]);
    } catch {
      setPedidosCocina(demoPedidos.filter((p) => p.estado === "pendiente" || p.estado === "en_preparacion"));
    }
  };

  const loadMesas = async () => {
    try {
      const result = await getMesasClient();
      setMesas(result.mesas);
    } catch {
      setMesas(demoMesasSimple);
    }
  };

  const loadProductos = async () => {
    try {
      const result = await getProductos({ disponible: true });
      setProductos(result.data as ProductoAPI[]);
    } catch {
      setProductos(demoProductosSimple);
    }
  };

  useEffect(() => {
    loadPedidos();
    loadPedidosCocina();
    loadMesas();
    loadProductos();
  }, [filtroEstado, filtroMesa, filtroFechaDesde, filtroFechaHasta]);

  // Handlers
  const handleCreate = async (data: CreatePedidoInput) => {
    setIsSubmitting(true);
    setError("");
    try {
      const newPedido = await createPedido(data);
      setPedidos((prev) => [newPedido as unknown as PedidoAPI, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear pedido");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data: UpdatePedidoInput) => {
    if (!selectedPedido) return;
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await updatePedido(selectedPedido.id, data);
      setPedidos((prev) => prev.map((p) => (p.id === selectedPedido.id ? (updated as unknown as PedidoAPI) : p)));
      setIsModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar pedido");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (data: CreatePedidoInput | UpdatePedidoInput) => {
    if (editingPedido) {
      await handleUpdate(data as UpdatePedidoInput);
    } else {
      await handleCreate(data as CreatePedidoInput);
    }
  };

  const handleEstadoChange = async (pedido: PedidoAPI, nuevoEstado: PedidoEstado) => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await updatePedido(pedido.id, { estado: nuevoEstado });
      setPedidos((prev) => prev.map((p) => (p.id === pedido.id ? (updated as unknown as PedidoAPI) : p)));
      setPedidosCocina((prev) => prev.map((p) => (p.id === pedido.id ? (updated as unknown as PedidoAPI) : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar estado");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDetalleEstadoChange = async (pedido: PedidoAPI, detalle: DetallePedidoAPI, nuevoEstado: DetallePedidoEstado) => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await updateDetallePedido(pedido.id, detalle.id, { estado: nuevoEstado });
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedido.id
            ? { ...p, detalles: p.detalles.map((d) => (d.id === detalle.id ? (updated as unknown as DetallePedidoAPI) : d)) }
            : p
        )
      );
      setPedidosCocina((prev) =>
        prev.map((p) =>
          p.id === pedido.id
            ? { ...p, detalles: p.detalles.map((d) => (d.id === detalle.id ? (updated as unknown as DetallePedidoAPI) : d)) }
            : p
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar estado de línea");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDetalleDelete = async (pedido: PedidoAPI, detalleId: string) => {
    if (!confirm("¿Eliminar esta línea del pedido?")) return;
    setIsSubmitting(true);
    setError("");
    try {
      await deleteDetallePedido(pedido.id, detalleId);
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedido.id ? { ...p, detalles: p.detalles.filter((d) => d.id !== detalleId) } : p
        )
      );
      setPedidosCocina((prev) =>
        prev.map((p) =>
          p.id === pedido.id ? { ...p, detalles: p.detalles.filter((d) => d.id !== detalleId) } : p
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar línea");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddDetalle = async (pedidoId: string, data: CreateDetallePedidoInput) => {
    setIsSubmitting(true);
    setError("");
    try {
      const newDetalle = await createDetallePedido(pedidoId, data);
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedidoId ? { ...p, detalles: [...p.detalles, (newDetalle as unknown as DetallePedidoAPI)] } : p
        )
      );
      setIsModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al agregar línea");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreate = () => {
    setEditingPedido(null);
    setSelectedPedido(null);
    setIsModalOpen(true);
  };

  const openDetail = (pedido: PedidoAPI) => {
    setSelectedPedido(pedido);
    setView("detail");
  };

  const backToList = () => {
    setView("list");
    setSelectedPedido(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  const filteredPedidos = pedidos.filter((p) => {
    if (filtroEstado && p.estado !== filtroEstado) return false;
    if (filtroMesa && p.mesaId !== filtroMesa) return false;
    return true;
  });

  const total = pedidos.length;
  const pendientes = pedidos.filter((p) => p.estado === "pendiente").length;
  const enPreparacion = pedidos.filter((p) => p.estado === "en_preparacion").length;
  const listos = pedidos.filter((p) => p.estado === "listo").length;
  const entregados = pedidos.filter((p) => p.estado === "entregado").length;
  const porCobrar = pedidos.filter((p) => p.estado === "entregado" || p.estado === "cobrado").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">Pedidos</h1>
          <p className="mt-1 text-sm text-stone-500">Gestiona los pedidos del restaurante</p>
        </div>
        <div className="flex gap-2">
          {canWrite && (
            <button
              onClick={openCreate}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Nuevo Pedido
            </button>
          )}
          {canViewCocina && (
            <button
              onClick={() => setView("cocina")}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
            >
              Vista Cocina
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
          Conectado a la API en vivo · {total} pedidos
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

      {/* Stats */}
      <section aria-label="Indicadores de pedidos" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Total" value={String(total)} hint={`${pendientes} pendientes`} tone="stone" />
        <StatCard label="En preparación" value={String(enPreparacion)} hint="Cocina trabajando" tone="amber" />
        <StatCard label="Listos" value={String(listos)} hint="Para entregar" tone="emerald" />
        <StatCard label="Entregados" value={String(entregados)} hint="En mesa" tone="emerald" />
        <StatCard label="Por cobrar" value={String(porCobrar)} hint="Cuentas abiertas" tone="rose" />
      </section>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        >
          <option value="">Todos los estados</option>
          {PEDIDO_ESTADOS.map((estado) => (
            <option key={estado} value={estado}>
              {pedidoEstadoLabels[estado]}
            </option>
          ))}
        </select>
        <select
          value={filtroMesa}
          onChange={(e) => setFiltroMesa(e.target.value)}
          className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        >
          <option value="">Todas las mesas</option>
          {mesas.map((mesa) => (
            <option key={mesa.id} value={mesa.id}>
              Mesa {mesa.numero} ({mesa.zona})
            </option>
          ))}
        </select>
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Buscar por mesa o mesero..."
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="date"
            value={filtroFechaDesde}
            onChange={(e) => setFiltroFechaDesde(e.target.value)}
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder="Desde"
          />
          <input
            type="date"
            value={filtroFechaHasta}
            onChange={(e) => setFiltroFechaHasta(e.target.value)}
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder="Hasta"
          />
        </div>
      </div>

      {/* Detail View */}
      {view === "detail" && selectedPedido && (
        <PedidoDetailView
          pedido={selectedPedido}
          onBack={backToList}
          onEstadoChange={handleEstadoChange}
          onDetalleEstadoChange={handleDetalleEstadoChange}
          onDetalleDelete={handleDetalleDelete}
          onAddDetalle={handleAddDetalle}
          productos={productos}
          canWrite={canWrite}
          isLoading={isSubmitting}
        />
      )}

      {/* Create View */}
      {view === "create" && (
        <PedidoCreateView
          onBack={backToList}
          onSubmit={handleCreate}
          mesas={mesas.filter((m) => m.estado === "libre" || m.estado === "reservada")}
          productos={productos.filter((p) => p.disponible)}
          isLoading={isSubmitting}
        />
      )}

      {/* Kitchen View */}
      {view === "cocina" && (
        <CocinaView
          pedidos={pedidosCocina}
          onBack={backToList}
          onDetalleEstadoChange={handleDetalleEstadoChange}
          canWrite={canWrite}
          isLoading={isLoading}
        />
      )}

      {/* List View */}
      {view === "list" && (
        <PedidoListView
          pedidos={filteredPedidos}
          onOpenDetail={openDetail}
          onEstadoChange={canWrite ? handleEstadoChange : undefined}
          canWrite={canWrite}
          isLoading={isLoading}
        />
      )}

      {/* Create/Edit Modal */}
      {view === "list" && isModalOpen && (
        <PedidoModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmit}
          editingPedido={editingPedido}
          mesas={mesas.filter((m) => m.estado === "libre" || m.estado === "reservada")}
          productos={productos.filter((p) => p.disponible)}
          isLoading={isSubmitting}
        />
      )}
    </div>
  );
}

// ============================================
// SUB-COMPONENTS
// ============================================

interface PedidoListViewProps {
  pedidos: PedidoAPI[];
  onOpenDetail: (pedido: PedidoAPI) => void;
  onEstadoChange?: (pedido: PedidoAPI, nuevoEstado: PedidoEstado) => void;
  canWrite: boolean;
  isLoading: boolean;
}

function PedidoListView({ pedidos, onOpenDetail, onEstadoChange, canWrite, isLoading }: PedidoListViewProps) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Lista de Pedidos</h2>
          <p className="text-xs text-stone-500">{pedidos.length} pedidos</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-stone-200 bg-white p-4 space-y-2">
              <div className="h-4 w-1/4 bg-stone-200 rounded" />
              <div className="h-4 w-1/2 bg-stone-200 rounded" />
            </div>
          ))}
        </div>
      ) : pedidos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-stone-500">
          <svg className="size-12 text-stone-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <p className="text-sm">No hay pedidos registrados</p>
          {canWrite && (
            <button
              onClick={() => console.log("open create")}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Crear primer pedido
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-stone-500 border-b border-stone-200">
                <th className="pb-2 pr-4">Mesa</th>
                <th className="pb-2 pr-4">Mesero</th>
                <th className="pb-2 pr-4">Estado</th>
                <th className="pb-2 pr-4">Total</th>
                <th className="pb-2 pr-4">Creado</th>
                <th className="pb-2 pr-4">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="py-3 pr-4 font-medium text-stone-900">Mesa {pedido.mesa?.numero ?? "—"}</td>
                  <td className="py-3 pr-4 text-stone-600">{getMeseroNombre(pedido)}</td>
                  <td className="py-3 pr-4">
                    {onEstadoChange ? (
                      <select
                        value={pedido.estado}
                        onChange={(e) => onEstadoChange(pedido, e.target.value as PedidoEstado)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${pedidoEstadoStyle[pedido.estado].badge} bg-transparent border-none appearance-none cursor-pointer`}
                      >
                        {PEDIDO_ESTADOS.filter((e) => esTransicionValida(pedido.estado, e)).map((estado) => (
                          <option key={estado} value={estado}>
                            {pedidoEstadoLabels[estado]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${pedidoEstadoStyle[pedido.estado].badge}`}>
                        {pedidoEstadoLabels[pedido.estado]}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-medium text-stone-900 tabular-nums">${Number(pedido.total).toFixed(2)}</td>
                  <td className="py-3 pr-4 text-stone-500">{formatDateTime(pedido.abiertoEn)}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onOpenDetail(pedido)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 transition"
                        title="Ver detalle"
                      >
                        <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {canWrite && (
                        <button
                          onClick={() => console.log("edit")}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 transition"
                          title="Editar"
                        >
                          <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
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
    </div>
  );
}

interface PedidoDetailViewProps {
  pedido: PedidoAPI;
  onBack: () => void;
  onEstadoChange: (pedido: PedidoAPI, nuevoEstado: PedidoEstado) => void;
  onDetalleEstadoChange: (pedido: PedidoAPI, detalle: DetallePedidoAPI, nuevoEstado: DetallePedidoEstado) => void;
  onDetalleDelete: (pedido: PedidoAPI, detalleId: string) => void;
  onAddDetalle: (pedidoId: string, data: CreateDetallePedidoInput) => void;
  productos: ProductoAPI[];
  canWrite: boolean;
  isLoading: boolean;
}

function PedidoDetailView({
  pedido,
  onBack,
  onEstadoChange,
  onDetalleEstadoChange,
  onDetalleDelete,
  onAddDetalle,
  productos,
  canWrite,
  isLoading,
}: PedidoDetailViewProps) {
  const [isDetalleModalOpen, setIsDetalleModalOpen] = useState(false);
  const [isEstadoModalOpen, setIsEstadoModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button onClick={onBack} className="mb-2 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700">
            <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Volver
          </button>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Pedido #{pedido.id.slice(-6)}</h1>
          <p className="mt-1 text-sm text-stone-500">Mesa {pedido.mesa?.numero ?? "—"} · {getMeseroNombre(pedido)}</p>
        </div>
        <div className="flex gap-2">
          {canWrite && pedido.estado !== "cobrado" && pedido.estado !== "anulado" && (
            <button
              onClick={() => setIsEstadoModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Cambiar Estado
            </button>
          )}
          {canWrite && pedido.estado === "pendiente" && (
            <button
              onClick={() => setIsDetalleModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
            >
              Agregar Producto
            </button>
          )}
        </div>
      </div>

      {/* Estado badge */}
      <div className="flex items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-sm font-medium ring-1 ${pedidoEstadoStyle[pedido.estado].badge}`}>
          {pedidoEstadoLabels[pedido.estado]}
        </span>
        <span className="text-sm text-stone-500">Total: <span className="font-semibold text-stone-900">${Number(pedido.total).toFixed(2)}</span></span>
        <span className="text-sm text-stone-500">Creado: {formatDateTime(pedido.abiertoEn)}</span>
      </div>

      {/* Detalles table */}
      <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Productos</h2>
            <p className="text-xs text-stone-500">{pedido.detalles.length} líneas</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-stone-500 border-b border-stone-200">
                <th className="pb-2 pr-4">Producto</th>
                <th className="pb-2 pr-4">Cant.</th>
                <th className="pb-2 pr-4">P. Unit.</th>
                <th className="pb-2 pr-4">Subtotal</th>
                <th className="pb-2 pr-4">Estado</th>
                <th className="pb-2 pr-4">Notas</th>
                <th className="pb-2 pr-4">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedido.detalles.map((detalle) => (
                <tr key={detalle.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="py-3 pr-4 font-medium text-stone-900">{getProductoNombre(detalle)}</td>
                  <td className="py-3 pr-4 text-stone-600">{detalle.cantidad}</td>
                  <td className="py-3 pr-4 text-stone-600">${Number(detalle.precioUnitario).toFixed(2)}</td>
                  <td className="py-3 pr-4 font-medium text-stone-900">${Number(detalle.subtotal).toFixed(2)}</td>
                  <td className="py-3 pr-4">
                    {canWrite && pedido.estado !== "cobrado" && pedido.estado !== "anulado" && detalle.estado !== "entregado" && detalle.estado !== "anulado" ? (
                      <select
                        value={detalle.estado}
                        onChange={(e) => onDetalleEstadoChange(pedido, detalle, e.target.value as DetallePedidoEstado)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${detalleEstadoStyle[detalle.estado].badge} bg-transparent border-none appearance-none cursor-pointer`}
                      >
                        {DETALLE_PEDIDO_ESTADOS.filter((e) => esTransicionValida(detalle.estado, e, true)).map((estado) => (
                          <option key={estado} value={estado}>
                            {detallePedidoEstadoLabels[estado]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${detalleEstadoStyle[detalle.estado].badge}`}>
                        {detallePedidoEstadoLabels[detalle.estado]}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-stone-500 text-xs">{detalle.notas ?? "—"}</td>
                  <td className="py-3 pr-4">
                    {canWrite && pedido.estado === "pendiente" && (
                      <button
                        onClick={() => onDetalleDelete(pedido, detalle.id)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="Eliminar línea"
                      >
                        <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Estado Modal */}
      {isEstadoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-stone-900 mb-4">Cambiar estado del pedido</h3>
            <div className="space-y-3">
              {PEDIDO_ESTADOS.filter((e) => esTransicionValida(pedido.estado, e)).map((estado) => (
                <button
                  key={estado}
                  onClick={() => {
                    onEstadoChange(pedido, estado);
                    setIsEstadoModalOpen(false);
                  }}
                  disabled={isLoading}
                  className="w-full text-left rounded-xl border border-stone-200 bg-white p-4 hover:bg-stone-50 transition disabled:opacity-50"
                >
                  <p className="font-medium text-stone-900">{pedidoEstadoLabels[estado]}</p>
                </button>
              ))}
            </div>
            <button
              onClick={() => setIsEstadoModalOpen(false)}
              className="mt-4 w-full rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 transition"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Agregar Producto Modal */}
      {isDetalleModalOpen && (
        <DetallePedidoModal
          isOpen={isDetalleModalOpen}
          onClose={() => setIsDetalleModalOpen(false)}
          onSubmit={(data) => onAddDetalle(pedido.id, data)}
          productos={productos}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}

interface PedidoCreateViewProps {
  onBack: () => void;
  onSubmit: (data: CreatePedidoInput) => void;
  mesas: Mesa[];
  productos: ProductoAPI[];
  isLoading: boolean;
}

function PedidoCreateView({ onBack, onSubmit, mesas, productos, isLoading }: PedidoCreateViewProps) {
  const [detalles, setDetalles] = useState<CreateDetallePedidoInput[]>([]);
  const [mesaId, setMesaId] = useState("");
  const [notas, setNotas] = useState("");

  const addDetalle = (producto: ProductoAPI) => {
    const existing = detalles.find((d) => d.productoId === producto.id);
    if (existing) {
      setDetalles(
        detalles.map((d) =>
          d.productoId === producto.id ? { ...d, cantidad: d.cantidad + 1 } : d
        )
      );
    } else {
      setDetalles([...detalles, { productoId: producto.id, cantidad: 1, notas: null }]);
    }
  };

  const updateDetalle = (productoId: string, cantidad: number) => {
    if (cantidad <= 0) {
      setDetalles(detalles.filter((d) => d.productoId !== productoId));
    } else {
      setDetalles(detalles.map((d) => (d.productoId === productoId ? { ...d, cantidad } : d)));
    }
  };

  const total = detalles.reduce((sum, d) => {
    const prod = productos.find((p) => p.id === d.productoId);
    return sum + (prod?.precio ?? 0) * d.cantidad;
  }, 0);

  const handleSubmit = () => {
    if (!mesaId || detalles.length === 0) return;
    onSubmit({ mesaId, detalles, notas: notas || null });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700">
          <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Volver
        </button>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Nuevo Pedido</h1>
      </div>

      {/* Mesa selector */}
      <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900 mb-3">Mesa</h3>
        <select
          value={mesaId}
          onChange={(e) => setMesaId(e.target.value)}
          className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        >
          <option value="">Seleccionar mesa</option>
          {mesas.map((mesa) => (
            <option key={mesa.id} value={mesa.id}>
              Mesa {mesa.numero} ({mesa.zona}) - {mesa.capacidad} personas
            </option>
          ))}
        </select>
      </div>

      {/* Productos */}
      <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-stone-900 mb-3">Productos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {productos.map((producto) => (
            <button
              key={producto.id}
              type="button"
              onClick={() => addDetalle(producto)}
              className="text-left rounded-xl border border-stone-200 bg-white p-3 hover:border-emerald-300 hover:bg-emerald-50 transition"
            >
              <p className="font-medium text-stone-900 truncate">{producto.nombre}</p>
              <p className="text-xs text-stone-500 truncate">{producto.descripcion ?? "Sin descripción"}</p>
              <p className="mt-1 text-sm font-semibold text-emerald-700">${Number(producto.precio).toFixed(2)}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Detalles del pedido */}
      {detalles.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-stone-900 mb-3">Detalle del pedido</h3>
          <div className="space-y-2">
            {detalles.map((detalle) => {
              const prod = productos.find((p) => p.id === detalle.productoId);
              return (
                <div key={detalle.productoId} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <p className="font-medium text-stone-900 truncate">{prod?.nombre}</p>
                    <p className="text-xs text-stone-500">${Number(prod?.precio ?? 0).toFixed(2)} c/u</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDetalle(detalle.productoId, detalle.cantidad - 1)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 transition"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                    </button>
                    <span className="w-10 text-center font-medium text-stone-900">{detalle.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => updateDetalle(detalle.productoId, detalle.cantidad + 1)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 transition"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <span className="w-24 text-right font-semibold text-stone-900">${(Number(prod?.precio ?? 0) * detalle.cantidad).toFixed(2)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex justify-end">
            <p className="text-lg font-semibold text-stone-900">Total: ${total.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Notas */}
      <div className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <label className="block text-sm font-medium text-stone-700 mb-2">Notas (opcional)</label>
        <textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          placeholder="Alergias, preferencias, etc."
        />
      </div>

      {/* Submit */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!mesaId || detalles.length === 0 || isLoading}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {isLoading ? "Creando..." : "Crear Pedido"}
        </button>
      </div>
    </div>
  );
}

interface CocinaViewProps {
  pedidos: PedidoAPI[];
  onBack: () => void;
  onDetalleEstadoChange: (pedido: PedidoAPI, detalle: DetallePedidoAPI, nuevoEstado: DetallePedidoEstado) => void;
  canWrite: boolean;
  isLoading: boolean;
}

function CocinaView({ pedidos, onBack, onDetalleEstadoChange, canWrite, isLoading }: CocinaViewProps) {
  const pedidosEnPreparacion = pedidos.filter((p) => p.estado === "pendiente" || p.estado === "en_preparacion");

  return (
    <div className="space-y-6">
      <div>
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700">
          <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Volver a lista
        </button>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Vista Cocina / Barra</h1>
        <p className="mt-1 text-sm text-stone-500">Pedidos en preparación ({pedidosEnPreparacion.length})</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm animate-pulse space-y-3">
              <div className="h-5 w-1/4 bg-stone-200 rounded" />
              <div className="h-3 w-1/2 bg-stone-200 rounded" />
              <div className="space-y-2">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="h-12 w-full bg-stone-200 rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : pedidosEnPreparacion.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-stone-500">
          <svg className="size-12 text-stone-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-sm">No hay pedidos en preparación</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {pedidosEnPreparacion.map((pedido) => (
            <div key={pedido.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-stone-900">Mesa {pedido.mesa?.numero ?? "—"}</h3>
                  <p className="text-xs text-stone-500">Mesero: {getMeseroNombre(pedido)}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-medium ring-1 ${pedidoEstadoStyle[pedido.estado].badge}`}>
                  {pedidoEstadoLabels[pedido.estado]}
                </span>
              </div>
              <div className="space-y-2">
                {pedido.detalles
                  .filter((d) => d.estado !== "entregado" && d.estado !== "anulado")
                  .map((detalle) => (
                    <div key={detalle.id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <p className="font-medium text-stone-900 truncate">{getProductoNombre(detalle)}</p>
                        <p className="text-xs text-stone-500">{detalle.cantidad} x ${Number(detalle.precioUnitario).toFixed(2)}</p>
                        {detalle.notas && <p className="text-xs text-stone-400 italic">{detalle.notas}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${detalleEstadoStyle[detalle.estado].badge}`}>
                          {detallePedidoEstadoLabels[detalle.estado]}
                        </span>
                        {canWrite && (
                          <select
                            value={detalle.estado}
                            onChange={(e) => onDetalleEstadoChange(pedido, detalle, e.target.value as DetallePedidoEstado)}
                            className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                          >
                            {DETALLE_PEDIDO_ESTADOS.filter((e) => esTransicionValida(detalle.estado, e, true)).map((estado) => (
                              <option key={estado} value={estado}>
                                {detallePedidoEstadoLabels[estado]}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface PedidoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePedidoInput | UpdatePedidoInput) => void;
  editingPedido: PedidoAPI | null;
  mesas: Mesa[];
  productos: ProductoAPI[];
  isLoading: boolean;
}

function PedidoModal({ isOpen, onClose, onSubmit, editingPedido, mesas, productos, isLoading }: PedidoModalProps) {
  const [detalles, setDetalles] = useState<CreateDetallePedidoInput[]>([]);
  const [mesaId, setMesaId] = useState("");
  const [notas, setNotas] = useState("");
  const [showProductos, setShowProductos] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingPedido) {
        setMesaId(editingPedido.mesaId);
        setNotas(editingPedido.notas ?? "");
        setDetalles(
          editingPedido.detalles.map((d) => ({
            productoId: d.productoId,
            cantidad: d.cantidad,
            notas: d.notas,
          }))
        );
      } else {
        setMesaId("");
        setNotas("");
        setDetalles([]);
      }
      setShowProductos(false);
    }
  }, [isOpen, editingPedido]);

  const addDetalle = (producto: ProductoAPI) => {
    const existing = detalles.find((d) => d.productoId === producto.id);
    if (existing) {
      setDetalles(
        detalles.map((d) =>
          d.productoId === producto.id ? { ...d, cantidad: d.cantidad + 1 } : d
        )
      );
    } else {
      setDetalles([...detalles, { productoId: producto.id, cantidad: 1, notas: null }]);
    }
    setShowProductos(false);
  };

  const updateDetalle = (productoId: string, cantidad: number) => {
    if (cantidad <= 0) {
      setDetalles(detalles.filter((d) => d.productoId !== productoId));
    } else {
      setDetalles(detalles.map((d) => (d.productoId === productoId ? { ...d, cantidad } : d)));
    }
  };

  const total = detalles.reduce((sum, d) => {
    const prod = productos.find((p) => p.id === d.productoId);
    return sum + (prod?.precio ?? 0) * d.cantidad;
  }, 0);

  const handleSubmit = () => {
    if (!mesaId || detalles.length === 0) return;
    onSubmit({ mesaId, detalles, notas: notas || null });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-stone-900">
            {editingPedido ? "Editar Pedido" : "Nuevo Pedido"}
          </h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition">
            <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mesa selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-stone-700 mb-1">Mesa *</label>
          <select
            value={mesaId}
            onChange={(e) => setMesaId(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            required
          >
            <option value="">Seleccionar mesa</option>
            {mesas.map((mesa) => (
              <option key={mesa.id} value={mesa.id}>
                Mesa {mesa.numero} ({mesa.zona}) - {mesa.capacidad} personas
              </option>
            ))}
          </select>
        </div>

        {/* Productos */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-stone-700">Productos</label>
            <button
              type="button"
              onClick={() => setShowProductos(!showProductos)}
              className="text-sm text-emerald-600 hover:text-emerald-700"
            >
              {showProductos ? "Ocultar" : "Agregar"} productos
            </button>
          </div>
          {showProductos && (
            <div className="mb-4 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto rounded-xl border border-stone-200 p-3">
              {productos.map((producto) => (
                <button
                  key={producto.id}
                  type="button"
                  onClick={() => addDetalle(producto)}
                  className="text-left rounded-lg border border-stone-200 bg-white p-2 hover:border-emerald-300 hover:bg-emerald-50 transition"
                >
                  <p className="font-medium text-stone-900 truncate text-sm">{producto.nombre}</p>
                  <p className="text-xs text-emerald-700">${Number(producto.precio).toFixed(2)}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detalles */}
        {detalles.length > 0 && (
          <div className="mb-4 space-y-2">
            <label className="block text-sm font-medium text-stone-700 mb-2">Detalle del pedido</label>
            {detalles.map((detalle) => {
              const prod = productos.find((p) => p.id === detalle.productoId);
              return (
                <div key={detalle.productoId} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <p className="font-medium text-stone-900 truncate">{prod?.nombre}</p>
                    <p className="text-xs text-stone-500">${Number(prod?.precio ?? 0).toFixed(2)} c/u</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDetalle(detalle.productoId, detalle.cantidad - 1)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 transition"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                    </button>
                    <span className="w-10 text-center font-medium text-stone-900">{detalle.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => updateDetalle(detalle.productoId, detalle.cantidad + 1)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 transition"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                    <span className="w-24 text-right font-semibold text-stone-900">${(Number(prod?.precio ?? 0) * detalle.cantidad).toFixed(2)}</span>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end">
              <p className="text-lg font-semibold text-stone-900">Total: ${total.toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* Notas */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-stone-700 mb-1">Notas</label>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder="Alergias, preferencias, etc."
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!mesaId || detalles.length === 0 || isLoading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {isLoading ? "Guardando..." : editingPedido ? "Actualizar" : "Crear"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface DetallePedidoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDetallePedidoInput) => void;
  productos: ProductoAPI[];
  isLoading: boolean;
}

function DetallePedidoModal({ isOpen, onClose, onSubmit, productos, isLoading }: DetallePedidoModalProps) {
  const [productoId, setProductoId] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [notas, setNotas] = useState("");

  const handleSubmit = () => {
    if (!productoId) return;
    onSubmit({ productoId, cantidad, notas: notas || null });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-stone-900">Agregar producto</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition">
            <svg className="size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Producto *</label>
            <select
              value={productoId}
              onChange={(e) => setProductoId(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              required
            >
              <option value="">Seleccionar producto</option>
              {productos.map((producto) => (
                <option key={producto.id} value={producto.id}>
                  {producto.nombre} - ${Number(producto.precio).toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Cantidad *</label>
            <input
              type="number"
              min="1"
              max="50"
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Notas</label>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              placeholder="Sin cebolla, punto medio, etc."
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!productoId || isLoading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {isLoading ? "Agregando..." : "Agregar"}
          </button>
        </div>
      </div>
    </div>
  );
}