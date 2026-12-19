import dotenv from 'dotenv';
dotenv.config();

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  appendAuditLog,
  loadState,
  resetState,
  saveState,
} from './server/store.ts';
import {
  canPublishLabReport,
  computeAccommodationEstimate,
  computeInvoiceTotals,
  computeParkingEstimate,
  evaluateAbnormalFlag,
  generateQueueTokenNumber,
  hasSlotConflict,
  isSlotBlocked,
  type ParkingVehicleType,
} from './src/lib/carelinkLogic.ts';
import type {
  Appointment,
  Doctor,
  FacilityBooking,
  Hospital,
  LabStatus,
  QueueCategory,
  QueuePriority,
  QueueStatus,
  QueueToken,
  UserRole,
} from './src/types/carelink.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

// Shared Gemini SDK client (strictly server-side)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const userRoleSchema = z.enum([
  'patient',
  'doctor',
  'consultant',
  'nurse',
  'lab_tech',
  'lab_verifier',
  'receptionist',
  'billing',
  'facility_staff',
  'hospital_admin',
  'super_admin',
]);

const queueCategorySchema = z.enum([
  'Reception',
  'Consultation',
  'Laboratory',
  'Blood Collection',
  'Radiology',
  'Pharmacy',
  'Billing',
  'Discharge',
]);

const queuePrioritySchema = z.enum(['normal', 'priority', 'emergency_triage']);

const queueStatusSchema = z.enum([
  'registered',
  'waiting',
  'approaching',
  'called',
  'in_service',
  'completed',
  'cancelled',
  'missed',
]);

const labStatusSchema = z.enum([
  'requested',
  'awaiting_sample',
  'collected',
  'processing',
  'pending_verification',
  'approved',
  'rejected',
  'correction_requested',
]);

const actorSchema = z.object({
  actorName: z.string().min(1).max(120).optional(),
  actorRole: userRoleSchema.optional(),
});

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const state = loadState();
  res.json({
    status: 'ok',
    service: 'CareLink API',
    mode: isProduction ? 'production' : 'development',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    razorpayMode: process.env.RAZORPAY_TEST_SECRET ? 'test_signed' : 'demo_simulated',
    persistence: 'json_file_store',
    counts: {
      hospitals: state.hospitals.length,
      doctors: state.doctors.length,
      appointments: state.appointments.length,
      queueTokens: state.queueTokens.length,
      labOrders: state.labOrders.length,
      invoices: state.invoices.length,
    },
  });
});

// Hydrate complete CareLink demo workspace state
app.get('/api/state', (_req: Request, res: Response) => {
  res.json(loadState());
});

// Reset demo workspace back to seed data
app.post('/api/state/reset', (_req: Request, res: Response) => {
  const fresh = resetState();
  res.json(fresh);
});

// Public Contact & Onboarding Inquiry
const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  organization: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(1500),
});

app.post('/api/contact', (req: Request, res: Response) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email, and message (at least 10 characters).' });
    return;
  }
  const state = loadState();
  const id = `inq_${Date.now()}`;
  const inquiry = {
    id,
    name: parsed.data.name,
    email: parsed.data.email,
    organization: parsed.data.organization || '',
    message: parsed.data.message,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  state.contactInquiries = [inquiry, ...state.contactInquiries];
  state.tickets = [
    {
      id: `TKT-${Date.now().toString().slice(-4)}`,
      hospitalId: 'hosp-apex',
      hospitalName: inquiry.organization || 'Public Onboarding Inquiry',
      subject: `${inquiry.name}: ${inquiry.message.slice(0, 72)}`,
      category: 'Onboarding',
      status: 'open',
      createdAt: inquiry.createdAt,
    },
    ...state.tickets,
  ];
  saveState(state);
  res.status(201).json({ ok: true, inquiry });
});

// Book Appointment (server-side double-booking + blocked-slot validation)
const bookAppointmentSchema = z.object({
  hospitalId: z.string().min(1).max(128),
  branchId: z.string().min(1).max(128),
  doctorId: z.string().min(1).max(128),
  patientUid: z.string().min(1).max(128),
  patientName: z.string().trim().min(2).max(120),
  patientMrn: z.string().trim().min(2).max(64),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().trim().min(3).max(20),
  reason: z.string().trim().min(4).max(400),
  payMode: z.enum(['UPI', 'pay_at_hospital']),
});

