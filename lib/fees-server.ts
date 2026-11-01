import { serverApiFetch } from "./api-server";
import type { FeeItemWire } from "./dashboard-data";
import type { FeeAssignmentsWire } from "./fees";

export interface ListFeesServerQuery {
  category?: string;
  active?: boolean;
  search?: string;
}

/** Server-side fetch for all fee catalogue items. */
export async function getFeeItems(
  query?: ListFeesServerQuery,
): Promise<FeeItemWire[]> {
  const params = new URLSearchParams();
  if (query?.category) params.set("category", query.category);
  if (query?.active !== undefined) params.set("active", String(query.active));
  if (query?.search) params.set("search", query.search);

  const qs = params.toString() ? `?${params.toString()}` : "";
  try {
    return await serverApiFetch<FeeItemWire[]>(`/fees${qs}`);
  } catch (error) {
    console.error("Failed to load fee items:", error);
    return [];
  }
}

/** Server-side fetch for facility core fee assignments. */
export async function getFeeAssignments(): Promise<FeeAssignmentsWire> {
  try {
    return await serverApiFetch<FeeAssignmentsWire>("/fees/assignments");
  } catch (error) {
    console.error("Failed to load fee assignments:", error);
    return {
      assignments: {
        registrationFee: null,
        consultationGopdFee: null,
        consultationSpecialistFee: null,
        emergencyTriageFee: null,
        inpatientAdmissionFee: null,
        dailyBedChargeFee: null,
        cardRenewalFee: null,
      },
      resolvedFees: {
        registrationFee: null,
        consultationGopdFee: null,
        consultationSpecialistFee: null,
        emergencyTriageFee: null,
        inpatientAdmissionFee: null,
        dailyBedChargeFee: null,
        cardRenewalFee: null,
      },
    };
  }
}
