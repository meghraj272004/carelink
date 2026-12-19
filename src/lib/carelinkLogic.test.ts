import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  calculateStayNights,
  canPublishLabReport,
  computeAccommodationEstimate,
  computeInvoiceTotals,
  computeParkingEstimate,
  escapeCsvCell,
  estimateQueueWait,
  evaluateAbnormalFlag,
  filterByTenant,
  generateQueueTokenNumber,
  hasSlotConflict,
  isRoleAuthorizedForPortal,
  isSlotBlocked,
  sortQueueTokens,
} from './carelinkLogic';
import type { Appointment, BlockedDoctorSlot, QueueToken } from '../types/carelink';

test('hasSlotConflict prevents double booking on same doctor, date, and slot', () => {
  const existing: Appointment[] = [
    {
      id: 'a1',
      hospitalId: 'hosp-apex',
      branchId: 'br-1',
      patientUid: 'p1',
      patientName: 'Ananya Rao',
      patientMrn: 'MRN-1001',
      doctorId: 'doc-priya',
      doctorName: 'Dr. Priya Singh',
      department: 'Cardiology',
      date: '2026-12-20',
      slot: '10:30 AM',
      reason: 'Follow-up',
      fee: 1200,
      status: 'confirmed',
      paymentStatus: 'paid',
      tokenNumber: 'OP-101',
      createdAt: '2026-12-19',
    },
    {
      id: 'a2',
      hospitalId: 'hosp-apex',
      branchId: 'br-1',
      patientUid: 'p2',
      patientName: 'Vikram Patel',
      patientMrn: 'MRN-1002',
      doctorId: 'doc-priya',
      doctorName: 'Dr. Priya Singh',
      department: 'Cardiology',
      date: '2026-12-20',
      slot: '11:00 AM',
      reason: 'Checkup',
      fee: 1200,
      status: 'cancelled',
      paymentStatus: 'refunded',
      tokenNumber: 'OP-102',
      createdAt: '2026-12-19',
    },
  ];

  assert.equal(hasSlotConflict(existing, 'hosp-apex', 'doc-priya', '2026-12-20', '10:30 AM'), true);
  assert.equal(hasSlotConflict(existing, 'hosp-apex', 'doc-priya', '2026-12-20', '11:00 AM'), false);
  assert.equal(hasSlotConflict(existing, 'hosp-meridian', 'doc-priya', '2026-12-20', '10:30 AM'), false);
});

test('sortQueueTokens always prioritizes emergency triage ahead of ordinary waiting tokens', () => {
  const tokens: QueueToken[] = [
    {
      id: 't1',
      hospitalId: 'hosp-apex',
      patientUid: 'p1',
      patientName: 'Rohan Mehta',
      tokenNumber: 'OP-101',
      category: 'Consultation',
      serviceName: 'Dr. Priya Singh',
      department: 'Cardiology',
      status: 'waiting',
      priority: 'normal',
      position: 1,
      avgMinutesPerVisit: 10,
      updatedAt: 'now',
    },
    {
      id: 't2',
      hospitalId: 'hosp-apex',
      patientUid: 'p2',
      patientName: 'Kavita Verma',
      tokenNumber: 'OP-102',
      category: 'Consultation',
      serviceName: 'Dr. Priya Singh',
      department: 'Cardiology',
      status: 'waiting',
      priority: 'emergency_triage',
      position: 2,
      avgMinutesPerVisit: 10,
      updatedAt: 'now',
    },
  ];

  const sorted = sortQueueTokens(tokens);
  assert.equal(sorted[0].tokenNumber, 'OP-102');
});

test('estimateQueueWait computes people ahead and wait time accurately', () => {
  const base: QueueToken = {
    id: 't1',
    hospitalId: 'hosp-apex',
    patientUid: 'p1',
    patientName: 'A',
    tokenNumber: 'OP-101',
    category: 'Consultation',
    serviceName: 'Dr. Priya Singh',
    department: 'Cardiology',
    status: 'in_service',
    priority: 'normal',
    position: 1,
    avgMinutesPerVisit: 12,
    updatedAt: 'now',
  };
  const tokens: QueueToken[] = [
    base,
    { ...base, id: 't2', tokenNumber: 'OP-102', status: 'waiting', position: 2 },
    { ...base, id: 't3', tokenNumber: 'OP-103', status: 'waiting', position: 3 },
  ];

  const est = estimateQueueWait(tokens, 't3');
  assert.equal(est.currentServingToken, 'OP-101');
  assert.equal(est.peopleAhead, 2);
  assert.equal(est.estimatedMinutes, 24);
});

