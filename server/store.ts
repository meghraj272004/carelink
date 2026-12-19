import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONSULTATIONS,
  INITIAL_DOCTORS,
  INITIAL_FACILITY_BOOKINGS,
  INITIAL_FAMILY_MEMBERS,
  INITIAL_HOSPITALS,
  INITIAL_INVOICES,
  INITIAL_LAB_ORDERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_NURSING_TASKS,
  INITIAL_QUEUE_TOKENS,
  INITIAL_REFERRALS,
  INITIAL_SUPPORT_TICKETS,
} from '../src/data/seedData.ts';
import type { CareLinkStateSnapshot } from '../src/types/carelink.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'carelink-state.json');

export function createSeedState(): CareLinkStateSnapshot {
  return {
    hospitals: structuredClone(INITIAL_HOSPITALS),
    doctors: structuredClone(INITIAL_DOCTORS),
    appointments: structuredClone(INITIAL_APPOINTMENTS),
    queueTokens: structuredClone(INITIAL_QUEUE_TOKENS),
    consultations: structuredClone(INITIAL_CONSULTATIONS),
    referrals: structuredClone(INITIAL_REFERRALS),
    nursingTasks: structuredClone(INITIAL_NURSING_TASKS),
    labOrders: structuredClone(INITIAL_LAB_ORDERS),
    invoices: structuredClone(INITIAL_INVOICES),
    facilityBookings: structuredClone(INITIAL_FACILITY_BOOKINGS),
    familyMembers: structuredClone(INITIAL_FAMILY_MEMBERS),
    notifications: structuredClone(INITIAL_NOTIFICATIONS),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    tickets: structuredClone(INITIAL_SUPPORT_TICKETS),
    blockedSlots: [
      {
        id: 'blk-seed-1',
        hospitalId: 'hosp-apex',
        doctorId: 'doc-priya',
        date: '*',
        slot: '03:30 PM',
        reason: 'Ward rounds & inpatient reviews',
      },
    ],
    contactInquiries: [],
  };
}

let cachedState: CareLinkStateSnapshot | null = null;

export function loadState(): CareLinkStateSnapshot {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CareLinkStateSnapshot>;
      const seed = createSeedState();
      cachedState = { ...seed, ...parsed };
      return cachedState;
    }
  } catch (err) {
    console.warn('Could not read CareLink store, initializing fresh seed:', err instanceof Error ? err.message : String(err));
  }
  cachedState = createSeedState();
  saveState(cachedState);
  return cachedState;
}

export function saveState(state: CareLinkStateSnapshot): void {
  cachedState = state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist CareLink store:', err instanceof Error ? err.message : String(err));
  }
}

export function resetState(): CareLinkStateSnapshot {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function appendAuditLog(
  state: CareLinkStateSnapshot,
  entry: {
    hospitalId: string;
    actorName: string;
    actorRole: CareLinkStateSnapshot['auditLogs'][number]['actorRole'];
    action: string;
    resource: string;
  }
): void {
  state.auditLogs = [
    {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      ...entry,
      timestamp: new Date().toLocaleString('en-IN', { hour12: false }),
    },
    ...state.auditLogs,
  ].slice(0, 250);
}
