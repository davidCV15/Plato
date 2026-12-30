import type { Mesa, Pago, Factura, MetodoPago, PedidoEstado, DetallePedidoEstado } from "@plato/shared";

/**
 * Datos de respaldo para poder ver el panel sin la API encendida.
 * Se eliminan cuando la web consuma únicamente datos persistidos.
 */
export const demoMesas: Mesa[] = [
  { id: "mesa-1", numero: 1, capacidad: 2, zona: "Salón", estado: "ocupada", mesero: "Laura" },
  { id: "mesa-2", numero: 2, capacidad: 4, zona: "Salón", estado: "libre", mesero: null },
  { id: "mesa-3", numero: 3, capacidad: 4, zona: "Salón", estado: "por_cobrar", mesero: "Andrés" },
  { id: "mesa-4", numero: 4, capacidad: 6, zona: "Terraza", estado: "reservada", mesero: null },
  { id: "mesa-5", numero: 5, capacidad: 2, zona: "Terraza", estado: "ocupada", mesero: "Laura" },
  { id: "mesa-6", numero: 6, capacidad: 8, zona: "Salón", estado: "libre", mesero: null },
  { id: "mesa-7", numero: 7, capacidad: 4, zona: "Barra", estado: "ocupada", mesero: "Camila" },
  { id: "mesa-8", numero: 8, capacidad: 2, zona: "Barra", estado: "libre", mesero: null },
  {
    id: "mesa-9",
    numero: 9,
    capacidad: 6,
    zona: "Terraza",
    estado: "por_cobrar",
    mesero: "Andrés",
  },
  {
    id: "mesa-10",
    numero: 10,
    capacidad: 4,
    zona: "Salón",
    estado: "fuera_de_servicio",
    mesero: null,
  },
];

export interface DemoPedido {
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
  detalles: Array<{
    id: string;
    productoId: string;
    producto: { nombre: string; precio: number } | null;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
    estado: DetallePedidoEstado;
    notas: string | null;
  }>;
}

export interface DemoPago extends Pago {
  metodoLabel: string;
}

export const demoPedidos: DemoPedido[] = [
  {
    id: "demo-pago-1",
    mesaId: "mesa-3",
    mesa: { id: "mesa-3", numero: 3, zona: "Salón" },
    meseroId: "user-1",
    mesero: { nombre: "Andrés" },
    estado: "entregado",
    total: 45.5,
    notas: null,
    abiertoEn: new Date(Date.now() - 7200000).toISOString(),
    cerradoEn: null,
    detalles: [
      { id: "d1", productoId: "p1", producto: { nombre: "Ceviche Mixto", precio: 12.5 }, cantidad: 2, precioUnitario: 12.5, subtotal: 25, estado: "entregado", notas: "Sin cebolla" },
      { id: "d2", productoId: "p2", producto: { nombre: "Cerveza", precio: 5.0 }, cantidad: 3, precioUnitario: 5.0, subtotal: 15, estado: "entregado", notas: null },
      { id: "d3", productoId: "p3", producto: { nombre: "Arroz con pollo", precio: 13.5 }, cantidad: 1, precioUnitario: 13.5, subtotal: 13.5, estado: "entregado", notas: null },
    ],
  },
  {
    id: "demo-pago-2",
    mesaId: "mesa-9",
    mesa: { id: "mesa-9", numero: 9, zona: "Terraza" },
    meseroId: "user-2",
    mesero: { nombre: "Andrés" },
    estado: "entregado",
    total: 78.0,
    notas: null,
    abiertoEn: new Date(Date.now() - 10800000).toISOString(),
    cerradoEn: null,
    detalles: [
      { id: "d4", productoId: "p4", producto: { nombre: "Seco de chivo", precio: 16.0 }, cantidad: 2, precioUnitario: 16.0, subtotal: 32, estado: "entregado", notas: null },
      { id: "d5", productoId: "p5", producto: { nombre: "Jugo natural", precio: 3.5 }, cantidad: 2, precioUnitario: 3.5, subtotal: 7, estado: "entregado", notas: null },
      { id: "d6", productoId: "p6", producto: { nombre: "Flan", precio: 4.0 }, cantidad: 2, precioUnitario: 4.0, subtotal: 8, estado: "entregado", notas: null },
    ],
  },
];

export const demoPagos: DemoPago[] = [
  {
    id: "pago-1",
    pedidoId: "demo-pago-1",
    metodo: "efectivo",
    monto: 45.5,
    propina: 5.0,
    referencia: null,
    cajeroId: "user-3",
    cajero: "Carmen",
    creadoEn: new Date(Date.now() - 3600000).toISOString(),
    metodoLabel: "Efectivo",
  },
];

export const demoFacturas: Factura[] = [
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
