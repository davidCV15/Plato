"use client";

import { useEffect, useState } from "react";
import { type Categoria, type Producto, type CreateCategoriaInput, type UpdateCategoriaInput, type CreateProductoInput, type UpdateProductoInput } from "@plato/shared";
import { CategoriaModal } from "@/components/categoria-modal";
import { ProductoModal } from "@/components/producto-modal";
import { StatCard } from "@/components/stat-card";
import { getCategorias, createCategoria, updateCategoria, deleteCategoria, getProductos, createProducto, updateProducto, updateProductoDisponibilidad, deleteProducto } from "@/lib/api";
import { useAuth, hasPermission } from "@/lib/auth";

const EditDeleteButtons = ({ canWrite, onEdit, onDelete, label }: { canWrite: boolean; onEdit: () => void; onDelete: () => void; label: string }) => {
  if (!canWrite) return null;
  return (
    <>
      <button onClick={onEdit} className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-600 transition" aria-label={`Editar ${label}`}>
        <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
      </button>
      <button onClick={onDelete} className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition" aria-label={`Eliminar ${label}`}>
        <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
      </button>
    </>
  );
};

const EditDeleteButtonsSmall = ({ canWrite, onEdit, onDelete, label }: { canWrite: boolean; onEdit: () => void; onDelete: () => void; label: string }) => {
  if (!canWrite) return null;
  return (
    <>
      <button onClick={onEdit} className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 transition" aria-label={`Editar ${label}`}>
        <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
      </button>
      <button onClick={onDelete} className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition" aria-label={`Eliminar ${label}`}>
        <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
      </button>
    </>
  );
};

const AvailabilityBadge = ({ activo, canWrite, onToggle, disabled }: { activo: boolean; canWrite: boolean; onToggle: () => void; disabled: boolean }) => (
  <button onClick={onToggle} className={`rounded-lg px-2 py-1 text-xs font-medium ${activo ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`} disabled={disabled || !canWrite}>
    {activo ? "Activa" : "Inactiva"}
  </button>
);

