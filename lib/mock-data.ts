import type {
  Admission,
  Allergen,
  AntenatalEnrollment,
  Appointment,
  Bed,
  BedOccupancy,
  BedStatus,
  Claim,
  Clinic,
  ClinicalTask,
  ConsumableRequest,
  DashboardSummary,
  DischargeType,
  Encounter,
  FluidEntry,
  ImagingRequest,
  LabRequest,
  LabResult,
  MarEntry,
  MedicalHistoryEntry,
  MedicalReport,
  Patient,
  PatientDocument,
  PhysiotherapySession,
  Prescription,
  ProcedureRequest,
  Referral,
  ReferralCompany,
  Resource,
  SpecialEvent,
  UnbilledTab,
  VitalReading,
  Ward,
} from "./types";

/**
 * Placeholder dataset for design review.
 *
 * Field names, status vocabularies and ID formats follow the HeliumPlus module
 * manuals in /docs (e.g. Procedure ID RQ16/06/0005, Imaging request
 * SC16/05/04/0003, Physiotherapy Reg ID PT/16/05/0001, EMR IDs of the form
 * EMR/16/05/0001).
 *
 * Swap this module for API calls — nothing in the UI imports these arrays
 * directly, only the named exports below.
 */

export const TODAY = "2016-05-04";
export const NOW = `${TODAY}T09:42:00`;

const t = (time: string) => `${TODAY}T${time}:00`;

