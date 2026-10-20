"use client";

import { useId, useMemo, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { Check, Droplet } from "@/components/ui/icons";
import { apiFetch } from "@/lib/api";

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type BloodComponent =
  | "Whole Blood"
  | "Packed Red Blood Cells (PRBC)"
  | "Fresh Frozen Plasma (FFP)"
  | "Platelets"
  | "Cryoprecipitate";

export interface BloodUnitRecord {
  id: string;
  bagId: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  volumeMl: number;
  collectionDate: string;
  expiryDate: string;
  storageLocation: string;
  screeningStatus: "Cleared" | "Pending" | "Reactive (Quarantined)";
  status: "available" | "reserved" | "transfused" | "discarded";
  donorCode?: string;
  reservedForPatient?: string;
}

export interface TransfusionRequest {
  id: string;
  patientName: string;
  emrId: string;
  bloodGroup: BloodGroup;
  component: BloodComponent;
  unitsRequested: number;
  priority: "STAT Emergency" | "Urgent" | "Routine";
  requestingDoctor: string;
  department: string;
  crossMatchStatus: "Compatible (Ready)" | "Cross-Matching" | "Issued";
  createdAt: string;
}

const DEFAULT_UNITS: BloodUnitRecord[] = [
  {
    id: "bu-1",
    bagId: "BLD-2026-0891",
    bloodGroup: "O-",
    component: "Packed Red Blood Cells (PRBC)",
    volumeMl: 450,
    collectionDate: "2026-10-10",
    expiryDate: "2026-11-14",
    storageLocation: "Blood Bank Fridge 1 (Shelf A)",
    screeningStatus: "Cleared",
    status: "available",
    donorCode: "DNR-4029",
  },
  {
    id: "bu-2",
    bagId: "BLD-2026-0892",
    bloodGroup: "O+",
    component: "Whole Blood",
    volumeMl: 500,
    collectionDate: "2026-10-12",
    expiryDate: "2026-11-16",
    storageLocation: "Blood Bank Fridge 1 (Shelf B)",
    screeningStatus: "Cleared",
    status: "available",
    donorCode: "DNR-4030",
  },
  {
    id: "bu-3",
    bagId: "BLD-2026-0893",
    bloodGroup: "A+",
    component: "Packed Red Blood Cells (PRBC)",
    volumeMl: 450,
    collectionDate: "2026-10-08",
    expiryDate: "2026-11-12",
    storageLocation: "Blood Bank Fridge 2 (Shelf A)",
    screeningStatus: "Cleared",
    status: "reserved",
    donorCode: "DNR-4015",
    reservedForPatient: "EMR/16/05/0001 (Amina Sani)",
  },
  {
    id: "bu-4",
    bagId: "BLD-2026-0894",
    bloodGroup: "B+",
    component: "Fresh Frozen Plasma (FFP)",
    volumeMl: 300,
    collectionDate: "2026-09-15",
    expiryDate: "2027-09-15",
    storageLocation: "Ultra-Low Freezer (-40°C)",
    screeningStatus: "Cleared",
    status: "available",
    donorCode: "DNR-3980",
  },
  {
    id: "bu-5",
    bagId: "BLD-2026-0895",
    bloodGroup: "AB+",
    component: "Platelets",
    volumeMl: 250,
    collectionDate: "2026-10-18",
    expiryDate: "2026-10-23",
    storageLocation: "Platelet Agitator 1",
    screeningStatus: "Cleared",
    status: "available",
    donorCode: "DNR-4044",
  },
  {
    id: "bu-6",
    bagId: "BLD-2026-0896",
    bloodGroup: "O+",
    component: "Packed Red Blood Cells (PRBC)",
    volumeMl: 450,
    collectionDate: "2026-10-14",
    expiryDate: "2026-11-18",
    storageLocation: "Blood Bank Fridge 1 (Shelf B)",
    screeningStatus: "Cleared",
    status: "available",
    donorCode: "DNR-4035",
  },
];

const DEFAULT_REQUESTS: TransfusionRequest[] = [
  {
    id: "req-1",
    patientName: "Amina Sani",
    emrId: "EMR/16/05/0001",
    bloodGroup: "A+",
    component: "Packed Red Blood Cells (PRBC)",
    unitsRequested: 2,
    priority: "STAT Emergency",
    requestingDoctor: "Dr. Amina Bello",
    department: "Obstetrics (Post-Partum Hemorrhage)",
    crossMatchStatus: "Compatible (Ready)",
    createdAt: "2026-10-20T08:30:00Z",
  },
  {
    id: "req-2",
    patientName: "Ibrahim Musa",
    emrId: "EMR/16/05/0002",
    bloodGroup: "O+",
    component: "Whole Blood",
    unitsRequested: 1,
    priority: "Urgent",
    requestingDoctor: "Dr. Tunde Bakare",
    department: "Trauma Surgery",
    crossMatchStatus: "Cross-Matching",
    createdAt: "2026-10-20T10:15:00Z",
  },
];

const ALL_BLOOD_GROUPS: BloodGroup[] = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

export interface BloodInventorySummaryWire {
  units: BloodUnitRecord[];
  stockByGroup: Record<BloodGroup, number>;
  totalAvailable: number;
  totalReserved: number;
}

export function BloodBankClient({
  initialInventory,
  initialRequests,
}: {
  initialInventory?: BloodInventorySummaryWire | null;
  initialRequests?: TransfusionRequest[];
}) {
  const formId = useId();
  const [activeTab, setActiveTab] = useState<"units" | "requests">("units");
  const [units, setUnits] = useState<BloodUnitRecord[]>(() => {
    return initialInventory?.units && initialInventory.units.length > 0
      ? initialInventory.units
      : DEFAULT_UNITS;
  });
  const [requests, setRequests] = useState<TransfusionRequest[]>(() => {
    return initialRequests && initialRequests.length > 0
      ? initialRequests
      : DEFAULT_REQUESTS;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [filterGroup, setFilterGroup] = useState<string>("");
  const [filterComponent, setFilterComponent] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [addUnitModalOpen, setAddUnitModalOpen] = useState(false);
  const [addRequestModalOpen, setAddRequestModalOpen] = useState(false);

  // Add unit state
  const [bagId, setBagId] = useState("");
  const [unitGroup, setUnitGroup] = useState<BloodGroup>("O+");
  const [unitComponent, setUnitComponent] = useState<BloodComponent>("Packed Red Blood Cells (PRBC)");
  const [unitVolume, setUnitVolume] = useState("450");
  const [unitExpiry, setUnitExpiry] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 35);
    return d.toISOString().slice(0, 10);
  });
  const [unitStorage, setUnitStorage] = useState("Blood Bank Fridge 1 (Shelf A)");

  // Add request state
  const [reqPatient, setReqPatient] = useState("");
  const [reqEmr, setReqEmr] = useState("");
  const [reqGroup, setReqGroup] = useState<BloodGroup>("O+");
  const [reqUnits, setReqUnits] = useState("1");
  const [reqPriority, setReqPriority] = useState<"STAT Emergency" | "Urgent" | "Routine">("STAT Emergency");
  const [reqDoctor, setReqDoctor] = useState("Dr. Amina Bello");
  const [reqDept, setReqDept] = useState("Emergency & Trauma");

  // Stock tally per group
  const stockByGroup = useMemo(() => {
    const tally: Record<BloodGroup, number> = {
      "O+": 0,
      "O-": 0,
      "A+": 0,
      "A-": 0,
      "B+": 0,
      "B-": 0,
      "AB+": 0,
      "AB-": 0,
    };
    for (const u of units) {
      if (u.status === "available" || u.status === "reserved") {
        tally[u.bloodGroup] = (tally[u.bloodGroup] || 0) + 1;
      }
    }
    return tally;
  }, [units]);

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      if (filterGroup && u.bloodGroup !== filterGroup) return false;
      if (filterComponent && u.component !== filterComponent) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchBag = u.bagId.toLowerCase().includes(q);
        const matchLoc = u.storageLocation.toLowerCase().includes(q);
        if (!matchBag && !matchLoc) return false;
      }
      return true;
    });
  }, [units, filterGroup, filterComponent, searchQuery]);

  const totalAvailable = units.filter((u) => u.status === "available").length;
  const totalReserved = units.filter((u) => u.status === "reserved").length;

  const handleRegisterUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalBagId = bagId.trim() || `BLD-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      setIsSubmitting(true);
      const created = await apiFetch<BloodUnitRecord>("/blood-bank/units", {
        method: "POST",
        body: {
          bagId: finalBagId,
          bloodGroup: unitGroup,
          component: unitComponent,
          volumeMl: parseInt(unitVolume) || 450,
          collectionDate: new Date().toISOString().slice(0, 10),
          expiryDate: unitExpiry,
          storageLocation: unitStorage.trim() || "Blood Bank Main Fridge",
          screeningStatus: "Cleared",
        },
      });

      setUnits((prev) => [created, ...prev]);
      setAddUnitModalOpen(false);
      setBagId("");
    } catch {
      // Local fallback for offline/demo resilience
      const newUnit: BloodUnitRecord = {
        id: `bu-${Date.now()}`,
        bagId: finalBagId,
        bloodGroup: unitGroup,
        component: unitComponent,
        volumeMl: parseInt(unitVolume) || 450,
        collectionDate: new Date().toISOString().slice(0, 10),
        expiryDate: unitExpiry,
        storageLocation: unitStorage.trim() || "Blood Bank Main Fridge",
        screeningStatus: "Cleared",
        status: "available",
        donorCode: `DNR-${Math.floor(4000 + Math.random() * 500)}`,
      };

      setUnits((prev) => [newUnit, ...prev]);
      setAddUnitModalOpen(false);
      setBagId("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: TransfusionRequest = {
      id: `req-${Date.now()}`,
      patientName: reqPatient.trim(),
      emrId: reqEmr.trim() || "EMR/16/05/9999",
      bloodGroup: reqGroup,
      component: "Packed Red Blood Cells (PRBC)",
      unitsRequested: parseInt(reqUnits) || 1,
      priority: reqPriority,
      requestingDoctor: reqDoctor.trim(),
      department: reqDept.trim(),
      crossMatchStatus: "Cross-Matching",
      createdAt: new Date().toISOString(),
    };

    setRequests((prev) => [newReq, ...prev]);
    setAddRequestModalOpen(false);
    setReqPatient("");
    setReqEmr("");

    // Send to backend
    apiFetch<TransfusionRequest>("/blood-bank/requests", {
      method: "POST",
      body: {
        bloodGroup: reqGroup,
        component: "Packed Red Blood Cells (PRBC)",
        unitsRequested: parseInt(reqUnits) || 1,
        priority: reqPriority,
        reason: `${reqPriority} transfusion requested for ${reqPatient.trim()}`,
      },
    }).catch(() => {
      // Optimistic request remains
    });
  };

  const handleMarkTransfused = (unitId: string) => {
    setUnits((prev) =>
      prev.map((u) => (u.id === unitId ? { ...u, status: "transfused" } : u)),
    );

    apiFetch(`/blood-bank/units/${unitId}`, {
      method: "PATCH",
      body: { status: "transfused" },
    }).catch(() => {});
  };

  const handleIssueRequest = (requestId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, crossMatchStatus: "Issued" } : r)),
    );

    apiFetch(`/blood-bank/requests/${requestId}/issue`, {
      method: "POST",
      body: { unitIds: [] },
    }).catch(() => {});
  };

  return (
    <div className="space-y-8">
      {/* Visual ABO Blood Group Cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
            Live Inventory by ABO &amp; Rh Blood Group
          </span>
          <span className="text-xs text-ink-faint">
            Total Available: <strong className="text-ink">{totalAvailable} units</strong> • Reserved:{" "}
            <strong className="text-brand-700">{totalReserved} units</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {ALL_BLOOD_GROUPS.map((group) => {
            const count = stockByGroup[group];
            const isLow = count < 2;
            const isUniversalDonor = group === "O-";
            const isUniversalRecipient = group === "AB+";

            return (
              <div
                key={group}
                onClick={() => setFilterGroup(filterGroup === group ? "" : group)}
                className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border p-4 text-center transition-all ${
                  filterGroup === group
                    ? "border-danger-500 bg-danger-50/70 shadow-sm ring-2 ring-danger-500/20"
                    : isLow
                    ? "border-amber-200 bg-amber-50/30 hover:border-amber-400"
                    : "border-line bg-canvas hover:border-danger-300 hover:shadow-xs"
                }`}
              >
                <div className="flex size-9 items-center justify-center rounded-full bg-danger-100 text-danger-700">
                  <Droplet className="size-5 fill-current" />
                </div>
                <div className="mt-2 text-xl font-bold tracking-tight text-ink">{group}</div>
                <div className="text-xs font-semibold text-ink-soft">
                  {count} {count === 1 ? "unit" : "units"}
                </div>

                <div className="mt-1">
                  {isLow ? (
                    <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[0.625rem] font-medium text-amber-800">
                      Low Stock
                    </span>
                  ) : (
                    <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[0.625rem] font-medium text-emerald-800">
                      Adequate
                    </span>
                  )}
                </div>

                {isUniversalDonor && (
                  <span className="mt-1 text-[0.5625rem] font-medium uppercase text-danger-600">
                    Univ. Donor
                  </span>
                )}
                {isUniversalRecipient && (
                  <span className="mt-1 text-[0.5625rem] font-medium uppercase text-blue-600">
                    Univ. Recipient
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs and Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex rounded-xl border border-line bg-canvas p-1">
          <button
            type="button"
            onClick={() => setActiveTab("units")}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "units"
                ? "bg-ink text-canvas shadow-xs"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Blood Units Inventory ({units.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "requests"
                ? "bg-ink text-canvas shadow-xs"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Transfusion Requests ({requests.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddRequestModalOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-line-input bg-canvas px-4 text-xs font-medium text-ink hover:bg-canvas-alt"
          >
            New Cross-Match Request
          </button>
          <button
            type="button"
            onClick={() => setAddUnitModalOpen(true)}
            className={buttonClasses("primary", "sm")}
          >
            <Droplet className="size-4" />
            Receive blood unit
          </button>
        </div>
      </div>

      {/* Tab 1: Blood Units Inventory */}
      {activeTab === "units" && (
        <Panel>
          <PanelHeader
            title="Blood Bags & Component Stock"
            count={filteredUnits.length}
            description="All processed, screened, and stored blood units available for clinical use."
          />

          <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search bag ID, fridge..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none ring-0 placeholder:text-ink-faint"
              />

              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
              >
                <option value="">All Blood Groups</option>
                {ALL_BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>

              <select
                value={filterComponent}
                onChange={(e) => setFilterComponent(e.target.value)}
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
              >
                <option value="">All Components</option>
                <option value="Whole Blood">Whole Blood</option>
                <option value="Packed Red Blood Cells (PRBC)">Packed Red Cells (PRBC)</option>
                <option value="Fresh Frozen Plasma (FFP)">Fresh Frozen Plasma (FFP)</option>
                <option value="Platelets">Platelets</option>
              </select>

              {(filterGroup || filterComponent || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterGroup("");
                    setFilterComponent("");
                    setSearchQuery("");
                  }}
                  className={buttonClasses("ghost", "sm")}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Unit ID</Th>
                  <Th>Blood Group</Th>
                  <Th>Component</Th>
                  <Th>Volume</Th>
                  <Th>Storage Unit</Th>
                  <Th>Expiry Date</Th>
                  <Th>Screening</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {filteredUnits.map((unit) => (
                  <tr key={unit.id} className="hover:bg-canvas-alt/50 transition-colors">
                    <Td>
                      <div className="font-mono font-semibold text-ink">{unit.bagId}</div>
                      {unit.donorCode && (
                        <div className="text-[0.6875rem] text-ink-faint">{unit.donorCode}</div>
                      )}
                    </Td>
                    <Td>
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-danger-50 font-mono text-xs font-bold text-danger-700 border border-danger-200">
                        {unit.bloodGroup}
                      </span>
                    </Td>
                    <Td className="font-medium text-ink">{unit.component}</Td>
                    <Td className="font-mono text-ink-soft">{unit.volumeMl} mL</Td>
                    <Td className="text-ink-soft text-xs">{unit.storageLocation}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-ink-soft">
                      {unit.expiryDate}
                    </Td>
                    <Td>
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        <Check className="size-3 text-emerald-600" />
                        {unit.screeningStatus}
                      </span>
                    </Td>
                    <Td>
                      {unit.status === "available" && (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          Available
                        </span>
                      )}
                      {unit.status === "reserved" && (
                        <div className="space-y-0.5">
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            Reserved
                          </span>
                          {unit.reservedForPatient && (
                            <span className="block text-[0.625rem] text-ink-soft">
                              {unit.reservedForPatient}
                            </span>
                          )}
                        </div>
                      )}
                      {unit.status === "transfused" && (
                        <span className="rounded bg-canvas-alt px-2 py-0.5 text-xs text-ink-faint">
                          Transfused
                        </span>
                      )}
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      {unit.status === "reserved" ? (
                        <button
                          type="button"
                          onClick={() => handleMarkTransfused(unit.id)}
                          className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:bg-canvas-alt"
                        >
                          Issue / Transfuse
                        </button>
                      ) : unit.status === "available" ? (
                        <span className="text-xs text-ink-faint">Ready for match</span>
                      ) : (
                        <span className="text-xs text-ink-faint">—</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Tab 2: Transfusion & Cross-Match Requests */}
      {activeTab === "requests" && (
        <Panel>
          <PanelHeader
            title="Transfusion & Cross-Matching Requests"
            count={requests.length}
            description="Patient cross-match requests submitted from wards, surgical theatres, and emergency."
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Patient &amp; EMR ID</Th>
                  <Th>Blood Group Req.</Th>
                  <Th>Component &amp; Units</Th>
                  <Th>Priority</Th>
                  <Th>Department &amp; Doctor</Th>
                  <Th>Cross-Match Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-canvas-alt/50 transition-colors">
                    <Td>
                      <div className="font-semibold text-ink">{req.patientName}</div>
                      <div className="font-mono text-xs text-ink-soft">{req.emrId}</div>
                    </Td>
                    <Td>
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-danger-50 font-mono text-xs font-bold text-danger-700 border border-danger-200">
                        {req.bloodGroup}
                      </span>
                    </Td>
                    <Td>
                      <div className="font-medium text-ink">{req.unitsRequested} Unit(s)</div>
                      <div className="text-xs text-ink-soft">{req.component}</div>
                    </Td>
                    <Td>
                      {req.priority === "STAT Emergency" ? (
                        <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                          STAT Emergency
                        </span>
                      ) : req.priority === "Urgent" ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          Urgent
                        </span>
                      ) : (
                        <span className="rounded bg-canvas-alt px-2 py-0.5 text-xs font-medium text-ink-soft">
                          Routine
                        </span>
                      )}
                    </Td>
                    <Td>
                      <div className="font-medium text-ink">{req.department}</div>
                      <div className="text-xs text-ink-soft">{req.requestingDoctor}</div>
                    </Td>
                    <Td>
                      {req.crossMatchStatus === "Compatible (Ready)" ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          <Check className="size-3.5 text-emerald-600" />
                          Compatible (Ready)
                        </span>
                      ) : req.crossMatchStatus === "Issued" ? (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          Issued to Ward
                        </span>
                      ) : (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 animate-pulse">
                          Cross-Matching...
                        </span>
                      )}
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      {req.crossMatchStatus === "Compatible (Ready)" ? (
                        <button
                          type="button"
                          onClick={() => handleIssueRequest(req.id)}
                          className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-canvas hover:bg-brand-800"
                        >
                          Dispatch Units
                        </button>
                      ) : req.crossMatchStatus === "Cross-Matching" ? (
                        <span className="text-xs text-ink-faint">Testing serology</span>
                      ) : (
                        <span className="text-xs text-ink-faint">Complete</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {/* Modal 1: Register Blood Unit */}
      {addUnitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-canvas p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Register Received Blood Bag</h3>
                <p className="text-xs text-ink-soft">
                  Log newly collected or delivered blood units into the hospital blood bank inventory.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddUnitModalOpen(false)}
                className="rounded-full p-1 text-ink-faint hover:text-ink"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleRegisterUnit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Bag Barcode / ID</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BLD-2026-0901"
                    value={bagId}
                    onChange={(e) => setBagId(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm font-mono text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Blood Group &amp; Rh</label>
                  <select
                    value={unitGroup}
                    onChange={(e) => setUnitGroup(e.target.value as BloodGroup)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    {ALL_BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Blood Component</label>
                  <select
                    value={unitComponent}
                    onChange={(e) => setUnitComponent(e.target.value as BloodComponent)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    <option value="Whole Blood">Whole Blood</option>
                    <option value="Packed Red Blood Cells (PRBC)">Packed Red Cells (PRBC)</option>
                    <option value="Fresh Frozen Plasma (FFP)">Fresh Frozen Plasma (FFP)</option>
                    <option value="Platelets">Platelets</option>
                    <option value="Cryoprecipitate">Cryoprecipitate</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Volume (mL)</label>
                  <input
                    type="number"
                    required
                    value={unitVolume}
                    onChange={(e) => setUnitVolume(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={unitExpiry}
                    onChange={(e) => setUnitExpiry(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Storage Location</label>
                  <input
                    type="text"
                    required
                    value={unitStorage}
                    onChange={(e) => setUnitStorage(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setAddUnitModalOpen(false)}
                  className="rounded-full border border-line bg-canvas px-4 py-2 text-xs font-medium text-ink hover:bg-canvas-alt"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas hover:bg-brand-800"
                >
                  Confirm Unit Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Cross Match Request */}
      {addRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-canvas p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Request Blood Transfusion</h3>
                <p className="text-xs text-ink-soft">
                  Submit cross-matching and unit allocation request for an inpatient.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddRequestModalOpen(false)}
                className="rounded-full p-1 text-ink-faint hover:text-ink"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Patient Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fatima Garba"
                    value={reqPatient}
                    onChange={(e) => setReqPatient(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Patient EMR Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EMR/16/05/0122"
                    value={reqEmr}
                    onChange={(e) => setReqEmr(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm font-mono text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Blood Group</label>
                  <select
                    value={reqGroup}
                    onChange={(e) => setReqGroup(e.target.value as BloodGroup)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    {ALL_BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Units</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={reqUnits}
                    onChange={(e) => setReqUnits(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Priority</label>
                  <select
                    value={reqPriority}
                    onChange={(e) => setReqPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    <option value="STAT Emergency">STAT Emergency</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Routine">Routine</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Ordering Clinician</label>
                  <input
                    type="text"
                    required
                    value={reqDoctor}
                    onChange={(e) => setReqDoctor(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Ward / Department</label>
                  <input
                    type="text"
                    required
                    value={reqDept}
                    onChange={(e) => setReqDept(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setAddRequestModalOpen(false)}
                  className="rounded-full border border-line bg-canvas px-4 py-2 text-xs font-medium text-ink hover:bg-canvas-alt"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas hover:bg-brand-800"
                >
                  Order Transfusion Cross-Match
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
