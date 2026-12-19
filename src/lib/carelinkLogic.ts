import type {
  Appointment,
  BlockedDoctorSlot,
  LabStatus,
  QueueCategory,
  QueueToken,
  UserRole,
} from '../types/carelink';

/**
 * Pure CareLink business logic decoupled from React UI for fast unit testing.
 */

const QUEUE_PRIORITY_RANK: Record<QueueToken['priority'], number> = {
  emergency_triage: 0,
  priority: 1,
  normal: 2,
};

const CATEGORY_PREFIX: Record<QueueCategory, string> = {
  Reception: 'RC',
  Consultation: 'OP',
  Laboratory: 'LB',
  'Blood Collection': 'BC',
  Radiology: 'RD',
  Pharmacy: 'PH',
  Billing: 'BL',
  Discharge: 'DC',
};

/**
 * Prevents double-booking a doctor on the same date and time slot (ignoring cancelled appointments).
 */
export function hasSlotConflict(
  existingAppointments: Appointment[],
  hospitalId: string,
  doctorId: string,
  date: string,
  slot: string
): boolean {
  return existingAppointments.some(
    (appt) =>
      appt.hospitalId === hospitalId &&
      appt.doctorId === doctorId &&
      appt.date === date &&
      appt.slot === slot &&
      appt.status !== 'cancelled'
  );
}

/**
 * Generates a unique formatted queue token number scoped to category and existing count.
 */
export function generateQueueTokenNumber(category: QueueCategory, existingCount: number): string {
  const prefix = CATEGORY_PREFIX[category];
  const nextNumber = Math.max(101, 101 + existingCount);
  return `${prefix}-${nextNumber}`;
}

/**
 * Orders active queue tokens ensuring emergency triage always supersedes ordinary queues.
 */
export function sortQueueTokens(tokens: QueueToken[]): QueueToken[] {
  return [...tokens].sort((a, b) => {
    const statusWeight = (status: QueueToken['status']) => {
      if (status === 'in_service') return 0;
      if (status === 'called') return 1;
      if (status === 'approaching') return 2;
      if (status === 'waiting') return 3;
      if (status === 'registered') return 4;
      return 5;
    };
    const sw = statusWeight(a.status) - statusWeight(b.status);
    if (sw !== 0) return sw;
    const pw = QUEUE_PRIORITY_RANK[a.priority] - QUEUE_PRIORITY_RANK[b.priority];
    if (pw !== 0) return pw;
    return a.position - b.position;
  });
}

/**
 * Calculates estimated wait time from real active queue ahead of a given token.
 */
export function estimateQueueWait(
  allTokens: QueueToken[],
  targetTokenId: string
): { peopleAhead: number; estimatedMinutes: number; currentServingToken: string | null } {
  const target = allTokens.find((t) => t.id === targetTokenId);
  if (!target) {
    return { peopleAhead: 0, estimatedMinutes: 0, currentServingToken: null };
  }

  const sameQueue = sortQueueTokens(
    allTokens.filter(
      (t) =>
        t.hospitalId === target.hospitalId &&
        t.category === target.category &&
        t.serviceName === target.serviceName &&
        !['completed', 'cancelled', 'missed'].includes(t.status)
    )
  );

  const serving = sameQueue.find((t) => t.status === 'in_service' || t.status === 'called') ?? null;
  const targetIdx = sameQueue.findIndex((t) => t.id === targetTokenId);

  if (targetIdx <= 0 || ['in_service', 'called', 'completed', 'cancelled'].includes(target.status)) {
    return {
      peopleAhead: 0,
      estimatedMinutes: 0,
      currentServingToken: serving ? serving.tokenNumber : null,
    };
  }

  const aheadCount = targetIdx;
  const avgMins = Math.max(4, target.avgMinutesPerVisit || 8);
  return {
    peopleAhead: aheadCount,
    estimatedMinutes: aheadCount * avgMins,
    currentServingToken: serving ? serving.tokenNumber : null,
  };
}

/**
 * Evaluates whether a numeric laboratory result falls outside reference bounds.
 */
export function evaluateAbnormalFlag(
  valueStr: string | undefined,
  min: number | undefined,
  max: number | undefined
): boolean {
  if (!valueStr || min === undefined || max === undefined) return false;
  const numeric = Number.parseFloat(valueStr);
  if (!Number.isFinite(numeric)) return false;
  return numeric < min || numeric > max;
}

/**
 * Enforces the clinical safety rule that unverified lab reports can never be published directly.
 */
export function canPublishLabReport(role: UserRole, currentStatus: LabStatus): boolean {
  const isAuthorizedReviewer = role === 'lab_verifier' || role === 'super_admin';
  return isAuthorizedReviewer && currentStatus === 'pending_verification';
}

