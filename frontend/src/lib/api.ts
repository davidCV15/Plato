import type { Mesa, CreateMesaInput, UpdateMesaInput, MesaEstado, Categoria, Producto, CreateCategoriaInput, UpdateCategoriaInput, CreateProductoInput, UpdateProductoInput, Pedido, DetallePedido, CreatePedidoInput, UpdatePedidoInput, CreateDetallePedidoInput, UpdateDetallePedidoInput, PedidoEstado, DetallePedidoEstado, MetodoPago, CreatePagoInput, Pago, CreateFacturaInput, Factura, CierreMesa } from "@plato/shared";
import { demoMesas } from "./demo-data";
import { authenticatedFetch } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type MesasSource = "api" | "demo";

export interface MesasResult {
  mesas: Mesa[];
  source: MesasSource;
}

export async function getMesas(): Promise<MesasResult> {
  try {
    const response = await authenticatedFetch(`${API_URL}/api/v1/mesas`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`La API respondió con estado ${response.status}`);
    }

    const body = (await response.json()) as { data: Mesa[] };
    return { mesas: body.data, source: "api" };
  } catch {
    return { mesas: demoMesas, source: "demo" };
  }
}

// Client-side version with timeout
export async function getMesasClient(): Promise<MesasResult> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const response = await authenticatedFetch(`${API_URL}/api/v1/mesas`, {
      cache: "no-store",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`La API respondió con estado ${response.status}`);
    }

    const body = (await response.json()) as { data: Mesa[] };
    return { mesas: body.data, source: "api" };
  } catch {
    return { mesas: demoMesas, source: "demo" };
  }
}

// POST /api/v1/mesas - Crear mesa
export async function createMesa(data: CreateMesaInput): Promise<Mesa> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/mesas`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al crear mesa");
  }

  const body = (await response.json()) as { data: Mesa };
  return body.data;
}

// PUT /api/v1/mesas/:id - Actualizar mesa
export async function updateMesa(id: string, data: UpdateMesaInput): Promise<Mesa> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/mesas/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al actualizar mesa");
  }

  const body = (await response.json()) as { data: Mesa };
  return body.data;
}

// PATCH /api/v1/mesas/:id/estado - Cambiar solo estado
export async function updateMesaEstado(id: string, estado: MesaEstado): Promise<Mesa> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/mesas/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al cambiar estado");
  }

  const body = (await response.json()) as { data: Mesa };
  return body.data;
}

// DELETE /api/v1/mesas/:id - Eliminar mesa
export async function deleteMesa(id: string): Promise<void> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/mesas/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al eliminar mesa");
  }
}

// ============================================
// CATÁLOGO: CATEGORÍAS
// ============================================

export interface CategoriasResult {
  data: Categoria[];
  meta: { total: number };
}

export async function getCategorias(activasOnly = false): Promise<CategoriasResult> {
  try {
    const url = activasOnly ? `${API_URL}/api/v1/categorias?activas=true` : `${API_URL}/api/v1/categorias`;
    const response = await authenticatedFetch(url, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`La API respondió con estado ${response.status}`);
    }

    return await response.json();
  } catch {
    return { data: [], meta: { total: 0 } };
  }
}

export async function createCategoria(data: CreateCategoriaInput): Promise<Categoria> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/categorias`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al crear categoría");
  }

  return (await response.json()).data;
}

export async function updateCategoria(id: string, data: UpdateCategoriaInput): Promise<Categoria> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/categorias/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al actualizar categoría");
  }

  return (await response.json()).data;
}

export async function deleteCategoria(id: string): Promise<void> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/categorias/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al eliminar categoría");
  }
}

// ============================================
// CATÁLOGO: PRODUCTOS
// ============================================

export interface ProductosResult {
  data: Producto[];
  meta: { total: number };
}

export async function getProductos(params?: { categoriaId?: string; disponible?: boolean; q?: string }): Promise<ProductosResult> {
  try {
    const searchParams = new URLSearchParams();
    if (params?.categoriaId) searchParams.set("categoriaId", params.categoriaId);
    if (params?.disponible !== undefined) searchParams.set("disponible", String(params.disponible));
    if (params?.q) searchParams.set("q", params.q);

    const response = await authenticatedFetch(`${API_URL}/api/v1/productos?${searchParams.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`La API respondió con estado ${response.status}`);
    }

    return await response.json();
  } catch {
    return { data: [], meta: { total: 0 } };
  }
}

export async function createProducto(data: CreateProductoInput): Promise<Producto> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/productos`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al crear producto");
  }

  return (await response.json()).data;
}

export async function updateProducto(id: string, data: UpdateProductoInput): Promise<Producto> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/productos/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al actualizar producto");
  }

  return (await response.json()).data;
}