app.post('/api/appointments', (req: Request, res: Response) => {
  const parsed = bookAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment details. Please check all required fields.' });
    return;
  }

  const state = loadState();
  const data = parsed.data;
  const doctor = state.doctors.find((d) => d.id === data.doctorId && d.hospitalId === data.hospitalId);
  if (!doctor) {
    res.status(404).json({ error: 'Selected doctor was not found for this hospital.' });
    return;
  }
  if (isSlotBlocked(state.blockedSlots, data.hospitalId, data.doctorId, data.date, data.slot)) {
    res.status(409).json({ error: 'This slot is blocked by the doctor. Please choose another available slot.' });
    return;
  }
  if (hasSlotConflict(state.appointments, data.hospitalId, data.doctorId, data.date, data.slot)) {
    res.status(409).json({ error: 'That time slot was just booked. Please select another available slot.' });
    return;
  }

  const tokenNumber = generateQueueTokenNumber(
    'Consultation',
    state.queueTokens.filter((t) => t.category === 'Consultation').length
  );
  const appointment: Appointment = {
    id: `appt-${Date.now()}`,
    hospitalId: data.hospitalId,
    branchId: data.branchId,
    patientUid: data.patientUid,
    patientName: data.patientName,
    patientMrn: data.patientMrn,
    doctorId: doctor.id,
    doctorName: doctor.name,
    department: doctor.department,
    date: data.date,
    slot: data.slot,
    reason: data.reason,
    fee: doctor.fee,
    status: 'confirmed',
    paymentStatus: data.payMode === 'UPI' ? 'paid' : 'pay_at_hospital',
    tokenNumber,
    createdAt: new Date().toISOString(),
  };
  state.appointments = [appointment, ...state.appointments];

  const token: QueueToken = {
    id: `tok-${Date.now()}`,
    hospitalId: data.hospitalId,
    patientUid: data.patientUid,
    patientName: data.patientName,
    tokenNumber,
    category: 'Consultation',
    serviceName: doctor.name,
    department: doctor.department,
    status: 'waiting',
    priority: 'normal',
    position: state.queueTokens.length + 1,
    avgMinutesPerVisit: doctor.consultationMinutes,
    updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
  state.queueTokens = [...state.queueTokens, token];

  const totals = computeInvoiceTotals(doctor.fee, 'Consultation');
  const invoice = {
    id: `INV-${Date.now().toString().slice(-6)}`,
    hospitalId: data.hospitalId,
    patientUid: data.patientUid,
    patientName: data.patientName,
    category: 'Consultation' as const,
    description: `${doctor.department} Consultation — ${doctor.name}`,
    ...totals,
    status: data.payMode === 'UPI' ? ('paid' as const) : ('pending' as const),
    paymentMethod: data.payMode === 'UPI' ? 'UPI (Demo)' : undefined,
    verificationMode: data.payMode === 'UPI' ? 'demo_test_mode' : undefined,
    issuedAt: new Date().toISOString().slice(0, 10),
  };
  state.invoices = [invoice, ...state.invoices];

  state.notifications = [
    {
      id: `not-${Date.now()}`,
      hospitalId: data.hospitalId,
      targetRole: 'patient',
      title: `Appointment Confirmed — ${tokenNumber}`,
      message: `${doctor.name} on ${data.date} at ${data.slot}.`,
      channel: 'In-App',
      read: false,
      timestamp: 'Just now',
    },
    ...state.notifications,
  ];

  appendAuditLog(state, {
    hospitalId: data.hospitalId,
    actorName: data.patientName,
    actorRole: 'patient',
    action: 'Booked appointment & generated token',
    resource: `${tokenNumber} (${doctor.name})`,
  });

  saveState(state);
  res.status(201).json({ ok: true, appointment, token, invoice, state });
});

// Cancel appointment (cascades to queue token)
app.patch('/api/appointments/:id/cancel', (req: Request, res: Response) => {
  const state = loadState();
  const appt = state.appointments.find((a) => a.id === req.params.id);
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  if (appt.status === 'completed' || appt.status === 'cancelled') {
    res.status(409).json({ error: `Cannot cancel an appointment that is already ${appt.status}.` });
    return;
  }
  appt.status = 'cancelled';
  state.queueTokens = state.queueTokens.map((t) =>
    t.hospitalId === appt.hospitalId && t.tokenNumber === appt.tokenNumber
      ? { ...t, status: 'cancelled', updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) }
      : t
  );
  state.notifications = [
    {
      id: `not-${Date.now()}`,
      hospitalId: appt.hospitalId,
      targetRole: 'patient',
      title: `Appointment Cancelled — ${appt.tokenNumber}`,
      message: `${appt.doctorName} on ${appt.date} at ${appt.slot} has been cancelled.`,
      channel: 'In-App',
      read: false,
      timestamp: 'Just now',
    },
    ...state.notifications,
  ];
  appendAuditLog(state, {
    hospitalId: appt.hospitalId,
    actorName: typeof req.body?.actorName === 'string' ? req.body.actorName : appt.patientName,
    actorRole: (req.body?.actorRole as UserRole) || 'patient',
    action: 'Cancelled appointment & queue token',
    resource: appt.tokenNumber,
  });
  saveState(state);
  res.json({ ok: true, state });
});

// Reschedule appointment with conflict + blocked-slot checks
const rescheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().trim().min(3).max(20),
}).merge(actorSchema);

app.patch('/api/appointments/:id/reschedule', (req: Request, res: Response) => {
  const parsed = rescheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid date and time slot.' });
    return;
  }
  const state = loadState();
  const appt = state.appointments.find((a) => a.id === req.params.id);
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  if (appt.status === 'completed' || appt.status === 'cancelled') {
    res.status(409).json({ error: `Cannot reschedule a ${appt.status} appointment.` });
    return;
  }
  const others = state.appointments.filter((a) => a.id !== appt.id);
  if (isSlotBlocked(state.blockedSlots, appt.hospitalId, appt.doctorId, parsed.data.date, parsed.data.slot)) {
    res.status(409).json({ error: 'Selected slot is blocked by the doctor.' });
    return;
  }
  if (hasSlotConflict(others, appt.hospitalId, appt.doctorId, parsed.data.date, parsed.data.slot)) {
    res.status(409).json({ error: 'Selected slot is already booked.' });
    return;
  }
  appt.date = parsed.data.date;
  appt.slot = parsed.data.slot;
  appt.status = 'rescheduled';
  state.notifications = [
    {
      id: `not-${Date.now()}`,
      hospitalId: appt.hospitalId,
      targetRole: 'patient',
      title: `Appointment Rescheduled — ${appt.tokenNumber}`,
      message: `${appt.doctorName} moved to ${appt.date} at ${appt.slot}.`,
      channel: 'In-App',
      read: false,
      timestamp: 'Just now',
    },
    ...state.notifications,
  ];
  appendAuditLog(state, {
    hospitalId: appt.hospitalId,
    actorName: parsed.data.actorName || appt.patientName,
    actorRole: parsed.data.actorRole || 'patient',
    action: 'Rescheduled appointment',
    resource: `${appt.tokenNumber} → ${appt.date} ${appt.slot}`,
  });
  saveState(state);
  res.json({ ok: true, state });
});