/**
 * Strictly filters tenant-scoped records so hospitals cannot access each other's private data.
 */
export function filterByTenant<T extends { hospitalId: string }>(
  records: T[],
  role: UserRole,
  activeHospitalId: string
): T[] {
  if (role === 'super_admin') return records;
  return records.filter((item) => item.hospitalId === activeHospitalId);
}

/**
 * Calculates Indian GST breakdown (5% healthcare ancillary / 0% exempt consultation option).
 */
export function computeInvoiceTotals(
  subtotal: number,
  category: 'Consultation' | 'Laboratory' | 'Facility' | 'Food' | 'Parking' | 'Accommodation' | 'Pharmacy'
): { subtotal: number; tax: number; total: number } {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  const taxRate =
    category === 'Consultation' || category === 'Laboratory'
      ? 0
      : category === 'Food' || category === 'Parking'
        ? 0.05
        : category === 'Accommodation'
          ? 0.12
          : 0.05;
  const tax = Math.round(cleanSubtotal * taxRate);
  return {
    subtotal: cleanSubtotal,
    tax,
    total: cleanSubtotal + tax,
  };
}

/**
 * Checks whether a user role is allowed to access a given portal workspace.
 */
export function isRoleAuthorizedForPortal(
  role: UserRole,
  portal: 'patient' | 'doctor' | 'consultant' | 'staff' | 'lab' | 'admin' | 'super_admin'
): boolean {
  if (role === 'super_admin') return true;
  switch (portal) {
    case 'patient':
      return role === 'patient';
    case 'doctor':
      return role === 'doctor';
    case 'consultant':
      return role === 'consultant';
    case 'staff':
      return ['nurse', 'receptionist', 'billing', 'facility_staff'].includes(role);
    case 'lab':
      return ['lab_tech', 'lab_verifier'].includes(role);
    case 'admin':
      return role === 'hospital_admin';
    case 'super_admin':
      return false;
    default:
      return false;
  }
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Checks whether a doctor has manually blocked a slot (recurring '*' or specific date).
 */
export function isSlotBlocked(
  blockedSlots: BlockedDoctorSlot[],
  hospitalId: string,
  doctorId: string,
  date: string,
  slot: string
): boolean {
  return blockedSlots.some(
    (b) =>
      b.hospitalId === hospitalId &&
      b.doctorId === doctorId &&
      (b.date === '*' || b.date === date) &&
      b.slot === slot
  );
}

/**
 * Calculates whole nights between two YYYY-MM-DD dates (clamped to >= 1 night).
 */
export function calculateStayNights(checkIn: string, checkOut: string): number {
  const start = Date.parse(checkIn);
  const end = Date.parse(checkOut);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
  const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(30, nights));
}

export const ACCOMMODATION_RATES: Record<string, number> = {
  'Hospital Guest Suite — Twin (₹2,800/night)': 2800,
  'Partner Residence — Caregiver Room (₹1,900/night)': 1900,
  'Private Recovery Family Suite (₹3,600/night)': 3600,
};

/**
 * Dynamically prices family accommodation based on room tier, nights, and 12% GST.
 */
export function computeAccommodationEstimate(
  roomType: string,
  checkIn: string,
  checkOut: string
): { nights: number; nightlyRate: number; subtotal: number; tax: number; total: number } {
  const nightlyRate = ACCOMMODATION_RATES[roomType] ?? 2800;
  const nights = calculateStayNights(checkIn, checkOut);
  const totals = computeInvoiceTotals(nightlyRate * nights, 'Accommodation');
  return { nights, nightlyRate, ...totals };
}

export type ParkingVehicleType = 'Two-Wheeler' | 'Car' | 'SUV / EV';

const PARKING_HOURLY_RATE: Record<ParkingVehicleType, number> = {
  'Two-Wheeler': 15,
  Car: 30,
  'SUV / EV': 45,
};

/**
 * Dynamically prices visitor parking based on vehicle category, duration, and 5% GST.
 */
export function computeParkingEstimate(
  vehicleType: ParkingVehicleType,
  hours: number
): { hourlyRate: number; hours: number; subtotal: number; tax: number; total: number } {
  const cleanHours = Math.max(1, Math.min(24, Math.round(hours)));
  const hourlyRate = PARKING_HOURLY_RATE[vehicleType];
  const totals = computeInvoiceTotals(hourlyRate * cleanHours, 'Parking');
  return { hourlyRate, hours: cleanHours, ...totals };
}

/**
 * Escapes CSV cell values safely and guards against spreadsheet formula injection.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * Generates RFC-4180 CSV content for admin exports.
 */
export function buildCsvContent(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}
