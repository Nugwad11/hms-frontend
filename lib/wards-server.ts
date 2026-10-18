import { serverApiFetch } from "./api-server";
import type { DetailedWard, WardDetails } from "./wards";

/** Server-side fetch for all detailed wards */
export async function getDetailedWards(): Promise<DetailedWard[]> {
  try {
    return await serverApiFetch<DetailedWard[]>("/wards?detailed=true");
  } catch {
    return [];
  }
}

/** Server-side fetch for single ward details with beds */
export async function getWardDetails(id: string): Promise<WardDetails | null> {
  try {
    return await serverApiFetch<WardDetails>(`/wards/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}