// Walk-in queue token registration
const walkInSchema = z.object({
  hospitalId: z.string().min(1).max(128),
  patientName: z.string().trim().min(2).max(120),
  category: queueCategorySchema,
  priority: queuePrioritySchema,
}).merge(actorSchema);

app.post('/api/queue/walkin', (req: Request, res: Response) => {
  const parsed = walkInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide patient name, category, and priority.' });
    return;
  }
  const state = loadState();
  const tokenNumber = generateQueueTokenNumber(
    parsed.data.category as QueueCategory,
    state.queueTokens.filter((t) => t.category === parsed.data.category).length
  );
  const newToken: QueueToken = {
    id: `tok-${Date.now()}`,
    hospitalId: parsed.data.hospitalId,
    patientUid: `walkin-${Date.now()}`,
    patientName: parsed.data.patientName,
    tokenNumber,
    category: parsed.data.category as QueueCategory,
    serviceName: `${parsed.data.category} Desk`,
    department: parsed.data.category,
    status: 'waiting',
    priority: parsed.data.priority as QueuePriority,
    position: state.queueTokens.length + 1,
    avgMinutesPerVisit: parsed.data.priority === 'emergency_triage' ? 4 : 8,
    updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
  state.queueTokens = [...state.queueTokens, newToken];
  appendAuditLog(state, {
    hospitalId: parsed.data.hospitalId,
    actorName: parsed.data.actorName || 'Front Desk',
    actorRole: parsed.data.actorRole || 'receptionist',
    action: 'Registered walk-in token',
    resource: `${tokenNumber} (${parsed.data.priority})`,
  });
  saveState(state);
  res.status(201).json({ ok: true, token: newToken, state });
});

// Update queue token (status, category transfer, delayNote, paused)
const queuePatchSchema = z.object({
  status: queueStatusSchema.optional(),
  category: queueCategorySchema.optional(),
  serviceName: z.string().trim().max(120).optional(),
  delayNote: z.string().trim().max(240).optional(),
  paused: z.boolean().optional(),
}).merge(actorSchema);

app.patch('/api/queue/:id', (req: Request, res: Response) => {
  const parsed = queuePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid queue token update.' });
    return;
  }
  const state = loadState();
  const token = state.queueTokens.find((t) => t.id === req.params.id);
  if (!token) {
    res.status(404).json({ error: 'Queue token not found.' });
    return;
  }
  if (parsed.data.status) token.status = parsed.data.status as QueueStatus;
  if (parsed.data.category) {
    token.category = parsed.data.category as QueueCategory;
    token.department = parsed.data.category;
    token.serviceName = parsed.data.serviceName || `${parsed.data.category} Desk`;
  }
  if (parsed.data.delayNote !== undefined) token.delayNote = parsed.data.delayNote;
  if (parsed.data.paused !== undefined) token.paused = parsed.data.paused;
  token.updatedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  if (parsed.data.status === 'called') {
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        hospitalId: token.hospitalId,
        targetRole: 'patient',
        title: `Token Called — ${token.tokenNumber}`,
        message: `Please proceed to ${token.serviceName} (${token.category}).`,
        channel: 'In-App',
        read: false,
        timestamp: 'Just now',
      },
      ...state.notifications,
    ];
  }

  appendAuditLog(state, {
    hospitalId: token.hospitalId,
    actorName: parsed.data.actorName || 'Hospital Staff',
    actorRole: parsed.data.actorRole || 'receptionist',
    action: `Queue token updated (${parsed.data.status || parsed.data.category || 'note'})`,
    resource: token.tokenNumber,
  });
  saveState(state);
  res.json({ ok: true, token, state });
});

// Consultation + optional lab order + optional referral
const consultationSchema = z.object({
  hospitalId: z.string().min(1).max(128),
  patientUid: z.string().min(1).max(128).optional(),
  patientName: z.string().trim().min(2).max(120),
  patientMrn: z.string().trim().min(2).max(64),
  doctorName: z.string().trim().min(2).max(120),
  department: z.string().trim().min(2).max(100),
  symptoms: z.string().trim().max(500),
  findings: z.string().trim().max(500),
  diagnosis: z.string().trim().min(2).max(240),
  prescription: z.array(z.string().trim().max(240)).max(20),
  followUpDate: z.string().optional(),
  labTestName: z.string().trim().max(140).optional(),
  referralReason: z.string().trim().max(300).optional(),
  referralConsultant: z.string().trim().max(120).optional(),
  referralDepartment: z.string().trim().max(100).optional(),
});

