import { NextRequest } from "next/server";
import { ApiError } from "@/lib/api-problem";
import {
  getPatient,
  getPatientEncounters,
  getPatientPrescriptions,
  getPatientVitals,
} from "@/lib/patients";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ emrId: string }> },
) {
  const { emrId } = await context.params;
  const decoded = decodeURIComponent(emrId);

  if (!decoded) {
    return Response.json({ error: "Patient EMR ID is required" }, { status: 400 });
  }

  try {
    const [patient, vitalsList, encounters, prescriptions] = await Promise.all([
      getPatient(decoded),
      getPatientVitals(decoded),
      getPatientEncounters(decoded),
      getPatientPrescriptions(decoded),
    ]);

    if (!patient) {
      return Response.json({ error: "Patient not found" }, { status: 404 });
    }

    const latestVitals = vitalsList.length > 0 ? vitalsList[0] : null;

    // Latest encounter diagnosis if available
    let latestDiagnosis = "";
    if (encounters.length > 0) {
      const recentEnc = encounters.find((e) => e.primaryDiagnosis) || encounters[0];
      if (recentEnc?.primaryDiagnosis) {
        latestDiagnosis = recentEnc.primaryDiagnosis;
      }
    }

    // Active prescriptions summary (lines from non-cancelled/non-completed orders)
    const activePrescriptions = prescriptions
      .filter((p) => p.state !== "Cancelled" && p.state !== "Completed")
      .flatMap((p) =>
        p.lines.map((l) => `${l.brand || l.generic} ${l.strength || ""} - ${l.frequency || ""}`.trim()),
      )
      .join(", ");

    return Response.json({
      patient: {
        emrId: patient.emrId,
        firstName: patient.firstName,
        lastName: patient.lastName,
        dateOfBirth: patient.dateOfBirth,
        sex: patient.sex,
        phone: patient.phone,
        bloodGroup: patient.bloodGroup,
        billingProfile: patient.billingProfile,
      },
      latestVitals: latestVitals
        ? {
            bloodPressure:
              latestVitals.systolic && latestVitals.diastolic
                ? `${latestVitals.systolic}/${latestVitals.diastolic}`
                : null,
            pulse: latestVitals.pulse,
            temperature: latestVitals.temperature,
            respiratoryRate: latestVitals.respiratoryRate,
            spo2: latestVitals.oxygenSaturation,
            recordedAt: latestVitals.recordedAt,
          }
        : null,
      latestDiagnosis,
      activePrescriptions,
    });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to load clinical data" },
      { status },
    );
  }
}