export async function updateProductoDisponibilidad(id: string, disponible: boolean): Promise<Producto> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/productos/${id}/disponibilidad`, {
    method: "PATCH",
    body: JSON.stringify({ disponible }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al cambiar disponibilidad");
  }

  return (await response.json()).data;
}

export async function deleteProducto(id: string): Promise<void> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/productos/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al eliminar producto");
  }
}

// ============================================
// PEDIDOS
// ============================================

export interface PedidosResult {
  data: Pedido[];
  meta: { total: number };
}

export async function getPedidos(params?: { mesaId?: string; estado?: PedidoEstado; meseroId?: string; desde?: string; hasta?: string }): Promise<PedidosResult> {
  try {
    const searchParams = new URLSearchParams();
    if (params?.mesaId) searchParams.set("mesaId", params.mesaId);
    if (params?.estado) searchParams.set("estado", params.estado);
    if (params?.meseroId) searchParams.set("meseroId", params.meseroId);
    if (params?.desde) searchParams.set("desde", params.desde);
    if (params?.hasta) searchParams.set("hasta", params.hasta);

    const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos?${searchParams.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`La API respondió con estado ${response.status}`);
    }

    return await response.json();
  } catch {
    return { data: [], meta: { total: 0 } };
  }
}

export async function getPedido(id: string): Promise<Pedido> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/${id}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al obtener pedido");
  }

  return (await response.json()).data;
}

export async function createPedido(data: CreatePedidoInput): Promise<Pedido> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al crear pedido");
  }

  return (await response.json()).data;
}

export async function updatePedido(id: string, data: UpdatePedidoInput): Promise<Pedido> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al actualizar pedido");
  }

  return (await response.json()).data;
}

export async function createDetallePedido(pedidoId: string, data: CreateDetallePedidoInput): Promise<DetallePedido> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/${pedidoId}/detalles`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al agregar línea al pedido");
  }

  return (await response.json()).data;
}

export async function updateDetallePedido(pedidoId: string, detalleId: string, data: UpdateDetallePedidoInput): Promise<DetallePedido> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/${pedidoId}/detalles/${detalleId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al actualizar línea del pedido");
  }

  return (await response.json()).data;
}

export async function deleteDetallePedido(pedidoId: string, detalleId: string): Promise<void> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/${pedidoId}/detalles/${detalleId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al eliminar línea del pedido");
  }
}

export async function getPedidosCocina(): Promise<Pedido[]> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pedidos/cocina`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al obtener pedidos de cocina");
  }

  return (await response.json()).data;
}

// ============================================
// PAGOS Y FACTURACIÓN
// ============================================

export interface PagoAPI extends Pago {
  metodoLabel: string;
}

export interface FacturaAPI extends Factura {}

export interface CierreMesaAPI extends CierreMesa {}

export interface RegistrarPagoInput {
  pedidoId: string;
  metodo: MetodoPago;
  monto: number;
  propina?: number;
  referencia?: string | null;
  desglose?: Array<{ metodo: MetodoPago; monto: number }>;
}

export interface CrearFacturaInput {
  pedidoId: string;
  clienteNombre?: string | null;
  clienteRuc?: string | null;
}

export interface CerrarMesaInput {
  mesaId: string;
  metodo: MetodoPago;
  monto: number;
  propina?: number;
  referencia?: string | null;
  clienteNombre?: string | null;
  clienteRuc?: string | null;
  desglose?: Array<{ metodo: MetodoPago; monto: number }>;
}

// POST /api/v1/pagos - Registrar pago
export async function registrarPago(data: RegistrarPagoInput): Promise<PagoAPI> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pagos`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al registrar pago");
  }

  const body = (await response.json()) as { data: Pago };
  const pago = body.data;
  return {
    ...pago,
    metodoLabel: metodoPagoLabels[pago.metodo],
  };
}

// GET /api/v1/pagos/pedido/:pedidoId - Pagos de un pedido
export async function getPagosPedido(pedidoId: string): Promise<PagoAPI[]> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/pagos/pedido/${pedidoId}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al obtener pagos del pedido");
  }

  const body = (await response.json()) as { data: Pago[] };
  return body.data.map((p) => ({
    ...p,
    metodoLabel: metodoPagoLabels[p.metodo],
  }));
}

// POST /api/v1/facturas - Generar factura
export async function crearFactura(data: CrearFacturaInput): Promise<FacturaAPI> {
  const response = await authenticatedFetch(`${API_URL}/api/v1/facturas`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al generar factura");
  }

  const body = (await response.json()) as { data: Factura };
  return body.data;
}

// GET /api/v1/facturas/pedido/:pedidoId - Factura de un pedido
export async function getFacturaPedido(pedidoId: string): Promise<FacturaAPI | null> {
  try {
    const response = await authenticatedFetch(`${API_URL}/api/v1/facturas/pedido/${pedidoId}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      const error = await response.json();
      throw new Error(error.error?.message || "Error al obtener factura");
    }

    const body = (await response.json()) as { data: Factura };
    return body.data;
  } catch {
    return null;
  }
}

// POST /api/v1/mesas/:mesaId/cerrar - Cierre atómico de mesa
export async function cerrarMesa(data: CerrarMesaInput): Promise<CierreMesaAPI> {
  const { mesaId, ...resto } = data;
  const response = await authenticatedFetch(`${API_URL}/api/v1/mesas/${mesaId}/cerrar`, {
    method: "POST",
    body: JSON.stringify(resto),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Error al cerrar mesa");
  }

  const body = (await response.json()) as { data: CierreMesa };
  return body.data;
}

const metodoPagoLabels: Record<MetodoPago, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  mixto: "Mixto",
};