test('generateQueueTokenNumber formats category prefixes cleanly', () => {
  assert.equal(generateQueueTokenNumber('Laboratory', 4), 'LB-105');
  assert.equal(generateQueueTokenNumber('Consultation', 0), 'OP-101');
});

test('evaluateAbnormalFlag detects out-of-range numeric lab results', () => {
  assert.equal(evaluateAbnormalFlag('195', 70, 140), true);
  assert.equal(evaluateAbnormalFlag('98', 70, 140), false);
  assert.equal(evaluateAbnormalFlag('6.2', 12, 16), true);
  assert.equal(evaluateAbnormalFlag('Negative', 0, 1), false);
});

test('canPublishLabReport enforces verifier gate and blocks direct publishing', () => {
  assert.equal(canPublishLabReport('lab_tech', 'pending_verification'), false);
  assert.equal(canPublishLabReport('lab_verifier', 'processing'), false);
  assert.equal(canPublishLabReport('lab_verifier', 'pending_verification'), true);
  assert.equal(canPublishLabReport('super_admin', 'pending_verification'), true);
});

test('filterByTenant enforces strict multi-hospital data isolation', () => {
  const rows = [
    { id: '1', hospitalId: 'hosp-apex' },
    { id: '2', hospitalId: 'hosp-meridian' },
  ];
  assert.equal(filterByTenant(rows, 'hospital_admin', 'hosp-apex').length, 1);
  assert.equal(filterByTenant(rows, 'doctor', 'hosp-meridian')[0].id, '2');
  assert.equal(filterByTenant(rows, 'super_admin', 'hosp-apex').length, 2);
});

test('computeInvoiceTotals applies zero tax on clinical consultations and GST on services', () => {
  assert.deepEqual(computeInvoiceTotals(1200, 'Consultation'), { subtotal: 1200, tax: 0, total: 1200 });
  assert.deepEqual(computeInvoiceTotals(200, 'Food'), { subtotal: 200, tax: 10, total: 210 });
  assert.deepEqual(computeInvoiceTotals(2500, 'Accommodation'), { subtotal: 2500, tax: 300, total: 2800 });
});

test('isRoleAuthorizedForPortal prevents hospital roles from entering super admin', () => {
  assert.equal(isRoleAuthorizedForPortal('hospital_admin', 'super_admin'), false);
  assert.equal(isRoleAuthorizedForPortal('super_admin', 'admin'), true);
  assert.equal(isRoleAuthorizedForPortal('lab_tech', 'lab'), true);
  assert.equal(isRoleAuthorizedForPortal('patient', 'doctor'), false);
});

test('isSlotBlocked checks both recurring wildcard blocks and date-specific blocks', () => {
  const blocked: BlockedDoctorSlot[] = [
    { id: 'b1', hospitalId: 'hosp-apex', doctorId: 'doc-priya', date: '*', slot: '03:30 PM' },
    { id: 'b2', hospitalId: 'hosp-apex', doctorId: 'doc-priya', date: '2026-12-22', slot: '10:30 AM' },
  ];
  assert.equal(isSlotBlocked(blocked, 'hosp-apex', 'doc-priya', '2026-12-20', '03:30 PM'), true);
  assert.equal(isSlotBlocked(blocked, 'hosp-apex', 'doc-priya', '2026-12-22', '10:30 AM'), true);
  assert.equal(isSlotBlocked(blocked, 'hosp-apex', 'doc-priya', '2026-12-20', '10:30 AM'), false);
  assert.equal(isSlotBlocked(blocked, 'hosp-meridian', 'doc-priya', '2026-12-20', '03:30 PM'), false);
});

test('computeAccommodationEstimate and computeParkingEstimate compute GST accurately', () => {
  assert.equal(calculateStayNights('2026-12-22', '2026-12-25'), 3);
  assert.equal(calculateStayNights('2026-12-25', '2026-12-22'), 1);

  const stay = computeAccommodationEstimate(
    'Hospital Guest Suite — Twin (₹2,800/night)',
    '2026-12-22',
    '2026-12-24'
  );
  assert.deepEqual(stay, { nights: 2, nightlyRate: 2800, subtotal: 5600, tax: 672, total: 6272 });

  const park = computeParkingEstimate('SUV / EV', 4);
  assert.deepEqual(park, { hourlyRate: 45, hours: 4, subtotal: 180, tax: 9, total: 189 });
});

test('escapeCsvCell neutralizes formula injection and quotes RFC-4180 delimiters', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('Hello, "CareLink"'), '"Hello, ""CareLink"""');
  const csv = buildCsvContent(['Token', 'Note'], [['OP-101', 'Follow-up, routine']]);
  assert.equal(csv, 'Token,Note\r\nOP-101,"Follow-up, routine"');
});