const AvailabilityBadgeSmall = ({ disponible, canWrite, onToggle }: { disponible: boolean; canWrite: boolean; onToggle: () => void }) => (
  <button onClick={onToggle} className={`rounded-lg px-1.5 py-1 text-[10px] font-medium ${disponible ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>
    {disponible ? "Disp." : "No disp."}
  </button>
);

export default function CatalogoPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<"categorias" | "productos">("categorias");

  const [isCategoriaModalOpen, setIsCategoriaModalOpen] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [isProductoModalOpen, setIsProductoModalOpen] = useState(false);
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null);

  const [filtroCategoria, setFiltroCategoria] = useState<string>("");
  const [filtroDisponible, setFiltroDisponible] = useState<string>("");
  const [filtroBusqueda, setFiltroBusqueda] = useState("");

  const canWrite = user ? hasPermission(user, "productos:write") : false;

  const loadCategorias = async () => {
    try {
      const result = await getCategorias();
      setCategorias(result.data);
    } catch (err) {
      setError("Error al cargar categorías");
    }
  };

  const loadProductos = async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getProductos({
        categoriaId: filtroCategoria || undefined,
        disponible: filtroDisponible === "" ? undefined : filtroDisponible === "true",
        q: filtroBusqueda || undefined,
      });
      setProductos(result.data);
    } catch (err) {
      setError("Error al cargar productos");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadCategorias(); }, []);
  useEffect(() => { loadProductos(); }, [filtroCategoria, filtroDisponible, filtroBusqueda]);

  const handleCategoriaSubmit = async (data: CreateCategoriaInput | UpdateCategoriaInput) => {
    setIsSubmitting(true); setError("");
    try {
      if (editingCategoria) { const updated = await updateCategoria(editingCategoria.id, data as UpdateCategoriaInput); setCategorias((prev) => prev.map((c) => (c.id === editingCategoria.id ? updated : c))); }
      else { const newCategoria = await createCategoria(data as CreateCategoriaInput); setCategorias((prev) => [...prev, newCategoria].sort((a, b) => a.orden - b.orden)); }
    } catch (err) { setError(err instanceof Error ? err.message : "Error al guardar categoría"); throw err; }
    finally { setIsSubmitting(false); }
  };

  const handleProductoSubmit = async (data: CreateProductoInput | UpdateProductoInput) => {
    setIsSubmitting(true); setError("");
    try {
      if (editingProducto) { const updated = await updateProducto(editingProducto.id, data as UpdateProductoInput); setProductos((prev) => prev.map((p) => (p.id === editingProducto.id ? updated : p))); }
      else { const newProducto = await createProducto(data as CreateProductoInput); setProductos((prev) => [...prev, newProducto]); }
    } catch (err) { setError(err instanceof Error ? err.message : "Error al guardar producto"); throw err; }
    finally { setIsSubmitting(false); }
  };

  const handleDeleteCategoria = async (categoria: Categoria) => {
    if (!confirm(`¿Eliminar categoría "${categoria.nombre}"? Esta acción no se puede deshacer.`)) return;
    setIsSubmitting(true); setError("");
    try { await deleteCategoria(categoria.id); setCategorias((prev) => prev.filter((c) => c.id !== categoria.id)); }
    catch (err) { setError(err instanceof Error ? err.message : "Error al eliminar categoría"); }
    finally { setIsSubmitting(false); }
  };

  const handleDeleteProducto = async (producto: Producto) => {
    if (!confirm(`¿Eliminar producto "${producto.nombre}"? Esta acción no se puede deshacer.`)) return;
    setIsSubmitting(true); setError("");
    try { await deleteProducto(producto.id); setProductos((prev) => prev.filter((p) => p.id !== producto.id)); }
    catch (err) { setError(err instanceof Error ? err.message : "Error al eliminar producto"); }
    finally { setIsSubmitting(false); }
  };

  const handleToggleDisponibilidad = async (item: Categoria | Producto) => {
    setIsSubmitting(true); setError("");
    try {
      if ("activo" in item) {
        // Es una Categoria - usar activo
        const updated = await updateCategoria(item.id, { activo: !item.activo } as UpdateCategoriaInput);
        setCategorias((prev) => prev.map((c) => (c.id === item.id ? updated : c)));
      } else {
        // Es un Producto - usar disponible
        const updated = await updateProductoDisponibilidad(item.id, !item.disponible);
        setProductos((prev) => prev.map((p) => (p.id === item.id ? updated : p)));
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Error al cambiar disponibilidad"); }
    finally { setIsSubmitting(false); }
  };

  const handleNewClick = () => {
    if (activeTab === "categorias") { setEditingCategoria(null); setIsCategoriaModalOpen(true); }
    else { setEditingProducto(null); setIsProductoModalOpen(true); }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-stone-50"><div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">Catálogo</h1><p className="mt-1 text-sm text-stone-500">Gestiona categorías y productos del menú</p></div>
        {canWrite && <button onClick={handleNewClick} disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50">{activeTab === "categorias" ? "Nueva Categoría" : "Nuevo Producto"}</button> }
      </div>

      <div className="flex border-b border-stone-200">
        <button onClick={() => setActiveTab("categorias")} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${activeTab === "categorias" ? "border-emerald-600 text-emerald-600" : "border-transparent text-stone-500 hover:text-stone-700"}`}>Categorías ({categorias.length})</button>
        <button onClick={() => setActiveTab("productos")} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${activeTab === "productos" ? "border-emerald-600 text-emerald-600" : "border-transparent text-stone-500 hover:text-stone-700"}`}>Productos ({productos.length})</button>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between"><span>{error}</span><button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">×</button></div>}

      {activeTab === "categorias" && (
        <section className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h2 className="text-sm font-semibold text-stone-900">Categorías</h2><p className="text-xs text-stone-500">{categorias.length} total · {categorias.filter((c) => c.activo).length} activas</p></div></div>

          {isLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => (<div key={i} className="animate-pulse rounded-xl border border-stone-200 bg-white p-4 space-y-2"><div className="h-5 w-1/3 bg-stone-200 rounded" /><div className="h-4 w-1/2 bg-stone-200 rounded" /></div>))}</div>
          ) : (
            <div className="space-y-3">
              {categorias.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-stone-500">
                  <svg className="size-12 text-stone-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
                  <p className="text-sm">No hay categorías registradas</p>
                  {canWrite && <button onClick={() => { setEditingCategoria(null); setIsCategoriaModalOpen(true); }} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">Crear primera categoría</button>}
                </div>
              ) : (
                <div className="space-y-3">
                  {categorias.map((categoria) => (
                    <div key={categoria.id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4 transition hover:bg-stone-50">
                      <div className="flex items-center gap-3">
                        <span className={`size-10 rounded-xl flex items-center justify-center ${categoria.activo ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>{categoria.orden}</span>
                        <div><p className="font-medium text-stone-900">{categoria.nombre}</p><p className="text-xs text-stone-500">{categoria.descripcion || "Sin descripción"} · Orden: {categoria.orden} · {categoria.activo ? "Activa" : "Inactiva"}</p></div>
                      </div>
                      <div className="flex items-center gap-2">
                        <EditDeleteButtons canWrite={canWrite} onEdit={() => { setEditingCategoria(categoria); setIsCategoriaModalOpen(true); }} onDelete={() => handleDeleteCategoria(categoria)} label={categoria.nombre} />
                        <AvailabilityBadge activo={categoria.activo} canWrite={canWrite} onToggle={() => handleToggleDisponibilidad({ ...categoria, disponible: !categoria.activo } as any)} disabled={!canWrite} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === "productos" && (
        <section className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
          <div className="flex flex-wrap gap-3 mb-4">
            <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"><option value="">Todas las categorías</option>{categorias.filter((c) => c.activo).map((cat) => <option key={cat.id} value={cat.id}>{cat.nombre}</option>)}</select>
            <select value={filtroDisponible} onChange={(e) => setFiltroDisponible(e.target.value)} className="rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"><option value="">Todas</option><option value="true">Disponibles</option><option value="false">No disponibles</option></select>
            <div className="flex-1 min-w-[200px]"><input type="text" value={filtroBusqueda} onChange={(e) => setFiltroBusqueda(e.target.value)} placeholder="Buscar por nombre..." className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" /></div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => (<div key={i} className="animate-pulse rounded-xl border border-stone-200 bg-white p-4 space-y-2"><div className="h-32 w-full bg-stone-200 rounded" /><div className="h-5 w-1/3 bg-stone-200 rounded" /><div className="h-4 w-1/2 bg-stone-200 rounded" /><div className="h-5 w-1/4 bg-stone-200 rounded" /></div>))}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {productos.length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center py-12 text-stone-500"><svg className="size-12 text-stone-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg><p className="text-sm">No hay productos registrados</p>{canWrite && <button onClick={() => { setEditingProducto(null); setIsProductoModalOpen(true); }} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700">Crear primer producto</button>}</div>
              ) : (
                <div>
                  {productos.map((producto) => (
                    <div key={producto.id} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                      <div className="aspect-square rounded-lg bg-stone-100 mb-3 flex items-center justify-center">
                        {producto.imagenUrl ? <img src={producto.imagenUrl} alt={producto.nombre} className="w-full h-full object-cover rounded-lg" /> : (<svg className="size-12 text-stone-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>)}
                      </div>
                      <h3 className="font-medium text-stone-900 truncate">{producto.nombre}</h3>
                      <p className="text-xs text-stone-500 truncate mt-1">{producto.descripcion || "Sin descripción"}</p>
                      <div className="flex items-center justify-between mt-2"><span className="text-lg font-semibold text-emerald-700">${Number(producto.precio).toFixed(2)}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${producto.disponible ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>{producto.disponible ? "Disponible" : "No disponible"}</span></div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-stone-500">{producto.categoria?.nombre || "Sin categoría"}</span>
                        <div className="flex items-center gap-1">
                          <EditDeleteButtonsSmall canWrite={canWrite} onEdit={() => { setEditingProducto(producto); setIsProductoModalOpen(true); }} onDelete={() => handleDeleteProducto(producto)} label={producto.nombre} />
                          <AvailabilityBadgeSmall disponible={producto.disponible} canWrite={canWrite} onToggle={() => handleToggleDisponibilidad(producto)} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <CategoriaModal isOpen={isCategoriaModalOpen} onClose={() => { setIsCategoriaModalOpen(false); setEditingCategoria(null); }} onSubmit={handleCategoriaSubmit} editingCategoria={editingCategoria} isLoading={isSubmitting} />
      <ProductoModal isOpen={isProductoModalOpen} onClose={() => { setIsProductoModalOpen(false); setEditingProducto(null); }} onSubmit={handleProductoSubmit} editingProducto={editingProducto} categorias={categorias.filter((c) => c.activo)} isLoading={isSubmitting} />
    </div>
  );
}