function daysFromToday(days: number, time = "09:00"): string {
  const base = new Date(`${TODAY}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return `${base.toISOString().slice(0, 10)}T${time}:00Z`;
}

/* ------------------------------------------------------------------ patients */

const mkAllergens = (
  entries: Array<[string, string, Allergen["category"], Allergen["severity"], string]>,
): Allergen[] =>
  entries.map(([allergen, reaction, category, severity, recordedAt], i) => ({
    id: `ALG-${i + 1}`,
    allergen,
    reaction,
    category,
    severity,
    recordedAt,
  }));

export const patients: Patient[] = [
  {
    emrId: "EMR/16/05/0001",
    firstName: "Amara",
    lastName: "Okonkwo",
    dateOfBirth: "1984-03-12",
    sex: "Female",
    phone: "+234 803 441 2287",
    email: "amara.okonkwo@email.com",
    bloodGroup: "O+",
    billingProfile: "Insurance",
    insurer: "Zenith Health Assurance",
    policyNumber: "ZH/4471/88210",
    outstandingBalance: 148250,
    creditLimit: 0,
    registeredAt: "2015-11-02T10:14:00Z",
    lastVisit: daysFromToday(-2, "11:20"),
    allergens: mkAllergens(
      [
        ["Penicillin", "Urticaria", "Drug", "Severe", "2016-01-18T09:30:00Z"],
        ["Pollen", "Rhinitis", "Environmental", "Mild", "2015-12-04T14:05:00Z"],
      ],
    ),
  },
  {
    emrId: "EMR/16/05/0002",
    firstName: "Tunde",
    lastName: "Bakare",
    dateOfBirth: "1971-11-30",
    sex: "Male",
    phone: "+234 802 908 1145",
    email: "tunde.bakare@email.com",
    bloodGroup: "A+",
    billingProfile: "Private",
    outstandingBalance: 42500,
    creditLimit: 200000,
    registeredAt: "2016-02-19T08:55:00Z",
    lastVisit: daysFromToday(-11, "15:40"),
    allergens: mkAllergens([["Ibuprofen", "Gastric irritation", "Drug", "Moderate", "2016-03-22T11:10:00Z"]]),
  },
  {
    emrId: "EMR/16/05/0003",
    firstName: "Ngozi",
    lastName: "Eze",
    dateOfBirth: "1996-07-08",
    sex: "Female",
    phone: "+234 906 227 3318",
    email: "ngozi.eze@email.com",
    bloodGroup: "B+",
    billingProfile: "Insurance",
    insurer: "Zenith Health Assurance",
    policyNumber: "ZH/5120/10933",
    outstandingBalance: 0,
    creditLimit: 0,
    registeredAt: "2016-04-28T12:02:00Z",
    lastVisit: daysFromToday(-1, "08:30"),
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0004",
    firstName: "Emeka",
    lastName: "Nwachukwu",
    dateOfBirth: "1958-01-24",
    sex: "Male",
    phone: "+234 809 663 7702",
    email: "emeka.nw@email.com",
    bloodGroup: "O-",
    billingProfile: "Private",
    outstandingBalance: 312400,
    creditLimit: 500000,
    registeredAt: "2014-09-30T16:20:00Z",
    lastVisit: daysFromToday(-1, "19:05"),
    allergens: mkAllergens([
      ["Sulfa drugs", "Stevens-Johnson syndrome", "Drug", "Severe", "2015-06-11T09:00:00Z"],
      ["Shellfish", "Anaphylaxis", "Food", "Severe", "2015-06-11T09:05:00Z"],
    ]),
  },
  {
    emrId: "EMR/16/05/0005",
    firstName: "Fatima",
    lastName: "Abubakar",
    dateOfBirth: "1991-09-15",
    sex: "Female",
    phone: "+234 815 330 9921",
    email: "fatima.a@email.com",
    bloodGroup: "AB+",
    billingProfile: "Insurance",
    insurer: "Crown Mutual Health",
    policyNumber: "CM/7712/00418",
    outstandingBalance: 27300,
    creditLimit: 100000,
    registeredAt: "2016-03-15T10:44:00Z",
    lastVisit: daysFromToday(-3, "13:15"),
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0006",
    firstName: "Chidi",
    lastName: "Obi",
    dateOfBirth: "1988-05-02",
    sex: "Male",
    phone: "+234 813 774 2209",
    email: "chidi.obi@email.com",
    bloodGroup: "A-",
    billingProfile: "Private",
    outstandingBalance: 0,
    creditLimit: 0,
    registeredAt: "2016-05-01T09:15:00Z",
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0007",
    firstName: "Blessing",
    lastName: "Etim",
    dateOfBirth: "1999-12-19",
    sex: "Female",
    phone: "+234 802 118 4470",
    email: "blessing.e@email.com",
    bloodGroup: "O+",
    billingProfile: "Insurance",
    insurer: "Zenith Health Assurance",
    policyNumber: "ZH/6631/20914",
    outstandingBalance: 96500,
    creditLimit: 0,
    registeredAt: "2016-04-02T11:38:00Z",
    lastVisit: daysFromToday(-5, "10:00"),
    allergens: mkAllergens([["Latex", "Contact dermatitis", "Other", "Mild", "2016-04-20T08:00:00Z"]]),
  },
  {
    emrId: "EMR/16/05/0008",
    firstName: "Ibrahim",
    lastName: "Musa",
    dateOfBirth: "1979-06-27",
    sex: "Male",
    phone: "+234 806 991 3345",
    email: "ibrahim.musa@email.com",
    bloodGroup: "B-",
    billingProfile: "Private",
    outstandingBalance: 58400,
    creditLimit: 0,
    registeredAt: "2015-07-14T14:22:00Z",
    lastVisit: daysFromToday(-8, "16:50"),
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0009",
    firstName: "Adaeze",
    lastName: "Nwankwo",
    dateOfBirth: "1994-02-11",
    sex: "Female",
    phone: "+234 807 442 6613",
    email: "adaeze.n@email.com",
    bloodGroup: "O+",
    billingProfile: "Insurance",
    insurer: "Crown Mutual Health",
    policyNumber: "CM/2208/77190",
    outstandingBalance: 0,
    creditLimit: 250000,
    registeredAt: "2016-01-08T13:00:00Z",
    lastVisit: daysFromToday(-2, "09:15"),
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0010",
    firstName: "Yusuf",
    lastName: "Bello",
    dateOfBirth: "1965-10-04",
    sex: "Male",
    phone: "+234 809 220 7781",
    email: "yusuf.bello@email.com",
    bloodGroup: "A+",
    billingProfile: "Private",
    outstandingBalance: 741900,
    creditLimit: 0,
    registeredAt: "2013-04-21T08:30:00Z",
    lastVisit: daysFromToday(-1, "07:50"),
    allergens: mkAllergens([["Chloramphenicol", "Aplastic anaemia", "Drug", "Severe", "2014-08-02T10:00:00Z"]]),
  },
  {
    emrId: "EMR/16/05/0011",
    firstName: "Non-registered",
    lastName: "Walk-in",
    dateOfBirth: "1993-08-16",
    sex: "Male",
    phone: "+234 811 553 0092",
    email: "",
    bloodGroup: "Unknown",
    billingProfile: "Private",
    outstandingBalance: 0,
    creditLimit: 0,
    registeredAt: daysFromToday(0, "08:50"),
    allergens: [],
  },
  {
    emrId: "EMR/16/05/0012",
    firstName: "Halima",
    lastName: "Sani",
    dateOfBirth: "1986-03-03",
    sex: "Female",
    phone: "+234 803 887 1200",
    email: "halima.sani@email.com",
    bloodGroup: "B+",
    billingProfile: "Insurance",
    insurer: "Zenith Health Assurance",
    policyNumber: "ZH/9081/33772",
    outstandingBalance: 41200,
    creditLimit: 0,
    registeredAt: "2016-02-02T15:12:00Z",
    lastVisit: daysFromToday(-4, "12:00"),
    allergens: [],
  },
];

export function getPatient(emrId: string): Patient | undefined {
  return patients.find((p) => p.emrId === emrId);
}

/* ------------------------------------------------- per-patient record views */

export const encountersFor = (emrId: string) =>
  encounters.filter((e) => e.patientEmrId === emrId).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));

export const appointmentsFor = (emrId: string) =>
  appointments
    .filter((a) => a.patientEmrId === emrId)
    .sort((a, b) => b.start.localeCompare(a.start));

export const labsFor = (emrId: string) =>
  labRequests.filter((l) => l.patientEmrId === emrId).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

export const imagingFor = (emrId: string) =>
  imagingRequests
    .filter((i) => i.patientEmrId === emrId)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

export const prescriptionsFor = (emrId: string) =>
  prescriptions
    .filter((p) => p.patientEmrId === emrId)
    .sort((a, b) => b.writtenAt.localeCompare(a.writtenAt));

export const proceduresFor = (emrId: string) =>
  procedures
    .filter((p) => p.patientEmrId === emrId)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

export const tasksFor = (emrId: string) => clinicalTasks.filter((c) => c.patientEmrId === emrId);

export const marFor = (emrId: string) =>
  [...(marEntries[emrId] ?? [])].sort((a, b) => a.dueAt.localeCompare(b.dueAt));

export const fluidsFor = (emrId: string) => fluidEntries[emrId] ?? [];

export const vitalsFor = (emrId: string) =>
  [...(vitalReadings[emrId] ?? [])].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

export const historyFor = (emrId: string) =>
  medicalHistory
    .filter((entry) => entry.patientEmrId === emrId)
    .sort((a, b) => b.since.localeCompare(a.since));

export const documentsFor = (emrId: string) =>
  patientDocuments
    .filter((d) => d.patientEmrId === emrId)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

export const claimsFor = (emrId: string) => claims.filter((c) => c.patientEmrId === emrId);

export const unbilledFor = (emrId: string) => unbilledLines.filter((l) => l.patientEmrId === emrId);

export const admissionsFor = (emrId: string) => admissions.filter((a) => a.patientEmrId === emrId);

export const physioFor = (emrId: string) => physiotherapySessions.filter((p) => p.patientEmrId === emrId);

export const antenatalFor = (emrId: string) =>
  antenatalEnrollments.find((a) => a.patientEmrId === emrId);

export const bedFor = (emrId: string) => allBeds().find((b) => b.patientEmrId === emrId);

export const consumablesFor = (emrId: string) =>
  consumableRequests.filter((c) => c.patientEmrId === emrId);

export function patientName(emrId: string): string {
  const p = getPatient(emrId);
  return p ? `${p.firstName} ${p.lastName}` : emrId;
}

/* ------------------------------------------------------------- appointments */

export const clinics: Clinic[] = [
  {
    name: "General Outpatient",
    departments: ["GOPD", "Paediatrics", "Internal Medicine", "Family Medicine"],
  },
  {
    name: "Specialist Clinic",
    departments: ["Cardiology", "Obstetrics & Gynaecology", "Orthopaedics", "Dermatology"],
  },
  {
    name: "Antenatal Clinic",
    departments: ["Antenatal Booking", "Antenatal Follow-up"],
  },
  { name: "Physiotherapy", departments: ["Musculoskeletal", "Neurological"] },
];

/** Appointment clinic — filter by state: confirmed, unconfirmed, missed */
export const appointments: Appointment[] = [
  {
    id: "APT/16/05/0101",
    patientEmrId: "EMR/16/05/0001",
    patientName: "Amara Okonkwo",
    clinic: "General Outpatient",
    department: "GOPD",
    clinician: "Dr. A. Okonkwo",
    room: "Consulting room 3",
    type: "Follow up visit",
    state: "Confirmed",
    start: t("08:00"),
    durationMinutes: 20,
    walkIn: false,
    checkedIn: true,
  },
  {
    id: "APT/16/05/0102",
    patientEmrId: "EMR/16/05/0003",
    patientName: "Ngozi Eze",
    clinic: "Specialist Clinic",
    department: "Obstetrics & Gynaecology",
    clinician: "Dr. F. Lawal",
    room: "Consulting room 7",
    type: "Regular visit",
    state: "Confirmed",
    start: t("08:30"),
    durationMinutes: 30,
    walkIn: false,
    referredBy: "Dr. B. Adeyemi",
    referralCompany: "Lakeside Medical Centre",
    checkedIn: true,
  },
  {
    id: "APT/16/05/0103",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    clinic: "Specialist Clinic",
    department: "Cardiology",
    clinician: "Dr. S. Danladi",
    room: "Consulting room 1",
    type: "Follow up visit",
    state: "Confirmed",
    start: t("09:00"),
    durationMinutes: 30,
    walkIn: false,
    checkedIn: false,
  },
  {
    id: "APT/16/05/0104",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    clinic: "General Outpatient",
    department: "Internal Medicine",
    clinician: "Dr. A. Okonkwo",
    room: "Consulting room 4",
    type: "Investigation review",
    state: "Confirmed",
    start: t("09:30"),
    durationMinutes: 20,
    walkIn: false,
    checkedIn: true,
  },
  {
    id: "APT/16/05/0105",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    clinic: "Specialist Clinic",
    department: "Dermatology",
    clinician: "Dr. N. Udo",
    room: "Consulting room 9",
    type: "Regular visit",
    state: "Unconfirmed",
    start: t("10:00"),
    durationMinutes: 20,
    walkIn: false,
    checkedIn: false,
  },
  {
    id: "APT/16/05/0106",
    patientEmrId: "EMR/16/05/0011",
    patientName: "Non-registered Walk-in",
    clinic: "General Outpatient",
    department: "GOPD",
    clinician: "Dr. A. Okonkwo",
    type: "Regular visit",
    state: "Confirmed",
    start: t("10:20"),
    durationMinutes: 20,
    walkIn: true,
    checkedIn: false,
  },
  {
    id: "APT/16/05/0107",
    patientEmrId: "EMR/16/05/0005",
    patientName: "Fatima Abubakar",
    clinic: "Antenatal Clinic",
    department: "Antenatal Follow-up",
    clinician: "Dr. F. Lawal",
    room: "Antenatal room 2",
    type: "Follow up visit",
    state: "Confirmed",
    start: t("11:00"),
    durationMinutes: 30,
    walkIn: false,
    checkedIn: true,
  },
  {
    id: "APT/16/05/0108",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    clinic: "Antenatal Clinic",
    department: "Antenatal Booking",
    clinician: "Dr. F. Lawal",
    room: "Antenatal room 1",
    type: "Regular visit",
    state: "Confirmed",
    start: t("11:30"),
    durationMinutes: 45,
    walkIn: false,
    referredBy: "Self",
    checkedIn: false,
  },
  {
    id: "APT/16/05/0109",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    clinic: "Physiotherapy",
    department: "Musculoskeletal",
    clinician: "Mr. T. Balogun",
    type: "Regular visit",
    state: "Confirmed",
    start: t("13:00"),
    durationMinutes: 45,
    walkIn: false,
    checkedIn: false,
  },
  {
    id: "APT/16/05/0110",
    patientEmrId: "EMR/16/05/0012",
    patientName: "Halima Sani",
    clinic: "General Outpatient",
    department: "Paediatrics",
    clinician: "Dr. N. Udo",
    room: "Consulting room 6",
    type: "Regular visit",
    state: "Missed",
    start: daysFromToday(-1, "09:00"),
    durationMinutes: 20,
    walkIn: false,
    referredBy: "Dr. A. Okonkwo",
    checkedIn: false,
  },
  {
    id: "APT/16/05/0111",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    clinic: "Specialist Clinic",
    department: "Orthopaedics",
    clinician: "Dr. S. Danladi",
    room: "Consulting room 2",
    type: "Follow up visit",
    state: "Missed",
    start: daysFromToday(-3, "10:30"),
    durationMinutes: 30,
    walkIn: false,
    checkedIn: false,
  },
  {
    id: "APT/16/05/0112",
    patientEmrId: "EMR/16/05/0008",
    patientName: "Ibrahim Musa",
    clinic: "General Outpatient",
    department: "Family Medicine",
    clinician: "Dr. A. Okonkwo",
    type: "Investigation review",
    state: "Missed",
    start: daysFromToday(-7, "14:00"),
    durationMinutes: 20,
    walkIn: false,
    checkedIn: false,
  },
];

/** Loss follow-ups — missed appointments with contact details (Appointment Scheduling, p6) */
export const lossFollowUps = appointments.filter((a) => a.state === "Missed");

/** Resources calendar — locations and devices (Appointment Scheduling, p6) */
export const resources: Resource[] = [
  { id: "RES-01", name: "Operating Theatre 1", kind: "Location", bookedToday: 4 },
  { id: "RES-02", name: "Operating Theatre 2", kind: "Location", bookedToday: 2 },
  { id: "RES-03", name: "Dressing Room A", kind: "Location", bookedToday: 6 },
  { id: "RES-04", name: "MRI Machine", kind: "Device", bookedToday: 3 },
  { id: "RES-05", name: "CT Scanner", kind: "Device", bookedToday: 5 },
  { id: "RES-06", name: "Ultrasound Machine", kind: "Device", bookedToday: 7 },
  { id: "RES-07", name: "Endoscopy Suite", kind: "Location", bookedToday: 1 },
  { id: "RES-08", name: "ECG Machine", kind: "Device", bookedToday: 8 },
];

/* --------------------------------------------------------------- encounters */

export const encounters: Encounter[] = [
  {
    id: "ENC/16/05/0041",
    patientEmrId: "EMR/16/05/0001",
    patientName: "Amara Okonkwo",
    clinic: "General Outpatient",
    clinician: "Dr. A. Okonkwo",
    type: "Follow up visit",
    state: "Checked in",
    scheduledAt: t("08:00"),
    currentStep: 7,
    signedOff: false,
  },
  {
    id: "ENC/16/05/0042",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    clinic: "Specialist Clinic",
    clinician: "Dr. S. Danladi",
    type: "Follow up visit",
    state: "Checked in",
    scheduledAt: t("09:00"),
    currentStep: 3,
    signedOff: false,
  },
  {
    id: "ENC/16/05/0043",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    clinic: "General Outpatient",
    clinician: "Dr. A. Okonkwo",
    type: "Investigation review",
    state: "In progress",
    scheduledAt: t("09:30"),
    startedAt: t("09:34"),
    currentStep: 9,
    signedOff: false,
    primaryDiagnosis: "Type 2 diabetes mellitus",
  },
  {
    id: "ENC/16/05/0044",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    clinic: "Physiotherapy",
    clinician: "Mr. T. Balogun",
    type: "Regular visit",
    state: "Scheduled",
    scheduledAt: t("13:00"),
    signedOff: false,
  },
  {
    id: "ENC/16/05/0045",
    patientEmrId: "EMR/16/05/0005",
    patientName: "Fatima Abubakar",
    clinic: "Antenatal Clinic",
    clinician: "Dr. F. Lawal",
    type: "Follow up visit",
    state: "Checked in",
    scheduledAt: t("11:00"),
    currentStep: 1,
    signedOff: false,
  },
  {
    id: "ENC/16/05/0046",
    patientEmrId: "EMR/16/05/0012",
    patientName: "Halima Sani",
    clinic: "General Outpatient",
    clinician: "Dr. N. Udo",
    type: "Regular visit",
    state: "Cancelled",
    scheduledAt: daysFromToday(-1, "09:00"),
    signedOff: false,
  },
  {
    id: "ENC/16/05/0038",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    clinic: "Antenatal Clinic",
    clinician: "Dr. F. Lawal",
    type: "Regular visit",
    state: "Completed",
    scheduledAt: daysFromToday(-2, "11:30"),
    startedAt: daysFromToday(-2, "11:38"),
    concludedAt: daysFromToday(-2, "12:15"),
    signedOff: true,
    primaryDiagnosis: "Pregnancy, second trimester",
  },
  {
    id: "ENC/16/05/0039",
    patientEmrId: "EMR/16/05/0003",
    patientName: "Ngozi Eze",
    clinic: "Specialist Clinic",
    clinician: "Dr. F. Lawal",
    type: "Regular visit",
    state: "Completed",
    scheduledAt: daysFromToday(-1, "08:30"),
    startedAt: daysFromToday(-1, "08:36"),
    concludedAt: daysFromToday(-1, "09:10"),
    signedOff: true,
    primaryDiagnosis: "Iron deficiency anaemia",
    referredTo: "To Another Facility",
    referredSpecialisation: "Haematology",
  },
];

/* --------------------------------------------------------- inpatient / beds */

const bed = (
  id: string,
  ward: string,
  label: string,
  status: BedStatus,
  extra: Partial<Bed> = {},
): Bed => ({ id, ward, label, status, ...extra });

export const wards: Ward[] = [
  {
    name: "Male Medical Ward",
    beds: [
      bed("MW-01", "Male Medical Ward", "MW-01", "Occupied", {
        patientEmrId: "EMR/16/05/0004",
        admittedAt: daysFromToday(-6, "14:20"),
        consultant: "Dr. S. Danladi",
        ewsScore: 2,
      }),
      bed("MW-02", "Male Medical Ward", "MW-02", "Occupied", {
        patientEmrId: "EMR/16/05/0008",
        admittedAt: daysFromToday(-3, "09:05"),
        consultant: "Dr. S. Danladi",
        ewsScore: 0,
      }),
      bed("MW-03", "Male Medical Ward", "MW-03", "Occupied", {
        patientEmrId: "EMR/16/05/0010",
        admittedAt: daysFromToday(-11, "07:50"),
        consultant: "Dr. K. Yusuf",
        ewsScore: 6,
      }),
      bed("MW-04", "Male Medical Ward", "MW-04", "Available"),
      bed("MW-05", "Male Medical Ward", "MW-05", "Cleaning"),
      bed("MW-06", "Male Medical Ward", "MW-06", "Available"),
    ],
  },
  {
    name: "Surgical Ward",
    beds: [
      bed("SW-01", "Surgical Ward", "SW-01", "Occupied", {
        patientEmrId: "EMR/16/05/0002",
        admittedAt: daysFromToday(-2, "16:40"),
        consultant: "Dr. T. Abubakar",
        ewsScore: 1,
      }),
      bed("SW-02", "Surgical Ward", "SW-02", "Reserved"),
      bed("SW-03", "Surgical Ward", "SW-03", "Occupied", {
        patientEmrId: "EMR/16/05/0007",
        admittedAt: daysFromToday(-1, "10:15"),
        consultant: "Dr. T. Abubakar",
        ewsScore: 3,
      }),
      bed("SW-04", "Surgical Ward", "SW-04", "Available"),
    ],
  },
  {
    name: "Maternity Ward",
    beds: [
      bed("MWT-01", "Maternity Ward", "MWT-01", "Occupied", {
        patientEmrId: "EMR/16/05/0009",
        admittedAt: daysFromToday(-1, "21:30"),
        consultant: "Dr. F. Lawal",
        ewsScore: 0,
      }),
      bed("MWT-02", "Maternity Ward", "MWT-02", "Occupied", {
        patientEmrId: "EMR/16/05/0005",
        admittedAt: daysFromToday(0, "02:10"),
        consultant: "Dr. F. Lawal",
        ewsScore: 1,
      }),
      bed("MWT-03", "Maternity Ward", "MWT-03", "Available"),
      bed("MWT-04", "Maternity Ward", "MWT-04", "Available"),
    ],
  },
  {
    name: "High Dependency Unit",
    beds: [
      bed("HDU-01", "High Dependency Unit", "HDU-01", "Occupied", {
        patientEmrId: "EMR/16/05/0006",
        admittedAt: daysFromToday(0, "06:45"),
        consultant: "Dr. K. Yusuf",
        ewsScore: 9,
      }),
      bed("HDU-02", "High Dependency Unit", "HDU-02", "Available"),
    ],
  },
];

export function allBeds(): Bed[] {
  return wards.flatMap((w) => w.beds);
}

export function bedOccupancy(): BedOccupancy {
  const beds = allBeds();
  const occupied = beds.filter((b) => b.status === "Occupied").length;
  const available = beds.filter((b) => b.status === "Available").length;
  const cleaning = beds.filter((b) => b.status === "Cleaning").length;
  const reserved = beds.filter((b) => b.status === "Reserved").length;
  return {
    total: beds.length,
    occupied,
    available,
    cleaning,
    reserved,
    percentOccupied: Math.round((occupied / beds.length) * 100),
  };
}

/** Inbound = admitted but no bed assigned (Inpatient Care, p4) */
export const admissions: Admission[] = [
  {
    id: "ADM/16/05/0201",
    patientEmrId: "EMR/16/05/0011",
    patientName: "Non-registered Walk-in",
    requestedAt: t("08:55"),
    admitted: true,
    inbound: true,
    consultant: "Dr. A. Okonkwo",
  },
  {
    id: "ADM/16/05/0202",
    patientEmrId: "EMR/16/05/0003",
    patientName: "Ngozi Eze",
    requestedAt: t("09:10"),
    admitted: true,
    inbound: true,
    consultant: "Dr. F. Lawal",
  },
  {
    id: "ADM/16/05/0203",
    patientEmrId: "EMR/16/05/0008",
    patientName: "Ibrahim Musa",
    requestedAt: t("09:25"),
    admitted: true,
    inbound: true,
    consultant: "Dr. K. Yusuf",
  },
  {
    id: "ADM/16/05/0198",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    requestedAt: daysFromToday(-6, "14:20"),
    admitted: true,
    inbound: false,
    bedId: "MW-01",
    consultant: "Dr. S. Danladi",
  },
  {
    id: "ADM/16/05/0189",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    requestedAt: daysFromToday(-11, "07:50"),
    admitted: true,
    inbound: false,
    bedId: "MW-03",
    consultant: "Dr. K. Yusuf",
    discharge: "Refer to another facility" as DischargeType,
  },
  {
    id: "ADM/16/05/0194",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    requestedAt: daysFromToday(-2, "16:40"),
    admitted: true,
    inbound: false,
    bedId: "SW-01",
    consultant: "Dr. T. Abubakar",
  },
];

export const inboundPatients = admissions.filter((a) => a.inbound);

/* --------------------------------------------------------------------- labs */

const labResults = (entries: Array<[string, string, string, string, "Abnormal High" | "Abnormal Low" | "Normal"]>): LabResult[] =>
  entries.map(([test, value, unit, referenceRange, flag]) => ({
    test,
    value,
    unit,
    referenceRange,
    flag,
  }));

export const labRequests: LabRequest[] = [
  {
    id: "LAB/16/05/0301",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    testName: "Fasting blood sugar",
    panel: "Diabetes panel",
    businessUnit: "Central Laboratory",
    orderedVia: "Chart/SOAP",
    requestedAt: t("09:34"),
    state: "Awaiting approval",
    priority: "Urgent",
    specimen: { takenAt: t("09:41"), takenBy: "Lab. Tech. A. Ojo" },
    receivedAt: t("09:50"),
    result: labResults([
      ["Fasting blood sugar", "11.4", "mmol/L", "3.9 – 5.5", "Abnormal High"],
      ["HbA1c", "9.2", "%", "4.0 – 5.6", "Abnormal High"],
    ]),
  },
  {
    id: "LAB/16/05/0302",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    testName: "Full blood count",
    panel: "Haematology",
    businessUnit: "Central Laboratory",
    orderedVia: "Patient profile",
    requestedAt: t("09:12"),
    state: "Received",
    priority: "Urgent",
    specimen: { takenAt: t("09:20"), takenBy: "Lab. Tech. B. Salami" },
    receivedAt: t("09:33"),
  },
  {
    id: "LAB/16/05/0303",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    testName: "Arterial blood gas",
    businessUnit: "Critical Care Laboratory",
    orderedVia: "Chart/SOAP",
    requestedAt: t("07:10"),
    state: "Open Request",
    priority: "STAT",
  },
  {
    id: "LAB/16/05/0304",
    patientEmrId: "EMR/16/05/0001",
    patientName: "Amara Okonkwo",
    testName: "Urine microscopy",
    businessUnit: "Central Laboratory",
    orderedVia: "Laboratory module",
    requestedAt: t("08:14"),
    state: "Specimen taken",
    priority: "Routine",
    specimen: { takenAt: t("08:30"), takenBy: "Lab. Tech. A. Ojo" },
  },
  {
    id: "LAB/16/05/0305",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    testName: "Liver function test",
    panel: "Biochemistry",
    businessUnit: "Central Laboratory",
    orderedVia: "Patient profile",
    requestedAt: t("08:50"),
    state: "Rejected",
    priority: "Routine",
    specimen: { takenAt: t("09:02"), takenBy: "Lab. Tech. B. Salami" },
    rejectedReason: "Specimen haemolysed — recollection required",
  },
  {
    id: "LAB/16/05/0306",
    patientEmrId: "EMR/16/05/0005",
    patientName: "Fatima Abubakar",
    testName: "Blood group and genotype",
    businessUnit: "Central Laboratory",
    orderedVia: "Patient profile",
    requestedAt: daysFromToday(-3, "11:20"),
    state: "Approved",
    priority: "Routine",
    specimen: { takenAt: daysFromToday(-3, "11:35"), takenBy: "Lab. Tech. A. Ojo" },
    receivedAt: daysFromToday(-3, "11:50"),
    result: labResults([
      ["ABO group", "AB", "", "—", "Normal"],
      ["Genotype", "AA", "", "AA / AS / SS", "Normal"],
    ]),
    approvedAt: daysFromToday(-3, "13:10"),
  },
  {
    id: "LAB/16/05/0307",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    testName: "Renal function test",
    panel: "Biochemistry",
    businessUnit: "Central Laboratory",
    orderedVia: "Chart/SOAP",
    requestedAt: daysFromToday(-1, "08:00"),
    state: "Approved",
    priority: "Urgent",
    specimen: { takenAt: daysFromToday(-1, "08:15"), takenBy: "Lab. Tech. B. Salami" },
    receivedAt: daysFromToday(-1, "08:45"),
    result: labResults([
      ["Creatinine", "284", "µmol/L", "62 – 106", "Abnormal High"],
      ["Urea", "19.8", "mmol/L", "2.5 – 7.1", "Abnormal High"],
      ["eGFR", "18", "mL/min", "> 90", "Abnormal Low"],
    ]),
    approvedAt: daysFromToday(-1, "12:40"),
  },
  {
    id: "LAB/16/05/0308",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    testName: "Antenatal screening panel",
    panel: "ANC",
    businessUnit: "Antenatal Laboratory",
    orderedVia: "Patient profile",
    requestedAt: daysFromToday(-2, "12:05"),
    state: "Approved",
    priority: "Routine",
    specimen: { takenAt: daysFromToday(-2, "12:20"), takenBy: "Lab. Tech. A. Ojo" },
    receivedAt: daysFromToday(-2, "13:00"),
    result: labResults([
      ["Haemoglobin", "10.8", "g/dL", "11.0 – 15.5", "Abnormal Low"],
      ["Blood group", "O", "", "—", "Normal"],
      ["Genotype", "AS", "", "AA / AS / SS", "Normal"],
      ["HIV", "Negative", "", "Non-reactive", "Normal"],
      ["Hepatitis B", "Negative", "", "Non-reactive", "Normal"],
    ]),
    approvedAt: daysFromToday(-2, "15:30"),
  },
];

/* ------------------------------------------------------------------ imaging */

export const imagingRequests: ImagingRequest[] = [
  {
    id: "SC16/05/04/0003",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    investigation: "Chest X-ray",
    businessUnit: "Radiology",
    orderedVia: "Chart/SOAP",
    requestedAt: t("09:02"),
    state: "Captured",
    capturedAt: t("09:45"),
  },
  {
    id: "SC16/05/04/0004",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    investigation: "Abdominal ultrasound",
    businessUnit: "Radiology",
    orderedVia: "Imaging module",
    requestedAt: t("09:36"),
    state: "Awaiting",
    capturedAt: t("10:05"),
    reportNotes:
      "Diffuse fatty infiltration of the liver. Gallbladder wall thickened with multiple calculi. No free fluid.",
  },
  {
    id: "SC16/05/04/0005",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    investigation: "CT scan — head",
    businessUnit: "Radiology",
    orderedVia: "Chart/SOAP",
    requestedAt: t("07:20"),
    state: "Open request",
  },
  {
    id: "SC16/05/04/0002",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    investigation: "Obstetric ultrasound",
    businessUnit: "Radiology",
    orderedVia: "Patient profile",
    requestedAt: daysFromToday(-2, "11:45"),
    state: "Approved",
    capturedAt: daysFromToday(-2, "12:10"),
    reportNotes:
      "Singleton intrauterine pregnancy at 26 weeks, normal liquor volume, anterior placenta, normal presentation and lie.",
    approvedAt: daysFromToday(-2, "14:20"),
  },
  {
    id: "SC16/05/04/0001",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    investigation: "Soft tissue ultrasound — left knee",
    businessUnit: "Radiology",
    orderedVia: "Imaging module",
    requestedAt: daysFromToday(-1, "13:15"),
    state: "Rejected",
    capturedAt: daysFromToday(-1, "14:00"),
    reportNotes: "Study technically inadequate — patient could not tolerate positioning.",
    rejectedReason: "Repeat study required with analgesia",
  },
];

/* ---------------------------------------------------------------- pharmacy */

export const prescriptions: Prescription[] = [
  {
    id: "RX/16/05/0401",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    businessUnit: "Main Pharmacy",
    formulary: "Zenith Health Assurance formulary",
    writtenAt: t("09:18"),
    writtenVia: "Encounter Chart/SOAP",
    state: "Open",
    origin: "Internal",
    allergyAlert: "Sulfa drugs — Stevens-Johnson syndrome recorded for this patient",
    lines: [
      {
        id: "RX/16/05/0401-1",
        generic: "Furosemide",
        brand: "Lasix",
        strength: "40 mg",
        frequency: "12 hourly",
        dose: "40 mg",
        durationDays: 5,
        refillable: false,
      },
      {
        id: "RX/16/05/0401-2",
        generic: "Amlodipine",
        brand: "Norvasc",
        strength: "5 mg",
        frequency: "Once daily",
        durationDays: 30,
        refillable: true,
      },
    ],
  },
  {
    id: "RX/16/05/0402",
    patientEmrId: "EMR/16/05/0001",
    patientName: "Amara Okonkwo",
    businessUnit: "Main Pharmacy",
    writtenAt: t("08:26"),
    writtenVia: "Encounter Chart/SOAP",
    state: "Open",
    origin: "Internal",
    allergyAlert: "Penicillin — urticaria recorded for this patient",
    lines: [
      {
        id: "RX/16/05/0402-1",
        generic: "Metronidazole",
        brand: "Flagyl",
        strength: "400 mg",
        frequency: "8 hourly",
        dose: "400 mg",
        durationDays: 7,
        refillable: false,
        note: "Take after food",
      },
    ],
  },
  {
    id: "RX/16/05/0403",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    businessUnit: "Main Pharmacy",
    formulary: "Zenith Health Assurance formulary",
    writtenAt: t("09:40"),
    writtenVia: "Patient regimen tab",
    state: "Open",
    origin: "Internal",
    lines: [
      {
        id: "RX/16/05/0403-1",
        generic: "Metformin",
        brand: "Glucophage",
        strength: "850 mg",
        frequency: "Twice daily",
        dose: "850 mg",
        durationDays: 30,
        refillable: true,
      },
      {
        id: "RX/16/05/0403-2",
        generic: "Glibenclamide",
        brand: "Daonil",
        strength: "5 mg",
        frequency: "Once daily",
        dose: "5 mg",
        durationDays: 30,
        refillable: true,
      },
    ],
  },
  {
    id: "RX/16/05/0404",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    businessUnit: "Main Pharmacy",
    writtenAt: t("08:55"),
    writtenVia: "Encounter Chart/SOAP",
    state: "Open",
    origin: "External",
    lines: [
      {
        id: "RX/16/05/0404-1",
        generic: "Ceftriaxone",
        brand: "Rocephin",
        strength: "1 g",
        frequency: "Once daily",
        dose: "1 g IV",
        durationDays: 5,
        refillable: false,
        note: "Prescribed externally",
      },
    ],
  },
  {
    id: "RX/16/05/0405",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    businessUnit: "Main Pharmacy",
    writtenAt: daysFromToday(-1, "09:15"),
    writtenVia: "Pharmacy module",
    state: "Open",
    origin: "Internal",
    lines: [
      {
        id: "RX/16/05/0405-1",
        generic: "Erythropoietin",
        brand: "Epogen",
        strength: "2000 IU",
        frequency: "Twice weekly",
        durationDays: 28,
        refillable: true,
      },
    ],
  },
  {
    id: "RX/16/05/0398",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    businessUnit: "Main Pharmacy",
    formulary: "Zenith Health Assurance formulary",
    writtenAt: daysFromToday(-2, "12:40"),
    writtenVia: "Patient regimen tab",
    state: "Filled",
    origin: "Internal",
    cost: 34800,
    outstandingBill: 0,
    lines: [
      {
        id: "RX/16/05/0398-1",
        generic: "Ferrous sulphate",
        brand: "Ferrous Sulphate BP",
        strength: "200 mg",
        frequency: "Twice daily",
        dose: "200 mg",
        durationDays: 30,
        refillable: true,
      },
    ],
  },
  {
    id: "RX/16/05/0395",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    businessUnit: "Main Pharmacy",
    writtenAt: daysFromToday(-3, "11:00"),
    writtenVia: "Encounter Chart/SOAP",
    state: "Substituted",
    origin: "Internal",
    cost: 12350,
    outstandingBill: 12350,
    substitution: {
      from: "Glibenclamide 5 mg (Daonil)",
      to: "Gliclazide 80 mg (Diamicron)",
      reason: "Drug unavailable",
      at: daysFromToday(-3, "13:20"),
    },
    lines: [
      {
        id: "RX/16/05/0395-1",
        generic: "Gliclazide",
        brand: "Diamicron",
        strength: "80 mg",
        frequency: "Once daily",
        dose: "80 mg",
        durationDays: 30,
        refillable: true,
      },
    ],
  },
  {
    id: "RX/16/05/0390",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    businessUnit: "Main Pharmacy",
    writtenAt: daysFromToday(-1, "07:40"),
    writtenVia: "Encounter Chart/SOAP",
    state: "Completed",
    origin: "Internal",
    cost: 26700,
    outstandingBill: 0,
    dispensedAt: daysFromToday(-1, "09:30"),
    lines: [
      {
        id: "RX/16/05/0390-1",
        generic: "Paracetamol",
        brand: "Panadol",
        strength: "1 g",
        frequency: "As needed",
        dose: "1 g",
        durationDays: 5,
        refillable: false,
      },
    ],
  },
];

/** Only batches with valid expiry and stock above zero are listed (Pharmacy, p4) */
export const drugBatches = [
  { id: "B-1001", brand: "Lasix", batchNo: "FX-4471", expiry: "2018-04-30", stock: 240, unit: "tab", forceAvailable: false },
  { id: "B-1002", brand: "Lasix", batchNo: "FX-4502", expiry: "2019-11-30", stock: 18, unit: "tab", forceAvailable: false },
  { id: "B-1003", brand: "Norvasc", batchNo: "NV-2210", expiry: "2019-06-30", stock: 512, unit: "tab", forceAvailable: false },
  { id: "B-1004", brand: "Flagyl", batchNo: "FL-8830", expiry: "2017-08-31", stock: 96, unit: "tab", forceAvailable: false },
  { id: "B-1005", brand: "Glucophage", batchNo: "GG-1120", expiry: "2018-02-28", stock: 0, unit: "tab", forceAvailable: false },
  { id: "B-1006", brand: "Diamicron", batchNo: "DM-7714", expiry: "2019-09-30", stock: 140, unit: "tab", forceAvailable: false },
  { id: "B-1007", brand: "Rocephin", batchNo: "RC-3391", expiry: "2017-12-31", stock: 62, unit: "vial", forceAvailable: true },
  { id: "B-1008", brand: "Epogen", batchNo: "EP-5520", expiry: "2018-05-31", stock: 34, unit: "vial", forceAvailable: false },
];

/* --------------------------------------------------------------- procedures */

export const procedures: ProcedureRequest[] = [
  {
    id: "RQ16/05/0112",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    location: "Operating Theatre 2",
    businessUnit: "Surgery",
    category: "Major / surgical",
    procedureName: "Laparoscopic cholecystectomy",
    primaryDiagnosis: "Acute cholecystitis",
    requestNote: "Elective list, first on the list",
    status: "Started",
    billing: "Bill Later",
    orderedVia: "Procedure module",
    requestedAt: daysFromToday(-1, "16:00"),
    resources: [
      { role: "Surgeon", staff: "Dr. T. Abubakar" },
      { role: "Scrub nurse", staff: "N. Eze" },
      { role: "Anaesthetist", staff: "Dr. R. Bello" },
    ],
    consumables: [{ name: "Surgicel", quantity: 4 }],
    medicationsUsed: ["Propofol 200 mg", "Fentanyl 100 mcg", "Cefuroxime 1.5 g IV"],
    notes: [
      {
        id: "PN-1",
        specialty: "Surgeon",
        type: "Pre-procedure",
        body: "Consent obtained and signed. Nil by mouth since 22:00. Group and save confirmed.",
        at: daysFromToday(-1, "18:30"),
      },
    ],
    attachments: ["Consent form.pdf"],
    equipment: ["Laparoscopic tower"],
  },
  {
    id: "RQ16/05/0111",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    location: "Dressing Room A",
    businessUnit: "Cardiology",
    category: "Minor / simple",
    procedureName: "Echocardiogram",
    primaryDiagnosis: "Congestive cardiac failure",
    requestNote: "Bedside study",
    status: "Open",
    billing: "Bill Now",
    orderedVia: "Patient profile",
    requestedAt: t("09:05"),
  },
  {
    id: "RQ16/05/0113",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    location: "Operating Theatre 1",
    businessUnit: "Surgery",
    category: "Intermediate",
    procedureName: "Wound debridement and suturing",
    primaryDiagnosis: "Infected laceration, left forearm",
    requestNote: "From accident and emergency",
    status: "Open",
    billing: "Bill Now",
    orderedVia: "Procedure module",
    requestedAt: t("08:58"),
  },
  {
    id: "RQ16/05/0109",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    location: "Labour Ward",
    businessUnit: "Obstetrics",
    category: "Intermediate",
    procedureName: "Episiotomy repair",
    requestNote: "Post partum",
    status: "Concluded",
    billing: "Bill Later",
    orderedVia: "Procedure module",
    requestedAt: daysFromToday(-2, "16:40"),
    notes: [
      {
        id: "PN-2",
        specialty: "Obstetrician",
        type: "Post-procedure",
        body: "2nd degree tear repaired in layers. No bleeding. Analgesia commenced.",
        at: daysFromToday(-2, "17:20"),
      },
    ],
  },
  {
    id: "RQ16/05/0105",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    location: "Resuscitation Room",
    businessUnit: "Emergency",
    category: "Minor / simple",
    procedureName: "Chest tube insertion",
    requestNote: "Traumatic pneumothorax",
    status: "Cancelled",
    billing: "Bill Later",
    orderedVia: "Procedure module",
    requestedAt: daysFromToday(0, "06:30"),
  },
];

/* ----------------------------------------------------------------- billing */

export const claims: Claim[] = [
  {
    id: "CLM/16/05/0501",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    insurer: "Zenith Health Assurance",
    amount: 1482500,
    state: "Open",
    lines: 9,
    raisedAt: daysFromToday(-1, "17:30"),
    paCode: "PA/ZH/884102",
  },
  {
    id: "CLM/16/05/0502",
    patientEmrId: "EMR/16/05/0001",
    patientName: "Amara Okonkwo",
    insurer: "Zenith Health Assurance",
    amount: 428500,
    state: "Draft",
    lines: 4,
    raisedAt: t("08:40"),
  },
  {
    id: "CLM/16/05/0503",
    patientEmrId: "EMR/16/05/0005",
    patientName: "Fatima Abubakar",
    insurer: "Crown Mutual Health",
    amount: 273400,
    state: "Paid",
    lines: 6,
    raisedAt: daysFromToday(-3, "11:15"),
    paidAt: daysFromToday(-2, "09:00"),
    paCode: "PA/CM/229417",
  },
  {
    id: "CLM/16/05/0504",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    insurer: "Zenith Health Assurance",
    amount: 741900,
    state: "Open",
    lines: 12,
    raisedAt: daysFromToday(-1, "08:20"),
    paCode: "PA/ZH/881774",
  },
  {
    id: "CLM/16/05/0505",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    insurer: "Zenith Health Assurance",
    amount: 198600,
    state: "Paid",
    lines: 7,
    raisedAt: daysFromToday(-2, "16:00"),
    paidAt: daysFromToday(-1, "14:20"),
    paCode: "PA/ZH/880051",
  },
];

export interface UnbilledLine {
  id: string;
  patientEmrId: string;
  patientName: string;
  description: string;
  category: "Lab" | "Procedure" | "Radiology";
  serviceCentre: string;
  amount: number;
  orderedAt: string;
}

export const unbilledLines: UnbilledLine[] = [
  { id: "UB-01", patientEmrId: "EMR/16/05/0002", patientName: "Tunde Bakare", description: "Laparoscopic cholecystectomy", category: "Procedure", serviceCentre: "Surgery", amount: 425000, orderedAt: daysFromToday(-1, "16:00") },
  { id: "UB-02", patientEmrId: "EMR/16/05/0002", patientName: "Tunde Bakare", description: "Abdominal ultrasound", category: "Radiology", serviceCentre: "Radiology", amount: 45000, orderedAt: daysFromToday(-1, "09:36") },
  { id: "UB-03", patientEmrId: "EMR/16/05/0001", patientName: "Amara Okonkwo", description: "Urine microscopy", category: "Lab", serviceCentre: "Central Laboratory", amount: 8500, orderedAt: t("08:14") },
  { id: "UB-04", patientEmrId: "EMR/16/05/0004", patientName: "Emeka Nwachukwu", description: "Chest X-ray", category: "Radiology", serviceCentre: "Radiology", amount: 32000, orderedAt: t("09:02") },
  { id: "UB-05", patientEmrId: "EMR/16/05/0004", patientName: "Emeka Nwachukwu", description: "Full blood count", category: "Lab", serviceCentre: "Central Laboratory", amount: 12500, orderedAt: t("09:12") },
  { id: "UB-06", patientEmrId: "EMR/16/05/0007", patientName: "Blessing Etim", description: "Liver function test", category: "Lab", serviceCentre: "Central Laboratory", amount: 22000, orderedAt: t("08:50") },
  { id: "UB-07", patientEmrId: "EMR/16/05/0011", patientName: "Non-registered Walk-in", description: "Miscellaneous — utility charge", category: "Procedure", serviceCentre: "General Outpatient", amount: 3500, orderedAt: t("08:58") },
];

export const BILLING_TABS: UnbilledTab[] = [
  "Unbilled",
  "To be reviewed",
  "Insurance Bills",
  "Invoice/Claims",
  "Holding Account",
  "PA Codes",
  "Quotation",
  "Packages",
];

/* --------------------------------------------------- clinical tasks / vitals */

export const vitalReadings: Record<string, VitalReading[]> = {
  "EMR/16/05/0004": [
    {
      id: "VR-01",
      patientEmrId: "EMR/16/05/0004",
      recordedAt: t("09:30"),
      recordedBy: "N. Eze",
      respiratoryRate: 22,
      oxygenSaturation: 94,
      temperature: 37.4,
      systolic: 128,
      diastolic: 84,
      pulse: 96,
      avpu: "A",
    },
    {
      id: "VR-02",
      patientEmrId: "EMR/16/05/0004",
      recordedAt: t("05:30"),
      recordedBy: "N. Eze",
      respiratoryRate: 20,
      oxygenSaturation: 95,
      temperature: 37.1,
      systolic: 132,
      diastolic: 86,
      pulse: 92,
      avpu: "A",
    },
  ],
  "EMR/16/05/0010": [
    {
      id: "VR-03",
      patientEmrId: "EMR/16/05/0010",
      recordedAt: t("09:00"),
      recordedBy: "N. Eze",
      respiratoryRate: 26,
      oxygenSaturation: 90,
      temperature: 38.9,
      systolic: 96,
      diastolic: 60,
      pulse: 118,
      avpu: "V",
    },
  ],
  "EMR/16/05/0006": [
    {
      id: "VR-04",
      patientEmrId: "EMR/16/05/0006",
      recordedAt: t("09:20"),
      recordedBy: "N. Eze",
      respiratoryRate: 28,
      oxygenSaturation: 88,
      temperature: 39.2,
      systolic: 84,
      diastolic: 54,
      pulse: 126,
      avpu: "V",
    },
  ],
  "EMR/16/05/0008": [
    {
      id: "VR-05",
      patientEmrId: "EMR/16/05/0008",
      recordedAt: t("08:45"),
      recordedBy: "N. Eze",
      respiratoryRate: 16,
      oxygenSaturation: 97,
      temperature: 36.8,
      systolic: 118,
      diastolic: 76,
      pulse: 74,
      avpu: "A",
    },
  ],
  "EMR/16/05/0007": [
    {
      id: "VR-06",
      patientEmrId: "EMR/16/05/0007",
      recordedAt: t("08:50"),
      recordedBy: "N. Eze",
      respiratoryRate: 19,
      oxygenSaturation: 96,
      temperature: 37.6,
      systolic: 116,
      diastolic: 74,
      pulse: 88,
      avpu: "A",
    },
  ],
  "EMR/16/05/0009": [
    {
      id: "VR-07",
      patientEmrId: "EMR/16/05/0009",
      recordedAt: daysFromToday(-1, "20:00"),
      recordedBy: "N. Eze",
      respiratoryRate: 16,
      oxygenSaturation: 98,
      temperature: 36.9,
      systolic: 112,
      diastolic: 70,
      pulse: 80,
      avpu: "A",
    },
  ],
  "EMR/16/05/0005": [
    {
      id: "VR-08",
      patientEmrId: "EMR/16/05/0005",
      recordedAt: t("06:30"),
      recordedBy: "N. Eze",
      respiratoryRate: 18,
      oxygenSaturation: 97,
      temperature: 37.0,
      systolic: 114,
      diastolic: 72,
      pulse: 84,
      avpu: "A",
    },
  ],
  "EMR/16/05/0002": [
    {
      id: "VR-09",
      patientEmrId: "EMR/16/05/0002",
      recordedAt: daysFromToday(-2, "09:15"),
      recordedBy: "N. Eze",
      respiratoryRate: 15,
      oxygenSaturation: 98,
      temperature: 36.6,
      systolic: 124,
      diastolic: 78,
      pulse: 76,
      avpu: "A",
    },
  ],
};

export const clinicalTasks: ClinicalTask[] = [
  {
    id: "CT-01",
    patientEmrId: "EMR/16/05/0004",
    patientName: patientName("EMR/16/05/0004"),
    category: "Blood pressure",
    taskCount: 6,
    interval: "4 hourly",
    startTime: t("08:00"),
    completedCount: 2,
    lastReading: "128/84",
    status: "Due",
  },
  {
    id: "CT-02",
    patientEmrId: "EMR/16/05/0010",
    patientName: patientName("EMR/16/05/0010"),
    category: "Respiratory rate",
    taskCount: 12,
    interval: "2 hourly",
    startTime: daysFromToday(-1, "08:00"),
    completedCount: 11,
    lastReading: "26 breaths/min",
    status: "Overdue",
  },
  {
    id: "CT-03",
    patientEmrId: "EMR/16/05/0006",
    patientName: patientName("EMR/16/05/0006"),
    category: "Oxygen saturation",
    taskCount: 8,
    interval: "2 hourly",
    startTime: t("06:00"),
    completedCount: 3,
    lastReading: "88%",
    status: "Overdue",
  },
  {
    id: "CT-04",
    patientEmrId: "EMR/16/05/0007",
    patientName: patientName("EMR/16/05/0007"),
    category: "Temperature",
    taskCount: 4,
    interval: "6 hourly",
    startTime: t("08:00"),
    completedCount: 1,
    lastReading: "37.6 °C",
    status: "Due",
  },
  {
    id: "CT-05",
    patientEmrId: "EMR/16/05/0008",
    patientName: patientName("EMR/16/05/0008"),
    category: "Weight",
    taskCount: 1,
    interval: "Once daily",
    startTime: t("06:00"),
    completedCount: 1,
    lastReading: "74.2 kg",
    status: "Completed",
  },
  {
    id: "CT-06",
    patientEmrId: "EMR/16/05/0005",
    patientName: patientName("EMR/16/05/0005"),
    category: "Fluid balance",
    taskCount: 3,
    interval: "8 hourly",
    startTime: t("02:00"),
    completedCount: 1,
    lastReading: "IV 500 ml",
    status: "Due",
  },
  {
    id: "CT-07",
    patientEmrId: "EMR/16/05/0009",
    patientName: patientName("EMR/16/05/0009"),
    category: "Blood pressure",
    taskCount: 4,
    interval: "4 hourly",
    startTime: daysFromToday(-1, "20:00"),
    completedCount: 4,
    lastReading: "112/70",
    status: "Completed",
  },
];

/** MAR chart — medications only (Inpatient Care, p9) */
export const marEntries: Record<string, MarEntry[]> = {
  "EMR/16/05/0004": [
    {
      id: "MAR-01",
      patientEmrId: "EMR/16/05/0004",
      drug: "Furosemide",
      strength: "40 mg",
      frequency: "12 hourly",
      route: "IV",
      dueAt: t("09:00"),
      status: "Administered",
      doseGiven: "40 mg",
      prn: false,
      timesGiven: 2,
    },
    {
      id: "MAR-02",
      patientEmrId: "EMR/16/05/0004",
      drug: "Amlodipine",
      strength: "5 mg",
      frequency: "Once daily",
      route: "PO",
      dueAt: t("09:00"),
      status: "Due",
      prn: false,
      timesGiven: 0,
    },
    {
      id: "MAR-03",
      patientEmrId: "EMR/16/05/0004",
      drug: "Paracetamol",
      strength: "1 g",
      frequency: "As needed",
      route: "PO",
      dueAt: t("09:00"),
      status: "Due",
      prn: true,
      timesGiven: 3,
    },
    {
      id: "MAR-04",
      patientEmrId: "EMR/16/05/0004",
      drug: "Ceftriaxone",
      strength: "1 g",
      frequency: "Once daily",
      route: "IV",
      dueAt: t("21:00"),
      status: "Not administered",
      comment: "Patient declined — nil by mouth for theatre list",
      prn: false,
      timesGiven: 0,
    },
  ],
  "EMR/16/05/0006": [
    {
      id: "MAR-05",
      patientEmrId: "EMR/16/05/0006",
      drug: "Midazolam",
      strength: "5 mg",
      frequency: "As needed",
      route: "IV",
      dueAt: t("08:30"),
      status: "Administered",
      doseGiven: "2 mg",
      prn: true,
      timesGiven: 2,
    },
    {
      id: "MAR-06",
      patientEmrId: "EMR/16/05/0006",
      drug: "Meropenem",
      strength: "1 g",
      frequency: "8 hourly",
      route: "IV",
      dueAt: t("12:00"),
      status: "Due",
      prn: false,
      timesGiven: 0,
    },
  ],
};

export const fluidEntries: Record<string, FluidEntry[]> = {
  "EMR/16/05/0004": [
    { id: "FE-01", direction: "Input", route: "IV", volumeMl: 500, recordedAt: t("07:30"), recordedBy: "N. Eze" },
    { id: "FE-02", direction: "Input", route: "Oral", volumeMl: 200, recordedAt: t("08:15"), recordedBy: "N. Eze" },
    { id: "FE-03", direction: "Output", route: "Urine", volumeMl: 900, recordedAt: t("09:00"), recordedBy: "N. Eze" },
  ],
};

/** Medical History tab */
export const medicalHistory: MedicalHistoryEntry[] = [
  {
    id: "MH-01",
    patientEmrId: "EMR/16/05/0002",
    condition: "Type 2 diabetes mellitus",
    since: "2012-06-10",
    status: "Chronic",
    notes: "Poorly controlled on oral hypoglycaemics. HbA1c 9.2% (May 2016).",
    recordedAt: "2012-06-10T10:00:00Z",
  },
  {
    id: "MH-02",
    patientEmrId: "EMR/16/05/0010",
    condition: "Hypertension",
    since: "2014-02-18",
    status: "Chronic",
    notes: "On amlodipine. Latest BP 128/84 (May 2016).",
    recordedAt: "2014-02-18T10:00:00Z",
  },
  {
    id: "MH-03",
    patientEmrId: "EMR/16/05/0010",
    condition: "Chronic kidney disease, stage 4",
    since: "2015-08-30",
    status: "Chronic",
    notes: "eGFR 18 mL/min. Under renal review.",
    recordedAt: "2015-08-30T10:00:00Z",
  },
  {
    id: "MH-04",
    patientEmrId: "EMR/16/05/0010",
    condition: "Pulmonary hypertension",
    since: "2015-11-04",
    status: "Active",
    notes: "Referred to another facility for specialist review.",
    recordedAt: "2015-11-04T10:00:00Z",
  },
  {
    id: "MH-05",
    patientEmrId: "EMR/16/05/0003",
    condition: "Iron deficiency anaemia",
    since: "2016-04-27",
    status: "Active",
    notes: "Haemoglobin 10.8 g/dL. Commenced on ferrous sulphate.",
    recordedAt: "2016-04-27T10:00:00Z",
  },
  {
    id: "MH-06",
    patientEmrId: "EMR/16/05/0004",
    condition: "Congestive cardiac failure",
    since: "2015-05-14",
    status: "Active",
    notes: "NYHA class II. Furosemide 40 mg 12 hourly.",
    recordedAt: "2015-05-14T10:00:00Z",
  },
  {
    id: "MH-07",
    patientEmrId: "EMR/16/05/0002",
    condition: "Acute cholecystitis",
    since: "2016-05-03",
    status: "Active",
    notes: "Admitted for laparoscopic cholecystectomy.",
    recordedAt: "2016-05-03T10:00:00Z",
  },
  {
    id: "MH-08",
    patientEmrId: "EMR/16/05/0006",
    condition: "Traumatic pneumothorax, right",
    since: "2016-05-04",
    status: "Active",
    notes: "Post-trauma, admitted to high dependency unit.",
    recordedAt: "2016-05-04T07:20:00Z",
  },
  {
    id: "MH-09",
    patientEmrId: "EMR/16/05/0007",
    condition: "Infected laceration, left forearm",
    since: "2016-05-04",
    status: "Active",
    notes: "Wound debridement and suturing requested.",
    recordedAt: "2016-05-04T08:58:00Z",
  },
  {
    id: "MH-10",
    patientEmrId: "EMR/16/05/0001",
    condition: "Seasonal allergic rhinitis",
    since: "2013-01-09",
    status: "Resolved",
    recordedAt: "2013-01-09T10:00:00Z",
  },
  {
    id: "MH-11",
    patientEmrId: "EMR/16/05/0005",
    condition: "Caesarean section, previous",
    since: "2015-11-20",
    status: "Resolved",
    notes: "Elective caesarean at 39 weeks.",
    recordedAt: "2015-11-20T10:00:00Z",
  },
  {
    id: "MH-12",
    patientEmrId: "EMR/16/05/0008",
    condition: "Fracture neck of femur, right",
    since: "2016-04-12",
    status: "Resolved",
    notes: "Post-operative rehabilitation with physiotherapy.",
    recordedAt: "2016-04-12T10:00:00Z",
  },
  {
    id: "MH-13",
    patientEmrId: "EMR/16/05/0009",
    condition: "Previous normal delivery",
    since: "2014-09-02",
    status: "Resolved",
    notes: "Spontaneous vertex delivery at term.",
    recordedAt: "2014-09-02T10:00:00Z",
  },
  {
    id: "MH-14",
    patientEmrId: "EMR/16/05/0012",
    condition: "Seasonal allergic rhinitis",
    since: "2011-03-18",
    status: "Resolved",
    recordedAt: "2011-03-18T10:00:00Z",
  },
];

/** Documents tab */
export const patientDocuments: PatientDocument[] = [
  {
    id: "DOC-01",
    patientEmrId: "EMR/16/05/0002",
    title: "Consent form — laparoscopic cholecystectomy",
    category: "Consent",
    fileName: "consent-form.pdf",
    sizeKb: 184,
    uploadedAt: daysFromToday(-1, "18:30"),
    uploadedBy: "Dr. T. Abubakar",
  },
  {
    id: "DOC-02",
    patientEmrId: "EMR/16/05/0004",
    title: "Discharge summary",
    category: "Clinical report",
    fileName: "discharge-summary.pdf",
    sizeKb: 96,
    uploadedAt: daysFromToday(-6, "12:10"),
    uploadedBy: "Dr. S. Danladi",
  },
  {
    id: "DOC-03",
    patientEmrId: "EMR/16/05/0004",
    title: "Insurance membership card",
    category: "Insurance",
    fileName: "zenith-card.jpg",
    sizeKb: 412,
    uploadedAt: "2015-11-02T10:20:00Z",
    uploadedBy: "Reception",
  },
  {
    id: "DOC-04",
    patientEmrId: "EMR/16/05/0007",
    title: "Police report — assault injury",
    category: "Referral",
    fileName: "police-report.pdf",
    sizeKb: 233,
    uploadedAt: t("08:35"),
    uploadedBy: "Reception",
  },
  {
    id: "DOC-05",
    patientEmrId: "EMR/16/05/0009",
    title: "Antenatal booking form",
    category: "Antenatal",
    fileName: "anc-booking.pdf",
    sizeKb: 158,
    uploadedAt: daysFromToday(-2, "11:45"),
    uploadedBy: "Dr. F. Lawal",
  },
  {
    id: "DOC-06",
    patientEmrId: "EMR/16/05/0001",
    title: "Investigation results — urine microscopy",
    category: "Laboratory",
    fileName: "urine-microscopy.pdf",
    sizeKb: 74,
    uploadedAt: t("08:30"),
    uploadedBy: "Lab. Tech. A. Ojo",
  },
];

export const specialEvents: SpecialEvent[] = [
  {
    id: "SE-01",
    patientEmrId: "EMR/16/05/0004",
    patientName: patientName("EMR/16/05/0004"),
    title: "Falls risk assessment",
    details: "High falls risk. Bed rails raised, call bell within reach, attendant requested.",
    at: t("06:20"),
    recordedBy: "N. Eze",
  },
  {
    id: "SE-02",
    patientEmrId: "EMR/16/05/0006",
    patientName: patientName("EMR/16/05/0006"),
    title: "Cardiac arrest call",
    details: "Crash call activated at 06:40, resuscitation team attended, ROSC achieved at 07:05.",
    at: t("06:40"),
    recordedBy: "N. Eze",
  },
  {
    id: "SE-03",
    patientEmrId: "EMR/16/05/0006",
    patientName: patientName("EMR/16/05/0006"),
    title: "Family update",
    details: "Next of kin informed of condition and current management plan.",
    at: t("10:15"),
    recordedBy: "Sr. M. Ojo",
  },
];

export const specialEventsFor = (emrId: string) =>
  specialEvents
    .filter((event) => event.patientEmrId === emrId)
    .sort((a, b) => b.at.localeCompare(a.at));

/* ---------------------------------------------- remaining module placeholders */

export const physiotherapySessions: PhysiotherapySession[] = [
  {
    id: "PT/16/05/0001",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    bookedAt: t("13:00"),
    sessionsAvailable: 6,
    notes: "Post-operative knee ROM. Continue active quadriceps strengthening.",
  },
  {
    id: "PT/16/05/0002",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    bookedAt: t("14:30"),
    sessionsAvailable: 4,
  },
  {
    id: "PT/16/05/0003",
    patientEmrId: "EMR/16/05/0012",
    patientName: "Halima Sani",
    bookedAt: t("15:15"),
    sessionsAvailable: 8,
    notes: "Gait training after fracture rehabilitation.",
  },
  {
    id: "PT/16/05/0004",
    patientEmrId: "EMR/16/05/0008",
    patientName: "Ibrahim Musa",
    bookedAt: daysFromToday(-1, "11:00"),
    sessionsAvailable: 0,
    notes: "Discharged with home exercise programme.",
  },
];

export const antenatalEnrollments: AntenatalEnrollment[] = [
  {
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    bookedAt: daysFromToday(-2, "11:30"),
    reason: "Routine",
    obstetrician: "Dr. F. Lawal",
    lmp: "2015-11-06",
    lmpSource: "Scan",
    edd: "2016-08-13",
    fatherName: "Chidi Nwankwo",
    fatherPhone: "+234 803 226 1187",
    fatherBloodGroup: "O+",
    gravida: 2,
    para: 1,
    packagePlan: "Standard ANC package",
  },
  {
    patientEmrId: "EMR/16/05/0005",
    patientName: "Fatima Abubakar",
    bookedAt: daysFromToday(-3, "11:00"),
    reason: "Complication",
    complicationNote: "Booking at 32 weeks with raised blood pressure. Urgent review requested.",
    obstetrician: "Dr. F. Lawal",
    lmp: "2015-09-20",
    lmpSource: "Patient",
    edd: "2016-06-27",
    fatherName: "Ibrahim Abubakar",
    fatherPhone: "+234 806 771 4492",
    fatherBloodGroup: "B+",
    gravida: 3,
    para: 2,
    miscarriages: 0,
    packagePlan: "Premium ANC package",
  },
  {
    patientEmrId: "EMR/16/05/0012",
    patientName: "Halima Sani",
    bookedAt: daysFromToday(-4, "12:00"),
    reason: "Routine",
    obstetrician: "Dr. F. Lawal",
    lmpSource: "Unknown",
    edd: "2016-08-30",
    fatherName: "Musa Sani",
    fatherPhone: "+234 805 119 6688",
    gravida: 1,
    para: 0,
    packagePlan: "Standard ANC package",
  },
];

export const medicalReports: MedicalReport[] = [
  {
    id: "MR/16/05/0601",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    businessCentre: "Occupational Health",
    medicalExam: "Pre-employment medical examination",
    requestNote: "Employment clearance requested by employer",
    referredBy: "Human Resources, Lakeside",
    referralCompany: "Lakeside Medical Centre",
    state: "Open",
    requestedAt: daysFromToday(-1, "10:00"),
  },
  {
    id: "MR/16/05/0602",
    patientEmrId: "EMR/16/05/0010",
    patientName: "Yusuf Bello",
    businessCentre: "Insurance",
    medicalExam: "Long-term illness assessment",
    requestNote: "Claim documentation for insurer",
    state: "Approved",
    notes: [
      {
        id: "MRN-1",
        body: "Patient has established chronic kidney disease, stage 4. Unable to resume previous occupation.",
        at: daysFromToday(-2, "14:30"),
      },
    ],
    requestedAt: daysFromToday(-3, "09:20"),
  },
  {
    id: "MR/16/05/0603",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    businessCentre: "Emergency",
    medicalExam: "Injury report",
    requestNote: "Assault injury — documentation for police",
    state: "Open",
    requestedAt: t("08:30"),
  },
  {
    id: "MR/16/05/0598",
    patientEmrId: "EMR/16/05/0012",
    patientName: "Halima Sani",
    businessCentre: "Insurance",
    medicalExam: "Insurance medical examination",
    state: "Cancelled",
    requestedAt: daysFromToday(-6, "11:00"),
  },
];

export const consumableRequests: ConsumableRequest[] = [
  {
    id: "NDC/16/05/0701",
    patientEmrId: "EMR/16/05/0007",
    patientName: "Blessing Etim",
    item: "Sterile gauze 10 x 10 cm",
    onCombo: false,
    businessUnit: "Accident and Emergency",
    state: "Open",
    requestedAt: t("08:35"),
  },
  {
    id: "NDC/16/05/0702",
    patientEmrId: "EMR/16/05/0004",
    patientName: "Emeka Nwachukwu",
    item: "Wound dressing pack",
    onCombo: true,
    businessUnit: "Male Medical Ward",
    state: "Open",
    requestedAt: t("09:05"),
  },
  {
    id: "NDC/16/05/0703",
    patientEmrId: "EMR/16/05/0002",
    patientName: "Tunde Bakare",
    item: "IV giving set",
    onCombo: false,
    businessUnit: "Surgical Ward",
    state: "Filled",
    quantity: 2,
    batch: "IVS-2291",
    requestedAt: daysFromToday(-1, "17:00"),
  },
  {
    id: "NDC/16/05/0699",
    patientEmrId: "EMR/16/05/0009",
    patientName: "Adaeze Nwankwo",
    item: "Maternity sanitary pack",
    onCombo: true,
    businessUnit: "Maternity Ward",
    state: "Completed",
    quantity: 1,
    batch: "MSP-1140",
    requestedAt: daysFromToday(-2, "16:30"),
  },
  {
    id: "NDC/16/05/0695",
    patientEmrId: "EMR/16/05/0006",
    patientName: "Chidi Obi",
    item: "Endotracheal tube 7.5",
    onCombo: false,
    businessUnit: "High Dependency Unit",
    state: "Cancelled",
    requestedAt: daysFromToday(0, "06:50"),
    cancelReason: "Procedure cancelled",
  },
];

export const referralCompanies: ReferralCompany[] = [
  {
    id: "RC-01",
    name: "Lakeside Medical Centre",
    contactPerson: "Dr. B. Adeyemi",
    phone: "+234 1 448 2200",
    email: "referrals@lakesidemed.example",
    address: "12 Marina Road, Victoria Island",
  },
  {
    id: "RC-02",
    name: "Sunrise Specialist Hospital",
    contactPerson: "Dr. K. Oyelaran",
    phone: "+234 1 770 1180",
    email: "intake@sunrisemed.example",
  },
  {
    id: "RC-03",
    name: "Community Health Partners",
    contactPerson: "Dr. M. Yusuf",
    phone: "+234 802 449 0091",
    email: "referrals@chp.example",
  },
  {
    id: "RC-04",
    name: "Zenith Health Assurance",
    contactPerson: "Claims Desk",
    phone: "+234 1 279 6000",
    email: "claims@zenithassurance.example",
  },
];

export const referrals: Referral[] = [
  { id: "RF-01", companyId: "RC-01", companyName: "Lakeside Medical Centre", referrerName: "Dr. B. Adeyemi", phone: "+234 803 118 2244", createdAt: daysFromToday(-4, "10:00") },
  { id: "RF-02", companyId: "RC-01", companyName: "Lakeside Medical Centre", referrerName: "Dr. F. Okafor", phone: "+234 806 552 3391", createdAt: daysFromToday(-9, "14:20") },
  { id: "RF-03", companyId: "RC-02", companyName: "Sunrise Specialist Hospital", referrerName: "Dr. K. Oyelaran", phone: "+234 811 007 7765", createdAt: daysFromToday(-12, "09:10") },
  { id: "RF-04", companyId: "RC-03", companyName: "Community Health Partners", referrerName: "Dr. M. Yusuf", phone: "+234 805 332 1188", createdAt: daysFromToday(-15, "11:45") },
];

/* ------------------------------------------------------------ derived stats */

export function dashboardCounts(): DashboardSummary {
  const today = appointments.filter((a) => a.start.startsWith(TODAY));
  return {
    appointmentsToday: today.length,
    checkedIn: today.filter((a) => a.checkedIn).length,
    awaitingConfirmation: today.filter((a) => a.state === "Unconfirmed").length,
    walkIns: today.filter((a) => a.walkIn).length,
    encountersInProgress: encounters.filter((e) => e.state === "In progress").length,
    awaitingCharting: encounters.filter((e) => e.state === "Checked in" && !e.signedOff).length,
    inbound: inboundPatients.length,
    beds: bedOccupancy(),
    labOpen: labRequests.filter((l) => l.state === "Open Request").length,
    labAwaitingApproval: labRequests.filter((l) => l.state === "Awaiting approval").length,
    labRejected: labRequests.filter((l) => l.state === "Rejected").length,
    imagingAwaiting: imagingRequests.filter((i) => i.state === "Awaiting").length,
    prescriptionsOpen: prescriptions.filter((p) => p.state === "Open").length,
    prescriptionsFilled: prescriptions.filter((p) => p.state === "Filled").length,
    allergyAlerts: prescriptions.filter((p) => p.allergyAlert).length,
    proceduresStarted: procedures.filter((p) => p.status === "Started").length,
    unbilledCount: unbilledLines.length,
    unbilledTotal: unbilledLines.reduce((sum, l) => sum + l.amount, 0),
    claimsOpen: claims.filter((c) => c.state === "Open").length,
    claimsDraft: claims.filter((c) => c.state === "Draft").length,
    claimsOutstanding: claims
      .filter((c) => c.state !== "Paid")
      .reduce((sum, c) => sum + c.amount, 0),
    tasksDue: clinicalTasks.filter((c) => c.status === "Due").length,
    tasksOverdue: clinicalTasks.filter((c) => c.status === "Overdue").length,
  };
}