app.post('/api/consultations', (req: Request, res: Response) => {
  const parsed = consultationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete the required diagnosis and patient fields.' });
    return;
  }
  const state = loadState();
  const d = parsed.data;
  const note = {
    id: `con-${Date.now()}`,
    hospitalId: d.hospitalId,
    patientName: d.patientName,
    patientMrn: d.patientMrn,
    doctorName: d.doctorName,
    department: d.department,
    date: new Date().toISOString().slice(0, 10),
    symptoms: d.symptoms || 'Reviewed during outpatient visit',
    findings: d.findings || 'Vitals within normal outpatient baseline',
    diagnosis: d.diagnosis,
    prescription: d.prescription,
    followUpDate: d.followUpDate,
  };
  state.consultations = [note, ...state.consultations];

  const matchedAppt = state.appointments.find((a) => a.patientMrn === d.patientMrn || a.patientName === d.patientName);
  const patientUid = d.patientUid || matchedAppt?.patientUid || 'demo-patient-1';

  if (d.labTestName) {
    state.labOrders = [
      {
        id: `lab-${Date.now()}`,
        hospitalId: d.hospitalId,
        patientUid,
        patientName: d.patientName,
        patientMrn: d.patientMrn,
        orderedBy: d.doctorName,
        testName: d.labTestName,
        category: 'Diagnostics',
        sampleId: `SMP-${d.hospitalId.slice(5, 8).toUpperCase()}-${Math.floor(9100 + Math.random() * 899)}`,
        status: 'awaiting_sample',
        version: 1,
        updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
      ...state.labOrders,
    ];
  }

  if (d.referralReason) {
    state.referrals = [
      {
        id: `ref-${Date.now()}`,
        hospitalId: d.hospitalId,
        patientName: d.patientName,
        patientMrn: d.patientMrn,
        fromDoctor: d.doctorName,
        toConsultant: d.referralConsultant || 'Dr. Arvind Menon',
        department: d.referralDepartment || 'Interventional Cardiology',
        reason: d.referralReason,
        notes: d.findings,
        status: 'incoming',
        date: new Date().toISOString().slice(0, 10),
      },
      ...state.referrals,
    ];
  }

  state.notifications = [
    {
      id: `not-${Date.now()}`,
      hospitalId: d.hospitalId,
      targetRole: 'patient',
      title: `Prescription Ready — ${d.doctorName}`,
      message: `Consultation notes for ${d.patientName} are now available under Medical Records.`,
      channel: 'In-App',
      read: false,
      timestamp: 'Just now',
    },
    ...state.notifications,
  ];

  appendAuditLog(state, {
    hospitalId: d.hospitalId,
    actorName: d.doctorName,
    actorRole: 'doctor',
    action: 'Finalized consultation & prescription',
    resource: `${d.patientName} (${d.patientMrn})`,
  });
  saveState(state);
  res.status(201).json({ ok: true, consultation: note, state });
});

// Update specialist referral
const referralPatchSchema = z.object({
  status: z.enum(['incoming', 'accepted', 'rejected', 'completed']),
  recommendation: z.string().trim().max(500).optional(),
}).merge(actorSchema);

app.patch('/api/referrals/:id', (req: Request, res: Response) => {
  const parsed = referralPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid referral update.' });
    return;
  }
  const state = loadState();
  const ref = state.referrals.find((r) => r.id === req.params.id);
  if (!ref) {
    res.status(404).json({ error: 'Referral not found.' });
    return;
  }
  ref.status = parsed.data.status;
  if (parsed.data.recommendation !== undefined) ref.recommendation = parsed.data.recommendation;
  appendAuditLog(state, {
    hospitalId: ref.hospitalId,
    actorName: parsed.data.actorName || ref.toConsultant,
    actorRole: parsed.data.actorRole || 'consultant',
    action: `Referral marked ${ref.status}`,
    resource: `${ref.patientName} (${ref.patientMrn})`,
  });
  saveState(state);
  res.json({ ok: true, referral: ref, state });
});

// Update lab order with clinical safety gate enforcement
const labPatchSchema = z.object({
  status: labStatusSchema.optional(),
  resultValue: z.string().trim().max(120).optional(),
  reviewerName: z.string().trim().max(120).optional(),
  reviewNotes: z.string().trim().max(400).optional(),
  version: z.number().int().min(1).optional(),
}).merge(actorSchema);

app.patch('/api/labs/:id', (req: Request, res: Response) => {
  const parsed = labPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lab order update.' });
    return;
  }
  const state = loadState();
  const lab = state.labOrders.find((l) => l.id === req.params.id);
  if (!lab) {
    res.status(404).json({ error: 'Lab order not found.' });
    return;
  }
  const role: UserRole = parsed.data.actorRole || 'lab_tech';
  const targetStatus = parsed.data.status as LabStatus | undefined;

  // Enforce verifier safety gate strictly on the server
  if (targetStatus === 'approved' && !canPublishLabReport(role, lab.status)) {
    res.status(403).json({
      error: 'Only an authorized Lab Report Verifier or Super Admin can approve reports from pending verification.',
    });
    return;
  }

  if (parsed.data.resultValue !== undefined) {
    lab.resultValue = parsed.data.resultValue;
    lab.isAbnormal = evaluateAbnormalFlag(parsed.data.resultValue, lab.numericMin, lab.numericMax);
  }
  if (targetStatus) lab.status = targetStatus;
  if (parsed.data.reviewerName !== undefined) lab.reviewerName = parsed.data.reviewerName;
  if (parsed.data.reviewNotes !== undefined) lab.reviewNotes = parsed.data.reviewNotes;
  if (parsed.data.version !== undefined) lab.version = parsed.data.version;
  lab.updatedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  if (targetStatus === 'approved') {
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        hospitalId: lab.hospitalId,
        targetRole: 'patient',
        title: `Verified Lab Report Published — ${lab.testName}`,
        message: `Sample ${lab.sampleId} has been signed off by ${lab.reviewerName || 'Lab Verifier'}.`,
        channel: 'In-App',
        read: false,
        timestamp: 'Just now',
      },
      ...state.notifications,
    ];
  } else if (targetStatus === 'pending_verification') {
    state.notifications = [
      {
        id: `not-${Date.now()}`,
        hospitalId: lab.hospitalId,
        targetRole: 'lab_verifier',
        title: `Report Ready for Sign-Off — ${lab.sampleId}`,
        message: `${lab.testName} for ${lab.patientName} is awaiting clinical verification.${lab.isAbnormal ? ' (Abnormal flag raised)' : ''}`,
        channel: 'In-App',
        read: false,
        timestamp: 'Just now',
      },
      ...state.notifications,
    ];
  }

  appendAuditLog(state, {
    hospitalId: lab.hospitalId,
    actorName: parsed.data.actorName || 'Lab Staff',
    actorRole: role,
    action: `Lab order updated: ${targetStatus || 'result entry'}`,
    resource: `${lab.sampleId} (${lab.testName})`,
  });
  saveState(state);
  res.json({ ok: true, labOrder: lab, state });
});

