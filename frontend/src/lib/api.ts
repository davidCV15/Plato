import type { Mesa } from "@plato/shared";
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
      // Next.js doesn't support signal in fetch options for server components
      // but we can use AbortController for client-side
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
