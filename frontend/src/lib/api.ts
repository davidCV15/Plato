import type { Mesa, CreateMesaInput, UpdateMesaInput, MesaEstado } from "@plato/shared";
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
