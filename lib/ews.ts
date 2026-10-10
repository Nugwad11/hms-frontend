import type { VitalReading } from "./types";

/**
 * Early Warning Score.
 *
 * Inpatient Care (p5): "A guide used by medical services to quickly determine the
 * degree of illness of a patient. It is based on the vital signs (respiratory
 * rate, oxygen saturation, temperature, blood pressure, pulse/heart rate,
 * AVPU response)."
 *
 * Implemented as the RCP National Early Warning Score (NEWS), the standard
 * aggregate score behind the aggregate parameters listed above.
 */

export interface EwsBand {
  score: number;
  /** 0 = low, 1 = medium, 2 = high, 3 = clinical emergency */
  level: 0 | 1 | 2 | 3;
  label: string;
}

const scoreRespiratoryRate = (rr: number) =>
  rr <= 8 ? 3 : rr <= 11 ? 1 : rr <= 20 ? 0 : rr <= 24 ? 2 : 3;

const scoreOxygenSaturation = (spo2: number) =>
  spo2 <= 91 ? 3 : spo2 <= 93 ? 2 : spo2 <= 95 ? 1 : 0;

const scoreSystolic = (sys: number) =>
  sys <= 90 ? 3 : sys <= 100 ? 2 : sys <= 110 ? 1 : sys <= 219 ? 0 : 3;

const scorePulse = (pulse: number) =>
  pulse <= 40 ? 3 : pulse <= 50 ? 1 : pulse <= 90 ? 0 : pulse <= 110 ? 1 : pulse <= 130 ? 2 : 3;

const scoreTemperature = (t: number) =>
  t <= 35 ? 3 : t <= 36 ? 1 : t <= 38 ? 0 : t <= 39 ? 1 : 2;

/** AVPU: Alert scores 0, Voice / Pain / Unresponsive score 3. */
const scoreAvpu = (avpu: VitalReading["avpu"]) => (avpu === "A" ? 0 : 3);

export function calculateEws(reading: VitalReading): number {
  return (
    scoreRespiratoryRate(reading.respiratoryRate) +
    scoreOxygenSaturation(reading.oxygenSaturation) +
    scoreSystolic(reading.systolic) +
    scorePulse(reading.pulse) +
    scoreTemperature(reading.temperature) +
    scoreAvpu(reading.avpu)
  );
}

export function ewsBand(score: number): EwsBand {
  if (score >= 7) {
    return { score, level: 3, label: "Clinical emergency" };
  }
  if (score >= 5) return { score, level: 2, label: "High risk" };
  if (score >= 1) return { score, level: 1, label: "Medium risk" };
  return { score, level: 0, label: "Low risk" };
}

export function ewsFrom(reading: VitalReading): EwsBand {
  return ewsBand(calculateEws(reading));
}