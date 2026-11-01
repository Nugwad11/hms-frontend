export interface GatewaySettingsWire {
  activeProvider: "Paystack" | "Moniepoint" | null;
  enabled: boolean;
}

export interface InvoiceOption {
  id: string;
  patientName: string;
  patientEmrId: string;
  balance: number;
  voidedAt: string | null;
}

export interface PaymentWire {
  id: string;
  invoiceNumber: string | null;
  allocations: Array<{ invoiceNumber: string; amount: number }>;
  patientEmrId: string;
  patientName: string;
  amount: number;
  method: string;
  reference: string | null;
  receivedAt: string;
  reversedAt: string | null;
}

export interface FeeItemWire {
  id: string;
  code: string;
  name: string;
  category:
    | "Lab"
    | "Procedure"
    | "Radiology"
    | "Drug"
    | "Consumable"
    | "Nursing"
    | "Misc";
  groupName: string | null;
  unitPrice: number;
  active: boolean;
  sortOrder: number;
  assignedTo?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItemWire {
  id: string;
  code: string;
  name: string;
  category: string | null;
  unit: string;
  unitCost: number;
  reorderLevel: number;
  active: boolean;
}

export interface InventoryStoreWire {
  id: string;
  code: string;
  name: string;
  location: string | null;
  active: boolean;
}

export interface InventorySupplierWire {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  active: boolean;
}

export interface StockLevelWire {
  itemId: string;
  storeId: string;
  item: { id: string; code: string; name: string; unit: string };
  store: { id: string; code: string; name: string };
  quantity: number;
  reorderLevel: number;
  low: boolean;
  updatedAt: string;
}

export interface StockMoveWire {
  id: string;
  itemId: string;
  storeId: string;
  item: { id: string; code: string; name: string; unit: string };
  store: { id: string; code: string; name: string };
  reason: string;
  quantity: number;
  balanceAfter: number | null;
  referenceType: string | null;
  referenceId: string | null;
  notes: string | null;
  occurredAt: string;
}