// Create Facility Booking (auto-computes parking / accommodation pricing + creates invoice)
const facilityCreateSchema = z.object({
  hospitalId: z.string().min(1).max(128),
  patientUid: z.string().min(1).max(128),
  patientName: z.string().trim().min(2).max(120),
  facilityType: z.enum(['wheelchair', 'food', 'parking', 'accommodation', 'charging']),
  title: z.string().trim().min(2).max(180),
  details: z.string().trim().min(2).max(320),
  amount: z.number().min(0).max(500000),
  status: z.enum(['pending_confirmation', 'assigned', 'confirmed', 'in_progress', 'completed', 'cancelled']),
  passCode: z.string().max(32).optional(),
  vehicleType: z.enum(['Two-Wheeler', 'Car', 'SUV / EV']).optional(),
  parkingHours: z.number().int().min(1).max(24).optional(),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
});

app.post('/api/facilities', (req: Request, res: Response) => {
  const parsed = facilityCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid facility request details.' });
    return;
  }
  const state = loadState();
  const d = parsed.data;
  let subtotal = d.amount;
  let tax = 0;
  let total = d.amount;

  if (d.facilityType === 'parking' && d.vehicleType && d.parkingHours) {
    const est = computeParkingEstimate(d.vehicleType as ParkingVehicleType, d.parkingHours);
    subtotal = est.subtotal;
    tax = est.tax;
    total = est.total;
  } else if (d.facilityType === 'accommodation' && d.checkIn && d.checkOut) {
    const est = computeAccommodationEstimate(d.title, d.checkIn, d.checkOut);
    subtotal = est.subtotal;
    tax = est.tax;
    total = est.total;
  } else if (d.facilityType === 'food' && d.amount > 0) {
    const est = computeInvoiceTotals(d.amount, 'Food');
    subtotal = est.subtotal;
    tax = est.tax;
    total = est.total;
  }

  const booking: FacilityBooking = {
    id: `fac-${Date.now()}`,
    hospitalId: d.hospitalId,
    patientUid: d.patientUid,
    patientName: d.patientName,
    facilityType: d.facilityType,
    title: d.title,
    details: d.details,
    amount: total,
    status: d.status,
    passCode: d.passCode,
    createdAt: new Date().toLocaleString('en-IN', { hour12: true }),
  };
  state.facilityBookings = [booking, ...state.facilityBookings];

  if (total > 0) {
    const categoryMap = {
      food: 'Food',
      parking: 'Parking',
      accommodation: 'Accommodation',
      wheelchair: 'Facility',
      charging: 'Facility',
    } as const;
    state.invoices = [
      {
        id: `INV-${Date.now().toString().slice(-6)}`,
        hospitalId: d.hospitalId,
        patientUid: d.patientUid,
        patientName: d.patientName,
        category: categoryMap[d.facilityType],
        description: `${d.title} — ${d.details.slice(0, 80)}`,
        subtotal,
        tax,
        total,
        status: 'pending',
        issuedAt: new Date().toISOString().slice(0, 10),
      },
      ...state.invoices,
    ];
  }

  state.notifications = [
    {
      id: `not-${Date.now()}`,
      hospitalId: d.hospitalId,
      targetRole: 'patient',
      title: `Facility Request Logged — ${d.facilityType}`,
      message: `${d.title} (${d.status.replace(/_/g, ' ')}).`,
      channel: 'In-App',
      read: false,
      timestamp: 'Just now',
    },
    ...state.notifications,
  ];

  appendAuditLog(state, {
    hospitalId: d.hospitalId,
    actorName: d.patientName,
    actorRole: 'patient',
    action: `Requested facility: ${d.facilityType}`,
    resource: d.title,
  });
  saveState(state);
  res.status(201).json({ ok: true, booking, state });
});

