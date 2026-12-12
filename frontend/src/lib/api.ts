import type { Mesa } from "@plato/shared";
import { demoMesas } from "./demo-data";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

export type MesasSource = "api" | "demo";

export interface MesasResult {
  mesas: Mesa[];
  source: MesasSource;
}

export async function getMesas(): Promise<MesasResult> {
  try {
    const response = await fetch(`${API_URL}/api/v1/mesas`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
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
