import { serverApiFetch } from "./api-server";
import type { Admission, Bed, VitalReading, Ward } from "./types";

export function getWards(): Promise<Ward[]> {
  return serverApiFetch<Ward[]>("/wards");
}

export function getBeds(): Promise<Bed[]> {
  return serverApiFetch<Bed[]>("/beds");
}

export function getAdmissions(): Promise<Admission[]> {
  return serverApiFetch<Admission[]>("/admissions");
}

export function getVitalReadings(): Promise<VitalReading[]> {
  return serverApiFetch<VitalReading[]>("/vital-readings");
}
