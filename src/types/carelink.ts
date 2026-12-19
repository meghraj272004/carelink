export type UserRole =
  | 'patient'
  | 'doctor'
  | 'consultant'
  | 'nurse'
  | 'lab_tech'
  | 'lab_verifier'
  | 'receptionist'
  | 'billing'
  | 'facility_staff'
  | 'hospital_admin'
  | 'super_admin';

export type QueueCategory =
  | 'Reception'
  | 'Consultation'
  | 'Laboratory'
  | 'Blood Collection'
  | 'Radiology'
  | 'Pharmacy'
  | 'Billing'
  | 'Discharge';

export type QueueStatus =
  | 'registered'
  | 'waiting'
  | 'approaching'
  | 'called'
  | 'in_service'
  | 'completed'
  | 'cancelled'
  | 'missed';

export type QueuePriority = 'normal' | 'priority' | 'emergency_triage';

export type LabStatus =
  | 'requested'
  | 'awaiting_sample'
  | 'collected'
  | 'processing'
  | 'pending_verification'
  | 'approved'
  | 'rejected'
  | 'correction_requested';

export type FacilityType = 'wheelchair' | 'food' | 'parking' | 'accommodation' | 'charging';

export interface HospitalBranch {
  id: string;
  name: string;
  address: string;
  phone: string;
  hours: string;
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  location: string;
  address: string;
  phone: string;
  email: string;
  imageUrl: string;
  hours: string;
  specializations: string[];
  facilities: string[];
  minFee: number;
  maxFee: number;
  availableDoctors: number;
  bedOccupancy: number;
  rating: number;
  verificationStatus: 'verified' | 'pending' | 'suspended';
  subscriptionPlan: 'Starter' | 'Growth' | 'Enterprise';
  monthlyRevenue: number;
  branches: HospitalBranch[];
  isDemo: boolean;
}

export interface Doctor {
  id: string;
  hospitalId: string;
  branchId: string;
  name: string;
  title: string;
  department: string;
  specialization: string;
  experienceYears: number;
  fee: number;
  availableDays: string[];
  availableSlots: string[];
  consultationMinutes: number;
  imageUrl?: string;
  isConsultant?: boolean;
  onLeave?: boolean;
  rating: number;
  bio: string;
}

export interface FamilyMember {
  id: string;
  ownerUid: string;
  mrn: string;
  name: string;
  relationship: 'Self' | 'Spouse' | 'Parent' | 'Child' | 'Guardian';
  dob: string;
  gender: 'female' | 'male' | 'other';
  bloodGroup: string;
  allergies: string;
}

export interface Appointment {
  id: string;
  hospitalId: string;
  branchId: string;
  patientUid: string;
  patientName: string;
  patientMrn: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  slot: string;
  reason: string;
  fee: number;
  status: 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'rescheduled';
  paymentStatus: 'paid' | 'pending' | 'pay_at_hospital' | 'refunded';
  tokenNumber: string;
  createdAt: string;
}

export interface QueueToken {
  id: string;
  hospitalId: string;
  patientUid: string;
  patientName: string;
  tokenNumber: string;
  category: QueueCategory;
  serviceName: string;
  department: string;
  status: QueueStatus;
  priority: QueuePriority;
  position: number;
  avgMinutesPerVisit: number;
  paused?: boolean;
  delayNote?: string;
  updatedAt: string;
}

export interface ConsultationNote {
  id: string;
  hospitalId: string;
  patientName: string;
  patientMrn: string;
  doctorName: string;
  department: string;
  date: string;
  symptoms: string;
  findings: string;
  diagnosis: string;
  prescription: string[];
  followUpDate?: string;
}

export interface Referral {
  id: string;
  hospitalId: string;
  patientName: string;
  patientMrn: string;
  fromDoctor: string;
  toConsultant: string;
  department: string;
  reason: string;
  notes: string;
  status: 'incoming' | 'accepted' | 'rejected' | 'completed';
  recommendation?: string;
  date: string;
}

export interface NursingTask {
  id: string;
  hospitalId: string;
  patientName: string;
  ward: string;
  bed: string;
  task: string;
  doctorInstruction: string;
  vitals: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface LabOrder {
  id: string;
  hospitalId: string;
  patientUid: string;
  patientName: string;
  patientMrn: string;
  orderedBy: string;
  testName: string;
  category: string;
  sampleId: string;
  status: LabStatus;
  resultValue?: string;
  unit?: string;
  referenceRange?: string;
  numericMin?: number;
  numericMax?: number;
  isAbnormal?: boolean;
  reviewerName?: string;
  reviewNotes?: string;
  version: number;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  hospitalId: string;
  patientUid: string;
  patientName: string;
  category: 'Consultation' | 'Laboratory' | 'Facility' | 'Food' | 'Parking' | 'Accommodation' | 'Pharmacy';
  description: string;
  subtotal: number;
  tax: number;
  total: number;
  status: 'paid' | 'pending' | 'refund_requested' | 'refunded';
  paymentMethod?: string;
  verificationMode?: string;
  issuedAt: string;
}

export interface FacilityBooking {
  id: string;
  hospitalId: string;
  patientUid: string;
  patientName: string;
  facilityType: FacilityType;
  title: string;
  details: string;
  assignedStaff?: string;
  amount: number;
  status: 'pending_confirmation' | 'assigned' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  passCode?: string;
  createdAt: string;
}

export interface FoodMenuItem {
  id: string;
  hospitalId: string;
  name: string;
  category: 'Meals' | 'Light Bites' | 'Beverages' | 'Recovery Diet';
  price: number;
  dietaryTag: 'Low Sodium' | 'Diabetic Friendly' | 'Vegetarian' | 'High Protein' | 'Clear Liquid';
  description: string;
}

export interface NotificationItem {
  id: string;
  hospitalId: string;
  targetRole: UserRole | 'all';
  title: string;
  message: string;
  channel: 'In-App' | 'Email' | 'SMS' | 'WhatsApp';
  read: boolean;
  timestamp: string;
}

export interface AuditLogEntry {
  id: string;
  hospitalId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  resource: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  hospitalId: string;
  hospitalName: string;
  subject: string;
  category: 'Technical' | 'Billing' | 'Onboarding' | 'Compliance';
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
}

export interface DemoUserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  hospitalId: string;
  hospitalName: string;
  branchId: string;
  department?: string;
  mrn?: string;
  isLiveFirebase?: boolean;
}

export interface BlockedDoctorSlot {
  id: string;
  hospitalId: string;
  doctorId: string;
  date: string; // YYYY-MM-DD or '*' for recurring daily break
  slot: string;
  reason?: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  organization: string;
  message: string;
  createdAt: string;
}

export interface NotificationPrefs {
  inApp: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export interface CareLinkStateSnapshot {
  hospitals: Hospital[];
  doctors: Doctor[];
  appointments: Appointment[];
  queueTokens: QueueToken[];
  consultations: ConsultationNote[];
  referrals: Referral[];
  nursingTasks: NursingTask[];
  labOrders: LabOrder[];
  invoices: Invoice[];
  facilityBookings: FacilityBooking[];
  familyMembers: FamilyMember[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  tickets: SupportTicket[];
  blockedSlots: BlockedDoctorSlot[];
  contactInquiries: ContactInquiry[];
}