app.patch('/api/facilities/:id', (req: Request, res: Response) => {
  const schema = z.object({
    status: z.enum(['pending_confirmation', 'assigned', 'confirmed', 'in_progress', 'completed', 'cancelled']),
    assignedStaff: z.string().trim().max(120).optional(),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid facility update.' });
    return;
  }
  const state = loadState();
  const booking = state.facilityBookings.find((f) => f.id === req.params.id);
  if (!booking) {
    res.status(404).json({ error: 'Facility booking not found.' });
    return;
  }
  booking.status = parsed.data.status;
  if (parsed.data.assignedStaff) booking.assignedStaff = parsed.data.assignedStaff;
  appendAuditLog(state, {
    hospitalId: booking.hospitalId,
    actorName: parsed.data.actorName || 'Facility Desk',
    actorRole: parsed.data.actorRole || 'facility_staff',
    action: `Facility status changed to ${booking.status}`,
    resource: booking.title,
  });
  saveState(state);
  res.json({ ok: true, booking, state });
});

// Family member creation
app.post('/api/family', (req: Request, res: Response) => {
  const schema = z.object({
    ownerUid: z.string().min(1).max(128),
    name: z.string().trim().min(2).max(120),
    relationship: z.enum(['Self', 'Spouse', 'Parent', 'Child', 'Guardian']),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    gender: z.enum(['female', 'male', 'other']),
    bloodGroup: z.string().trim().min(1).max(8),
    allergies: z.string().trim().max(240),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required family member details.' });
    return;
  }
  const state = loadState();
  const member = {
    id: `fam-${Date.now()}`,
    ownerUid: parsed.data.ownerUid,
    mrn: `CL-APX-${Math.floor(4900 + Math.random() * 999)}`,
    name: parsed.data.name,
    relationship: parsed.data.relationship,
    dob: parsed.data.dob,
    gender: parsed.data.gender,
    bloodGroup: parsed.data.bloodGroup,
    allergies: parsed.data.allergies || 'None reported',
  };
  state.familyMembers = [...state.familyMembers, member];
  saveState(state);
  res.status(201).json({ ok: true, member, state });
});

// Nursing tasks (status + vitals recording)
app.patch('/api/nursing/:id', (req: Request, res: Response) => {
  const schema = z.object({
    status: z.enum(['pending', 'in_progress', 'completed']),
    vitals: z.string().trim().max(240).optional(),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid nursing update.' });
    return;
  }
  const state = loadState();
  const task = state.nursingTasks.find((n) => n.id === req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Nursing task not found.' });
    return;
  }
  task.status = parsed.data.status;
  if (parsed.data.vitals) task.vitals = parsed.data.vitals;
  appendAuditLog(state, {
    hospitalId: task.hospitalId,
    actorName: parsed.data.actorName || 'Nursing Staff',
    actorRole: parsed.data.actorRole || 'nurse',
    action: `Updated ward task (${task.status})`,
    resource: `${task.patientName} — ${task.ward} Bed ${task.bed}`,
  });
  saveState(state);
  res.json({ ok: true, task, state });
});

// Invoice actions (refund request, offline payment, refund approval)
app.post('/api/invoices/:id/refund-request', (req: Request, res: Response) => {
  const state = loadState();
  const inv = state.invoices.find((i) => i.id === req.params.id);
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  inv.status = 'refund_requested';
  appendAuditLog(state, {
    hospitalId: inv.hospitalId,
    actorName: inv.patientName,
    actorRole: 'patient',
    action: 'Requested refund',
    resource: inv.id,
  });
  saveState(state);
  res.json({ ok: true, invoice: inv, state });
});

app.post('/api/invoices/:id/mark-paid-offline', (req: Request, res: Response) => {
  const state = loadState();
  const inv = state.invoices.find((i) => i.id === req.params.id);
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  inv.status = 'paid';
  inv.paymentMethod = 'Offline Desk';
  inv.verificationMode = 'offline_counter';
  appendAuditLog(state, {
    hospitalId: inv.hospitalId,
    actorName: typeof req.body?.actorName === 'string' ? req.body.actorName : 'Billing Desk',
    actorRole: 'billing',
    action: 'Recorded offline payment',
    resource: inv.id,
  });
  saveState(state);
  res.json({ ok: true, invoice: inv, state });
});

app.post('/api/invoices/:id/refund', (req: Request, res: Response) => {
  const state = loadState();
  const inv = state.invoices.find((i) => i.id === req.params.id);
  if (!inv) {
    res.status(404).json({ error: 'Invoice not found.' });
    return;
  }
  inv.status = 'refunded';
  appendAuditLog(state, {
    hospitalId: inv.hospitalId,
    actorName: typeof req.body?.actorName === 'string' ? req.body.actorName : 'Billing Desk',
    actorRole: 'billing',
    action: 'Approved refund',
    resource: inv.id,
  });
  saveState(state);
  res.json({ ok: true, invoice: inv, state });
});

// Mark notification read
app.patch('/api/notifications/:id/read', (req: Request, res: Response) => {
  const state = loadState();
  const note = state.notifications.find((n) => n.id === req.params.id);
  if (!note) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  note.read = true;
  saveState(state);
  res.json({ ok: true, state });
});

// Toggle doctor blocked slot
app.post('/api/blocked-slots/toggle', (req: Request, res: Response) => {
  const schema = z.object({
    hospitalId: z.string().min(1).max(128),
    doctorId: z.string().min(1).max(128),
    date: z.string().min(1).max(20),
    slot: z.string().min(3).max(20),
    reason: z.string().max(160).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid blocked slot payload.' });
    return;
  }
  const state = loadState();
  const d = parsed.data;
  const idx = state.blockedSlots.findIndex(
    (b) => b.hospitalId === d.hospitalId && b.doctorId === d.doctorId && b.date === d.date && b.slot === d.slot
  );
  if (idx >= 0) {
    state.blockedSlots.splice(idx, 1);
  } else {
    state.blockedSlots.push({
      id: `blk-${Date.now()}`,
      hospitalId: d.hospitalId,
      doctorId: d.doctorId,
      date: d.date,
      slot: d.slot,
      reason: d.reason || 'Doctor unavailable',
    });
  }
  saveState(state);
  res.json({ ok: true, state });
});

// Admin: add branch to hospital
app.post('/api/hospitals/:id/branches', (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    address: z.string().trim().min(4).max(220),
    phone: z.string().trim().min(6).max(32),
    hours: z.string().trim().min(3).max(80),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all branch fields.' });
    return;
  }
  const state = loadState();
  const hosp = state.hospitals.find((h) => h.id === req.params.id);
  if (!hosp) {
    res.status(404).json({ error: 'Hospital not found.' });
    return;
  }
  const branch = {
    id: `br-${Date.now()}`,
    name: parsed.data.name,
    address: parsed.data.address,
    phone: parsed.data.phone,
    hours: parsed.data.hours,
  };
  hosp.branches.push(branch);
  appendAuditLog(state, {
    hospitalId: hosp.id,
    actorName: parsed.data.actorName || 'Hospital Admin',
    actorRole: parsed.data.actorRole || 'hospital_admin',
    action: 'Added hospital branch',
    resource: branch.name,
  });
  saveState(state);
  res.status(201).json({ ok: true, branch, state });
});

// Admin: add doctor
app.post('/api/doctors', (req: Request, res: Response) => {
  const schema = z.object({
    hospitalId: z.string().min(1).max(128),
    branchId: z.string().min(1).max(128),
    name: z.string().trim().min(3).max(120),
    title: z.string().trim().min(2).max(100),
    department: z.string().trim().min(2).max(80),
    specialization: z.string().trim().min(2).max(100),
    experienceYears: z.number().int().min(1).max(60),
    fee: z.number().min(100).max(50000),
    bio: z.string().trim().max(300).optional(),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid doctor details.' });
    return;
  }
  const state = loadState();
  const hosp = state.hospitals.find((h) => h.id === parsed.data.hospitalId);
  if (!hosp) {
    res.status(404).json({ error: 'Hospital tenant not found.' });
    return;
  }
  const doctor: Doctor = {
    id: `doc-${Date.now()}`,
    hospitalId: parsed.data.hospitalId,
    branchId: parsed.data.branchId,
    name: parsed.data.name,
    title: parsed.data.title,
    department: parsed.data.department,
    specialization: parsed.data.specialization,
    experienceYears: parsed.data.experienceYears,
    fee: parsed.data.fee,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'],
    consultationMinutes: 15,
    rating: 4.8,
    bio: parsed.data.bio || `${parsed.data.title} specializing in ${parsed.data.specialization}.`,
  };
  state.doctors = [...state.doctors, doctor];
  hosp.availableDoctors = state.doctors.filter((doc) => doc.hospitalId === hosp.id).length;
  if (!hosp.specializations.includes(doctor.department)) {
    hosp.specializations.push(doctor.department);
  }
  appendAuditLog(state, {
    hospitalId: hosp.id,
    actorName: parsed.data.actorName || 'Hospital Admin',
    actorRole: parsed.data.actorRole || 'hospital_admin',
    action: 'Onboarded clinician',
    resource: `${doctor.name} (${doctor.department})`,
  });
  saveState(state);
  res.status(201).json({ ok: true, doctor, state });
});

// Super Admin: register hospital tenant & update status
app.post('/api/hospitals', (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(3).max(160),
    city: z.string().trim().min(2).max(80),
    address: z.string().trim().min(5).max(240),
    phone: z.string().trim().min(6).max(32),
    email: z.string().trim().email().max(160),
    subscriptionPlan: z.enum(['Starter', 'Growth', 'Enterprise']),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all hospital registration fields.' });
    return;
  }
  const state = loadState();
  const id = `hosp-${Date.now()}`;
  const hospital: Hospital = {
    id,
    name: parsed.data.name,
    city: parsed.data.city,
    location: `${parsed.data.city}, India`,
    address: parsed.data.address,
    phone: parsed.data.phone,
    email: parsed.data.email,
    imageUrl: '/src/assets/images/hospital_apex_metro_1797668989363.jpg',
    hours: '24/7 Emergency · OPD 8:00 AM – 8:00 PM',
    specializations: ['Cardiology', 'General Medicine', 'Diagnostics'],
    facilities: ['Wheelchair', 'Parking', 'Cafeteria'],
    minFee: 600,
    maxFee: 1800,
    availableDoctors: 0,
    bedOccupancy: 64,
    rating: 4.5,
    verificationStatus: 'pending',
    subscriptionPlan: parsed.data.subscriptionPlan,
    monthlyRevenue: 0,
    branches: [
      {
        id: `br-${Date.now()}`,
        name: `${parsed.data.city} Main Campus`,
        address: parsed.data.address,
        phone: parsed.data.phone,
        hours: '24/7',
      },
    ],
    isDemo: true,
  };
  state.hospitals = [...state.hospitals, hospital];
  appendAuditLog(state, {
    hospitalId: id,
    actorName: parsed.data.actorName || 'Platform Super Admin',
    actorRole: 'super_admin',
    action: 'Registered new hospital tenant',
    resource: hospital.name,
  });
  saveState(state);
  res.status(201).json({ ok: true, hospital, state });
});

app.patch('/api/hospitals/:id/status', (req: Request, res: Response) => {
  const schema = z.object({
    verificationStatus: z.enum(['verified', 'pending', 'suspended']),
  }).merge(actorSchema);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid hospital status.' });
    return;
  }
  const state = loadState();
  const hosp = state.hospitals.find((h) => h.id === req.params.id);
  if (!hosp) {
    res.status(404).json({ error: 'Hospital not found.' });
    return;
  }
  hosp.verificationStatus = parsed.data.verificationStatus;
  appendAuditLog(state, {
    hospitalId: hosp.id,
    actorName: parsed.data.actorName || 'Platform Super Admin',
    actorRole: 'super_admin',
    action: `Hospital tenant status changed to ${hosp.verificationStatus}`,
    resource: hosp.name,
  });
  saveState(state);
  res.json({ ok: true, hospital: hosp, state });
});

// Support tickets
app.post('/api/tickets', (req: Request, res: Response) => {
  const schema = z.object({
    hospitalId: z.string().min(1).max(128),
    hospitalName: z.string().trim().min(2).max(160),
    subject: z.string().trim().min(5).max(200),
    category: z.enum(['Technical', 'Billing', 'Onboarding', 'Compliance']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please include a valid subject (at least 5 characters) and category.' });
    return;
  }
  const state = loadState();
  const ticket = {
    id: `TKT-${Date.now().toString().slice(-4)}`,
    hospitalId: parsed.data.hospitalId,
    hospitalName: parsed.data.hospitalName,
    subject: parsed.data.subject,
    category: parsed.data.category,
    status: 'open' as const,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  state.tickets = [ticket, ...state.tickets];
  saveState(state);
  res.status(201).json({ ok: true, ticket, state });
});

app.patch('/api/tickets/:id', (req: Request, res: Response) => {
  const schema = z.object({
    status: z.enum(['open', 'in_review', 'resolved']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid ticket status.' });
    return;
  }
  const state = loadState();
  const ticket = state.tickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    res.status(404).json({ error: 'Support ticket not found.' });
    return;
  }
  ticket.status = parsed.data.status;
  saveState(state);
  res.json({ ok: true, ticket, state });
});

// Server-side AI Hospital Assistant (Gemini Interactions API)
app.post('/api/assistant', async (req: Request, res: Response) => {
  try {
    const { message, role = 'patient', hospitalName = 'CareLink Network' } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 1200) {
      res.status(400).json({ error: 'Please enter a valid question under 1200 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The CareLink AI assistant is not configured yet. Please add GEMINI_API_KEY in .env to enable live responses.',
      });
      return;
    }

    const safeRole = typeof role === 'string' ? role.slice(0, 40) : 'patient';
    const safeHospital = typeof hospitalName === 'string' ? hospitalName.slice(0, 120) : 'CareLink Network';
    const modelName = process.env.GEMINI_MODEL || 'gemini-helium';

    const systemInstruction = [
      `You are the CareLink Hospital Navigation & Operations Assistant supporting a ${safeRole} at ${safeHospital}.`,
      'Your purpose is to help users find departments, explain appointment booking procedures, guide them through virtual queue tokens, explain how lab report verification works, help locate hospital facilities (wheelchair assistance, cafeteria food orders, parking passes, family guest rooms, charging stations, waiting lounges), and explain administrative workflows.',
      'STRICT CLINICAL SAFETY RULES:',
      '1. NEVER diagnose diseases or medical conditions.',
      '2. NEVER prescribe medications, dosages, or treatment plans.',
      '3. NEVER interpret individual laboratory results, imaging findings, or tell a patient whether an abnormal value is dangerous.',
      '4. If a user asks about medical symptoms, emergencies, or critical lab results, politely remind them to consult a licensed physician or visit the emergency department immediately.',
      '5. Keep answers concise, warm, structured, and easy to scan (2–4 short sentences or up to 4 crisp bullet points).',
    ].join(' ');

    const interaction = await ai.interactions.create({
      model: modelName,
      input: message.trim(),
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'No response text was returned by the assistant. Please try rephrasing your question.' });
      return;
    }

    res.json({ reply, model: modelName, safetyNotice: 'Navigation & workflow guidance only — not medical advice.' });
  } catch (err) {
    console.error('Assistant endpoint error:', err instanceof Error ? err.message : String(err));
    const msg = err instanceof Error ? err.message : 'Unable to reach AI assistant right now.';
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
      res.status(403).json({ error: 'Please check your GEMINI_API_KEY configuration in .env.' });
      return;
    }
    res.status(500).json({ error: 'The assistant encountered an error processing your request. Please try again shortly.' });
  }
});

// Server-side Razorpay Test-Mode Payment Verification endpoint (also persists invoice status)
app.post('/api/payments/verify-test', (req: Request, res: Response) => {
  const { invoiceId, amount, method = 'UPI', orderId, paymentId, signature } = req.body ?? {};
  if (typeof invoiceId !== 'string' || !invoiceId.trim() || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    res.status(400).json({ error: 'Valid invoiceId and positive numeric amount are required.' });
    return;
  }

  const secret = process.env.RAZORPAY_TEST_SECRET;
  const generatedPaymentId = typeof paymentId === 'string' && paymentId.trim() ? paymentId.trim() : `pay_demo_${Date.now()}`;
  const generatedOrderId = typeof orderId === 'string' && orderId.trim() ? orderId.trim() : `order_demo_${Date.now()}`;
  const safeMethod = ['UPI', 'Card', 'Net Banking', 'Wallet'].includes(method) ? method : 'UPI';

  if (secret) {
    if (typeof signature !== 'string' || !signature.trim()) {
      res.status(400).json({ error: 'Missing payment signature for server-side verification.' });
      return;
    }
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${generatedOrderId}|${generatedPaymentId}`)
      .digest('hex');

    const sigBuffer = Buffer.from(signature, 'utf8');
    const expBuffer = Buffer.from(expected, 'utf8');
    const valid = sigBuffer.length === expBuffer.length && crypto.timingSafeEqual(sigBuffer, expBuffer);

    if (!valid) {
      res.status(400).json({ verified: false, error: 'Invalid payment signature. Payment was not marked as paid.' });
      return;
    }

    const state = loadState();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (inv) {
      inv.status = 'paid';
      inv.paymentMethod = safeMethod;
      inv.verificationMode = 'razorpay_test_verified';
      appendAuditLog(state, {
        hospitalId: inv.hospitalId,
        actorName: inv.patientName,
        actorRole: 'patient',
        action: 'Verified payment (Razorpay test signed)',
        resource: inv.id,
      });
      saveState(state);
    }

    res.json({
      verified: true,
      mode: 'razorpay_test_verified',
      invoiceId,
      method: safeMethod,
      orderId: generatedOrderId,
      paymentId: generatedPaymentId,
      verifiedAt: new Date().toISOString(),
      state,
    });
    return;
  }

  // Clearly labeled demo verification when RAZORPAY_TEST_SECRET is not configured
  const demoReceiptHash = crypto.createHash('sha256').update(`${invoiceId}|${amount}|${generatedPaymentId}`).digest('hex').slice(0, 16);
  const state = loadState();
  const inv = state.invoices.find((i) => i.id === invoiceId);
  if (inv) {
    inv.status = 'paid';
    inv.paymentMethod = safeMethod;
    inv.verificationMode = 'demo_test_mode';
    appendAuditLog(state, {
      hospitalId: inv.hospitalId,
      actorName: inv.patientName,
      actorRole: 'patient',
      action: `Verified payment (demo test mode via ${safeMethod})`,
      resource: inv.id,
    });
    saveState(state);
  }

  res.json({
    verified: true,
    mode: 'demo_test_mode',
    invoiceId,
    method: safeMethod,
    orderId: generatedOrderId,
    paymentId: generatedPaymentId,
    receiptHash: demoReceiptHash,
    note: 'Processed in CareLink demo test mode (configure RAZORPAY_TEST_SECRET for signed Razorpay webhook verification).',
    verifiedAt: new Date().toISOString(),
    state,
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareLink server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareLink server:', err);
  process.exit(1);
});
