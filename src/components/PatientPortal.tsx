import { useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  CalendarPlus,
  CalendarCheck,
  Clock,
  FileText,
  FlaskConical,
  CreditCard,
  Building2,
  Users,
  Bell,
  Accessibility,
  UtensilsCrossed,
  Car,
  BedDouble,
  Zap,
  QrCode,
  CheckCircle2,
  MapPin,
  Globe,
  ArrowRight,
  Printer,
  LifeBuoy,
  CalendarClock,
} from 'lucide-react';
import { PortalShell, type NavTab } from './PortalShell';
import { CityHospitalFinder } from './CityHospitalFinder';
import {
  PATIENT_LANGUAGES,
  PATIENT_LANGUAGE_STORAGE_KEY,
  getPatientCopy,
  isSupportedPatientLanguage,
  resolvePatientLanguage,
  type PatientLanguageCode,
} from '../i18n/patientTranslations';
import type {
  Appointment,
  BlockedDoctorSlot,
  ConsultationNote,
  DemoUserProfile,
  Doctor,
  FacilityBooking,
  FamilyMember,
  FoodMenuItem,
  Hospital,
  Invoice,
  LabOrder,
  NotificationItem,
  QueueToken,
  SupportTicket,
} from '../types/carelink';
import {
  ACCOMMODATION_RATES,
  computeAccommodationEstimate,
  computeParkingEstimate,
  estimateQueueWait,
  formatINR,
  hasSlotConflict,
  isSlotBlocked,
  type ParkingVehicleType,
} from '../lib/carelinkLogic';
import {
  printAppointmentReceipt,
  printInvoiceReceipt,
  printPatientIdCard,
} from '../lib/exportReceipt';

interface PatientPortalProps {
  user: DemoUserProfile;
  initialTab?: string;
  initialHospitalId?: string;
  initialDoctorId?: string;
  hospitals: Hospital[];
  doctors: Doctor[];
  appointments: Appointment[];
  queueTokens: QueueToken[];
  consultations: ConsultationNote[];
  labOrders: LabOrder[];
  invoices: Invoice[];
  facilityBookings: FacilityBooking[];
  foodMenu: FoodMenuItem[];
  familyMembers: FamilyMember[];
  notifications: NotificationItem[];
  tickets: SupportTicket[];
  blockedSlots: BlockedDoctorSlot[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  onBookAppointment: (payload: {
    hospitalId: string;
    branchId: string;
    doctor: Doctor;
    patientName: string;
    patientMrn: string;
    date: string;
    slot: string;
    reason: string;
    payMode: 'UPI' | 'pay_at_hospital';
  }) => Promise<{ ok: boolean; error?: string; token?: string }> | { ok: boolean; error?: string; token?: string };
  onCancelAppointment: (appointmentId: string) => Promise<void> | void;
  onRescheduleAppointment: (
    appointmentId: string,
    date: string,
    slot: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onPayInvoice: (invoice: Invoice, method: 'UPI' | 'Card' | 'Net Banking' | 'Wallet') => Promise<void>;
  onRequestRefund: (invoiceId: string) => Promise<void> | void;
  onCreateFacilityBooking: (
    booking: Omit<FacilityBooking, 'id' | 'createdAt'> & {
      vehicleType?: ParkingVehicleType;
      parkingHours?: number;
      checkIn?: string;
      checkOut?: string;
    }
  ) => Promise<void> | void;
  onCancelFacilityBooking: (id: string) => Promise<void> | void;
  onAddFamilyMember: (member: Omit<FamilyMember, 'id' | 'ownerUid' | 'mrn'>) => Promise<void> | void;
  onMarkNotificationRead: (id: string) => Promise<void> | void;
  onCreateTicket: (
    subject: string,
    category: SupportTicket['category']
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function PatientPortal({
  user,
  initialTab = 'overview',
  initialHospitalId,
  initialDoctorId,
  hospitals,
  doctors,
  appointments,
  queueTokens,
  consultations,
  labOrders,
  invoices,
  facilityBookings,
  foodMenu,
  familyMembers,
  notifications,
  tickets,
  blockedSlots,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  onBookAppointment,
  onCancelAppointment,
  onRescheduleAppointment,
  onPayInvoice,
  onRequestRefund,
  onCreateFacilityBooking,
  onCancelFacilityBooking,
  onAddFamilyMember,
  onMarkNotificationRead,
  onCreateTicket,
}: PatientPortalProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [patientLang, setPatientLang] = useState<PatientLanguageCode>(() => {
    try {
      const saved =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(PATIENT_LANGUAGE_STORAGE_KEY)
          : null;
      const browser =
        typeof navigator !== 'undefined' ? navigator.language : null;
      return resolvePatientLanguage(saved, browser);
    } catch {
      return 'en';
    }
  });
  const copy = getPatientCopy(patientLang);

  const handleLanguageChange = (nextLang: string) => {
    if (!isSupportedPatientLanguage(nextLang)) return;
    setPatientLang(nextLang);
    try {
      window.localStorage.setItem(PATIENT_LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  };

  // Booking wizard state
  const [bookHospitalId, setBookHospitalId] = useState(initialHospitalId || hospitals[0]?.id || 'hosp-apex');
  const selectedHospital = hospitals.find((h) => h.id === bookHospitalId) || hospitals[0];
  const [bookBranchId, setBookBranchId] = useState(selectedHospital?.branches[0]?.id || '');
  const hospitalDoctors = doctors.filter((d) => d.hospitalId === bookHospitalId);
  const [bookDoctorId, setBookDoctorId] = useState(initialDoctorId || hospitalDoctors[0]?.id || doctors[0]?.id || '');
  const selectedDoctor = doctors.find((d) => d.id === bookDoctorId) || hospitalDoctors[0] || doctors[0];
  const [bookMemberId, setBookMemberId] = useState(familyMembers[0]?.id || '');
  const [bookDate, setBookDate] = useState('2026-12-20');
  const [bookSlot, setBookSlot] = useState(selectedDoctor?.availableSlots[0] || '10:30 AM');
  const [bookReason, setBookReason] = useState('');
  const [bookPayMode, setBookPayMode] = useState<'UPI' | 'pay_at_hospital'>('pay_at_hospital');
  const [bookingError, setBookingError] = useState('');

  // Facility modal state
  const [facilityCategory, setFacilityCategory] = useState<'wheelchair' | 'food' | 'parking' | 'accommodation' | 'charging'>('wheelchair');
  const [pickupLoc, setPickupLoc] = useState('Main Gate Drop-off');
  const [destLoc, setDestLoc] = useState('OPD Block A — Cardiology');
  const [vehicleNo, setVehicleNo] = useState('');
  const [vehicleType, setVehicleType] = useState<ParkingVehicleType>('Car');
  const [parkingHours, setParkingHours] = useState(4);
  const [checkIn, setCheckIn] = useState('2026-12-22');
  const [checkOut, setCheckOut] = useState('2026-12-24');
  const [roomType, setRoomType] = useState('Hospital Guest Suite — Twin (₹2,800/night)');
  const [chargingBay, setChargingBay] = useState('Lounge EV/Device Hub — Bay C2');

  // Reschedule state
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('2026-12-21');
  const [rescheduleSlot, setRescheduleSlot] = useState('10:30 AM');
  const [rescheduleError, setRescheduleError] = useState('');

  // Support ticket state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<SupportTicket['category']>('Technical');

  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Net Banking' | 'Wallet'>('UPI');

  // Family form state
  const [famName, setFamName] = useState('');
  const [famRel, setFamRel] = useState<FamilyMember['relationship']>('Parent');
  const [famDob, setFamDob] = useState('1965-01-15');
  const [famGender, setFamGender] = useState<FamilyMember['gender']>('male');
  const [famBlood, setFamBlood] = useState('O+');
  const [famAllergies, setFamAllergies] = useState('');

  // Payment processing state
  const [payingId, setPayingId] = useState<string | null>(null);

  const parkingEstimate = computeParkingEstimate(vehicleType, parkingHours);
  const stayEstimate = computeAccommodationEstimate(roomType, checkIn, checkOut);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
  };

  // Patient-scoped data
  const myAppointments = appointments.filter((a) => a.patientUid === user.uid || a.patientName === user.name);
  const myTokens = queueTokens.filter((t) => t.patientUid === user.uid || t.patientName === user.name);
  const activeToken = myTokens.find((t) => !['completed', 'cancelled', 'missed'].includes(t.status));
  const waitEst = activeToken ? estimateQueueWait(queueTokens, activeToken.id) : null;
  // Clinical safety rule: Patients ONLY see verified/approved lab reports!
  const myApprovedLabs = labOrders.filter(
    (l) => (l.patientUid === user.uid || l.patientName === user.name || l.patientMrn.startsWith('CL-APX-482')) && l.status === 'approved'
  );
  const myInvoices = invoices.filter((i) => i.patientUid === user.uid || i.patientName === user.name);
  const pendingTotal = myInvoices.filter((i) => i.status === 'pending').reduce((sum, i) => sum + i.total, 0);
  const myFacilityBookings = facilityBookings.filter((f) => f.patientUid === user.uid || f.patientName === user.name);
  const myNotifications = notifications.filter((n) => n.targetRole === 'patient' || n.targetRole === 'all');
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const tabs: NavTab[] = [
    { id: 'overview', label: copy.tabs.overview, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'find-hospitals', label: copy.tabs.findHospitals, icon: <MapPin className="w-4 h-4" /> },
    { id: 'book', label: copy.tabs.book, icon: <CalendarPlus className="w-4 h-4" /> },
    { id: 'appointments', label: copy.tabs.appointments, icon: <CalendarCheck className="w-4 h-4" />, badge: myAppointments.length },
    { id: 'queue', label: copy.tabs.queue, icon: <Clock className="w-4 h-4" /> },
    { id: 'records', label: copy.tabs.records, icon: <FileText className="w-4 h-4" /> },
    { id: 'labs', label: copy.tabs.labs, icon: <FlaskConical className="w-4 h-4" />, badge: myApprovedLabs.length },
    { id: 'billing', label: copy.tabs.billing, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'services', label: copy.tabs.services, icon: <Building2 className="w-4 h-4" /> },
    { id: 'family', label: copy.tabs.family, icon: <Users className="w-4 h-4" /> },
    { id: 'notifications', label: copy.tabs.notifications, icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { id: 'support', label: 'Support', icon: <LifeBuoy className="w-4 h-4" /> },
  ];

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const peopleAhead = waitEst?.peopleAhead ?? 0;
  const queueProgressPct = activeToken
    ? Math.max(12, Math.min(100, Math.round(100 - peopleAhead * 18)))
    : 0;

  const languageSwitcher = (
    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#102B42]">
      <Globe className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
      <label htmlFor="patient-native-language" className="sr-only">
        {copy.languageLabel}
      </label>
      <select
        id="patient-native-language"
        value={patientLang}
        onChange={(e) => handleLanguageChange(e.target.value)}
        className="bg-transparent text-xs font-semibold text-[#102B42] dark:text-white focus:outline-none cursor-pointer pr-1 max-w-[116px] sm:max-w-[140px]"
      >
        {PATIENT_LANGUAGES.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-white dark:bg-[#102B42] text-[#102B42] dark:text-white"
          >
            {lang.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );

  const handleBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError('');
    if (!selectedDoctor) {
      setBookingError(copy.book.doctor);
      return;
    }
    if (bookReason.trim().length < 4) {
      setBookingError(copy.book.reasonRequired);
      return;
    }
    const member = familyMembers.find((m) => m.id === bookMemberId) || familyMembers[0];
    const res = await onBookAppointment({
      hospitalId: bookHospitalId,
      branchId: bookBranchId || selectedHospital.branches[0]?.id || 'br-1',
      doctor: selectedDoctor,
      patientName: member?.name || user.name,
      patientMrn: member?.mrn || user.mrn || 'CL-PT-0001',
      date: bookDate,
      slot: bookSlot,
      reason: bookReason.trim(),
      payMode: bookPayMode,
    });
    if (!res.ok) {
      setBookingError(res.error || 'Could not complete booking.');
      return;
    }
    setBookReason('');
    showToast(`${copy.book.bookedSuccess} ${res.token}`);
    setActiveTab('appointments');
  };

  const handleFamilySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (famName.trim().length < 2) return;
    onAddFamilyMember({
      name: famName.trim(),
      relationship: famRel,
      dob: famDob,
      gender: famGender,
      bloodGroup: famBlood,
      allergies: famAllergies.trim() || 'None reported',
    });
    setFamName('');
    setFamAllergies('');
    showToast(copy.family.createdToast);
  };

  return (
    <PortalShell
      user={user}
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      title={copy.portalTitle}
      subtitle={`MRN ${user.mrn || 'CL-APX-4821'} · ${user.hospitalName}`}
      darkMode={darkMode}
      onToggleTheme={onToggleTheme}
      onOpenAssistant={onOpenAssistant}
      onSwitchRole={onSwitchRole}
      onSignOut={onSignOut}
      unreadNotifications={unreadCount}
      headerSlot={languageSwitcher}
      sidebarFooterLabels={{
        switchRole: copy.switchRole,
        exitWebsite: copy.exitWebsite,
        demoWorkspace: copy.demoWorkspace,
      }}
    >
      {feedback && (
        <div className="mb-6 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-[#0D9488]/30 text-sm text-[#0F766E] dark:text-teal-200 shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {activeTab === 'find-hospitals' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#102B42] dark:text-white">
              {copy.findHospitals.title}
            </h2>
            <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">
              {copy.findHospitals.subtitle}
            </p>
          </div>
          <CityHospitalFinder
            compact
            language={patientLang}
            labels={copy.findHospitals}
          />
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Personalized Welcome Hero */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#102B42] via-[#123853] to-[#0D766E] text-white p-6 sm:p-8 shadow-[0_14px_36px_-18px_rgba(16,43,66,0.45)]">
            <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#22D3EE]/12 blur-3xl" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {copy.welcomePrefix}, {firstName}
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                  {copy.welcomeSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#102B42] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shadow-xs"
                >
                  <CalendarPlus className="w-4 h-4 text-[#0D9488]" />
                  <span>{copy.tabs.book}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('find-hospitals')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4 text-[#5EEAD4]" />
                  <span>{copy.tabs.findHospitals}</span>
                </button>
              </div>
            </div>
          </div>

          {/* KPI Cards with subtle icon squares */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className="text-left bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5 care-card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300">
                  {copy.kpi.liveQueueToken}
                </p>
                <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0D9488] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-mono font-bold text-[#102B42] dark:text-white mt-2 tabular-nums">
                {activeToken ? activeToken.tokenNumber : copy.kpi.none}
              </p>
              <p className="text-xs font-medium text-[#0D9488] mt-1 tabular-nums">
                {waitEst
                  ? `${waitEst.peopleAhead} ${copy.kpi.aheadSuffix} · ~${waitEst.estimatedMinutes} ${copy.kpi.minLabel}`
                  : copy.kpi.noActiveWait}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('appointments')}
              className="text-left bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5 care-card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300">
                  {copy.kpi.appointments}
                </p>
                <span className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-2 tabular-nums">
                {myAppointments.filter((a) => a.status !== 'cancelled').length}
              </p>
              <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                {copy.kpi.activeUpcoming}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('labs')}
              className="text-left bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5 care-card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300">
                  {copy.kpi.verifiedLabs}
                </p>
                <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-2 tabular-nums">
                {myApprovedLabs.length}
              </p>
              <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                {copy.kpi.signedByVerifier}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className="text-left bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5 care-card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300">
                  {copy.kpi.pendingInvoices}
                </p>
                <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-2 tabular-nums">
                {formatINR(pendingTotal)}
              </p>
              <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                {copy.kpi.demoBilling}
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 shadow-[0_6px_24px_-14px_rgba(16,43,66,0.08)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#102B42] dark:text-white">
                  {copy.overview.nextVisits}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
                >
                  <span>{copy.overview.bookNew}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {myAppointments.length === 0 ? (
                <p className="text-sm text-[#5B6B7F] dark:text-slate-400 py-6 text-center">
                  {copy.overview.noVisitsYet}
                </p>
              ) : (
                <div className="divide-y divide-[#E3E9F0] dark:divide-[#1E3A52]">
                  {myAppointments.slice(0, 3).map((appt) => (
                    <div key={appt.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#102B42] dark:text-white truncate">
                          {appt.doctorName}
                        </p>
                        <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-0.5 truncate">
                          {appt.patientName} · {appt.date} · {appt.slot}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0D9488] tabular-nums shrink-0">
                        {appt.tokenNumber}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 shadow-[0_6px_24px_-14px_rgba(16,43,66,0.08)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#102B42] dark:text-white">
                  {copy.overview.activeFacilities}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('services')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
                >
                  <span>{copy.overview.openServices}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {myFacilityBookings.length === 0 ? (
                <p className="text-sm text-[#5B6B7F] dark:text-slate-400 py-6 text-center">
                  {copy.overview.noFacilitiesYet}
                </p>
              ) : (
                <div className="divide-y divide-[#E3E9F0] dark:divide-[#1E3A52]">
                  {myFacilityBookings.slice(0, 3).map((f) => (
                    <div key={f.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#102B42] dark:text-white truncate">{f.title}</p>
                        <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-0.5 truncate">{f.details}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#0D9488] shrink-0 capitalize">
                        {f.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'book' && (
        <form
          onSubmit={(e) => void handleBookingSubmit(e)}
          className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 sm:p-8 max-w-3xl space-y-5 shadow-[0_8px_28px_-14px_rgba(16,43,66,0.08)]"
        >
          <div>
            <h2 className="text-xl font-bold text-[#102B42] dark:text-white">{copy.book.title}</h2>
            <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">
              {copy.book.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bk-hosp" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.hospital}
              </label>
              <select
                id="bk-hosp"
                value={bookHospitalId}
                onChange={(e) => {
                  const newHospId = e.target.value;
                  setBookHospitalId(newHospId);
                  const h = hospitals.find((item) => item.id === newHospId);
                  setBookBranchId(h?.branches[0]?.id || '');
                  const firstDoc = doctors.find((d) => d.hospitalId === newHospId);
                  if (firstDoc) {
                    setBookDoctorId(firstDoc.id);
                    setBookSlot(firstDoc.availableSlots[0]);
                  }
                }}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-branch" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.branch}
              </label>
              <select
                id="bk-branch"
                value={bookBranchId}
                onChange={(e) => setBookBranchId(e.target.value)}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              >
                {selectedHospital?.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-doc" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.doctor}
              </label>
              <select
                id="bk-doc"
                value={selectedDoctor?.id || ''}
                onChange={(e) => {
                  const docId = e.target.value;
                  setBookDoctorId(docId);
                  const d = doctors.find((item) => item.id === docId);
                  if (d) setBookSlot(d.availableSlots[0]);
                }}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              >
                {(hospitalDoctors.length ? hospitalDoctors : doctors).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.department} ({formatINR(d.fee)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-member" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.patientProfile}
              </label>
              <select
                id="bk-member"
                value={bookMemberId}
                onChange={(e) => setBookMemberId(e.target.value)}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              >
                {familyMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship} · {m.mrn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-date" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.preferredDate}
              </label>
              <input
                id="bk-date"
                type="date"
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-pay" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                {copy.book.paymentOption}
              </label>
              <select
                id="bk-pay"
                value={bookPayMode}
                onChange={(e) => setBookPayMode(e.target.value as 'UPI' | 'pay_at_hospital')}
                className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2.5 text-sm"
              >
                <option value="pay_at_hospital">{copy.book.payAtHospital}</option>
                <option value="UPI">{copy.book.payUpiDemo}</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-2">{copy.book.availableSlots}</p>
            <div className="flex flex-wrap gap-2">
              {selectedDoctor?.availableSlots.map((slot) => {
                const taken = hasSlotConflict(appointments, bookHospitalId, selectedDoctor.id, bookDate, slot);
                const blocked = isSlotBlocked(blockedSlots, bookHospitalId, selectedDoctor.id, bookDate, slot);
                const unavailable = taken || blocked;
                const selected = bookSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={unavailable}
                    onClick={() => setBookSlot(slot)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors tabular-nums ${
                      unavailable
                        ? 'opacity-40 cursor-not-allowed border-[#E5EAF0] dark:border-[#1E3A52] line-through'
                        : selected
                          ? 'bg-[#0D9488] text-white border-[#0D9488]'
                          : 'border-[#E5EAF0] dark:border-[#1E3A52] hover:border-[#0D9488]'
                    }`}
                  >
                    {slot} {taken ? copy.book.booked : blocked ? '(Blocked)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="bk-reason" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
              {copy.book.reasonLabel}
            </label>
            <textarea
              id="bk-reason"
              rows={3}
              required
              placeholder={copy.book.reasonPlaceholder}
              value={bookReason}
              onChange={(e) => setBookReason(e.target.value)}
              className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm"
            />
          </div>

          {bookingError && <p className="text-xs text-red-600 dark:text-red-300">{bookingError}</p>}

          <div className="pt-4 border-t border-[#E3E9F0] dark:border-[#1E3A52] flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <span className="text-[#5B6B7F] dark:text-slate-300">{copy.book.feeLabel} </span>
              <span className="font-bold text-[#102B42] dark:text-white tabular-nums">
                {formatINR(selectedDoctor?.fee || 0)}
              </span>
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors shadow-xs"
            >
              {copy.book.confirmButton}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#102B42] dark:text-white">{copy.appointments.title}</h2>
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
            >
              {copy.appointments.bookButton}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {myAppointments.map((appt) => {
              const apptHospital = hospitals.find((h) => h.id === appt.hospitalId);
              const apptDoctor = doctors.find((d) => d.id === appt.doctorId);
              const isRescheduling = reschedulingId === appt.id;
              return (
                <div
                  key={appt.id}
                  className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-4 care-card-hover"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="space-y-1">
                      <div className="text-xs text-[#5B6B7F] dark:text-slate-300 flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-[#0D9488]">{appt.tokenNumber}</span>
                        <span>·</span>
                        <span className="capitalize">{appt.status.replace('_', ' ')}</span>
                        <span>·</span>
                        <span className="capitalize">{appt.paymentStatus.replace(/_/g, ' ')}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#102B42] dark:text-white">
                        {appt.doctorName} — {appt.department}
                      </h3>
                      <p className="text-sm text-[#5B6B7F] dark:text-slate-300">
                        {appt.patientName} ({appt.patientMrn}) · {appt.date} · {appt.slot}
                      </p>
                      <p className="text-xs text-[#5B6B7F] dark:text-slate-400">{appt.reason}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-[#5B6B7F] dark:text-slate-300 px-3 py-2 rounded-xl bg-[#F5F8FB] dark:bg-[#0B1D2A] border border-[#E3E9F0] dark:border-[#1E3A52]">
                        <QrCode className="w-4 h-4 text-[#0D9488]" />
                        <span>{appt.id.toUpperCase()}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => printAppointmentReceipt(appt, apptHospital?.name || user.hospitalName)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] hover:border-[#0D9488]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Pass</span>
                      </button>
                      {appt.status !== 'cancelled' && appt.status !== 'completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setReschedulingId(isRescheduling ? null : appt.id);
                              setRescheduleDate(appt.date);
                              setRescheduleSlot(appt.slot);
                              setRescheduleError('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] hover:border-[#0D9488]"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void onCancelAppointment(appt.id);
                              showToast(`${copy.appointments.cancelledToast} ${appt.tokenNumber}`);
                            }}
                            className="px-3.5 py-2 text-xs font-medium rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            {copy.appointments.cancel}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {isRescheduling && (
                    <div className="pt-4 border-t border-[#E3E9F0] dark:border-[#1E3A52] flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">New Date</label>
                        <input
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">New Slot</label>
                        <select
                          value={rescheduleSlot}
                          onChange={(e) => setRescheduleSlot(e.target.value)}
                          className="rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-1.5 text-xs"
                        >
                          {(apptDoctor?.availableSlots || ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM']).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          setRescheduleError('');
                          const res = await onRescheduleAppointment(appt.id, rescheduleDate, rescheduleSlot);
                          if (!res.ok) {
                            setRescheduleError(res.error || 'Could not reschedule.');
                            return;
                          }
                          setReschedulingId(null);
                          showToast(`Rescheduled ${appt.tokenNumber} to ${rescheduleDate} at ${rescheduleSlot}.`);
                        }}
                        className="px-4 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                      >
                        Save New Slot
                      </button>
                      {rescheduleError && <p className="text-xs text-red-600 dark:text-red-300 w-full">{rescheduleError}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'queue' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 sm:p-8 shadow-[0_8px_28px_-14px_rgba(16,43,66,0.08)]">
            {activeToken ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
                  <div>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{copy.queue.activeToken}</p>
                    <p className="text-4xl font-mono font-bold text-[#0D9488] mt-1 tabular-nums">
                      {activeToken.tokenNumber}
                    </p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-1 capitalize">
                      {copy.queue.statusLabel} {activeToken.status.replace('_', ' ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{copy.queue.currentServing}</p>
                    <p className="text-2xl font-mono font-semibold text-[#102B42] dark:text-white mt-1 tabular-nums">
                      {waitEst?.currentServingToken || copy.queue.ready}
                    </p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">{activeToken.serviceName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{copy.queue.peopleAhead}</p>
                    <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-1 tabular-nums">
                      {waitEst?.peopleAhead ?? 0}
                    </p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">{activeToken.department}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{copy.queue.estimatedWait}</p>
                    <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-1 tabular-nums">
                      ~{waitEst?.estimatedMinutes ?? 0} {copy.kpi.minLabel}
                    </p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                      {copy.queue.lastUpdated} {activeToken.updatedAt}
                    </p>
                  </div>
                </div>
                <div>
                  <div className="h-2.5 w-full rounded-full bg-[#E3E9F0] dark:bg-[#0B1D2A] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#102B42] to-[#0D9488] transition-all duration-500"
                      style={{ width: `${queueProgressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#5B6B7F] dark:text-slate-300">
                {copy.queue.empty}
              </p>
            )}
          </div>
          <p className="text-xs text-[#5B6B7F] dark:text-slate-400">
            {copy.queue.triageNote}
          </p>
        </div>
      )}

      {activeTab === 'records' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">{copy.records.title}</h2>
          {consultations.map((c) => (
            <div key={c.id} className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3 care-card-hover">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6B7F] dark:text-slate-300">
                <span>{c.date} · {c.department} · {c.doctorName}</span>
                <span className="font-mono">{c.patientMrn}</span>
              </div>
              <h3 className="text-base font-bold text-[#102B42] dark:text-white">{c.diagnosis}</h3>
              <p className="text-sm text-[#5B6B7F] dark:text-slate-300">
                <strong className="text-[#102B42] dark:text-white">{copy.records.findings}</strong> {c.findings}
              </p>
              <div className="pt-3 border-t border-[#E3E9F0] dark:border-[#1E3A52]">
                <p className="text-xs font-semibold text-[#0D9488] mb-1.5">{copy.records.prescriptionAdvice}</p>
                <ul className="list-disc pl-5 text-sm text-[#172B3A] dark:text-slate-200 space-y-1">
                  {c.prescription.map((rx) => (
                    <li key={rx}>{rx}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'labs' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#102B42] dark:text-white">{copy.labs.title}</h2>
            <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-1">
              {copy.labs.subtitle}
            </p>
          </div>
          {myApprovedLabs.length === 0 ? (
            <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-8 text-center text-sm text-[#5B6B7F]">
              {copy.labs.empty}
            </div>
          ) : (
            myApprovedLabs.map((lab) => (
              <div key={lab.id} className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 care-card-hover">
                <div>
                  <p className="text-xs font-mono text-[#0D9488]">{lab.sampleId} · {copy.labs.approved}</p>
                  <h3 className="text-base font-bold text-[#102B42] dark:text-white mt-1">{lab.testName}</h3>
                  <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-0.5 tabular-nums">
                    {copy.labs.result} <strong className="text-[#102B42] dark:text-white">{lab.resultValue} {lab.unit}</strong> · {copy.labs.ref} {lab.referenceRange}
                  </p>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">
                    {copy.labs.verifiedBy} {lab.reviewerName} · {lab.updatedAt}
                  </p>
                </div>
                <span className={`text-xs font-semibold ${lab.isAbnormal ? 'text-amber-600 dark:text-amber-300' : 'text-[#0D9488]'}`}>
                  {lab.isAbnormal ? copy.labs.flagged : copy.labs.normal}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-xl p-4 text-xs text-[#5B6B7F] dark:text-slate-300">
            <span>{copy.billing.notice}</span>
            <label className="flex items-center gap-2 shrink-0">
              <span className="font-medium text-[#102B42] dark:text-white">Method:</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                className="rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-2.5 py-1 text-xs font-semibold text-[#102B42] dark:text-white"
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Wallet">Wallet</option>
              </select>
            </label>
          </div>
          <div className="overflow-x-auto bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl shadow-[0_6px_24px_-14px_rgba(16,43,66,0.08)]">
            <table className="w-full text-sm">
              <thead className="border-b border-[#E3E9F0] dark:border-[#1E3A52] text-left text-xs text-[#5B6B7F] dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-medium">{copy.billing.invoice}</th>
                  <th className="py-3 px-4 font-medium">{copy.billing.description}</th>
                  <th className="py-3 px-4 font-medium text-right">{copy.billing.amount}</th>
                  <th className="py-3 px-4 font-medium">{copy.billing.status}</th>
                  <th className="py-3 px-4 font-medium text-right">{copy.billing.action}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E9F0] dark:divide-[#1E3A52]">
                {myInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums">{inv.id}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#102B42] dark:text-white">{inv.description}</p>
                      <p className="text-xs text-[#5B6B7F] dark:text-slate-400">{inv.category} · {inv.issuedAt}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {formatINR(inv.total)}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-xs font-medium text-[#0D9488]">
                      {inv.status.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => printInvoiceReceipt(inv, user.hospitalName)}
                          aria-label={`Print invoice ${inv.id}`}
                          className="p-1.5 rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] text-[#5B6B7F] hover:text-[#102B42] dark:hover:text-white hover:border-[#0D9488]"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {inv.status === 'pending' ? (
                          <button
                            type="button"
                            disabled={payingId === inv.id}
                            onClick={async () => {
                              setPayingId(inv.id);
                              await onPayInvoice(inv, paymentMethod);
                              setPayingId(null);
                              showToast(`${copy.billing.paidToast} ${inv.id} (${paymentMethod})`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] disabled:opacity-50"
                          >
                            {payingId === inv.id ? copy.billing.verifying : `Pay (${paymentMethod})`}
                          </button>
                        ) : inv.status === 'paid' ? (
                          <button
                            type="button"
                            onClick={() => {
                              void onRequestRefund(inv.id);
                              showToast(`${copy.billing.refundToast} ${inv.id}`);
                            }}
                            className="text-xs text-[#5B6B7F] hover:text-[#102B42] dark:hover:text-white underline"
                          >
                            {copy.billing.requestRefund}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'wheelchair', label: copy.services.wheelchair, icon: <Accessibility className="w-4 h-4" /> },
              { id: 'food', label: copy.services.food, icon: <UtensilsCrossed className="w-4 h-4" /> },
              { id: 'parking', label: copy.services.parking, icon: <Car className="w-4 h-4" /> },
              { id: 'accommodation', label: copy.services.accommodation, icon: <BedDouble className="w-4 h-4" /> },
              { id: 'charging', label: copy.services.charging, icon: <Zap className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFacilityCategory(item.id as typeof facilityCategory)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  facilityCategory === item.id
                    ? 'bg-[#102B42] text-white border-[#102B42] dark:bg-[#0D9488] dark:border-[#0D9488]'
                    : 'bg-white dark:bg-[#102B42] border-[#E5EAF0] dark:border-[#1E3A52] text-[#172B3A] dark:text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 shadow-[0_6px_24px_-14px_rgba(16,43,66,0.08)]">
            {facilityCategory === 'wheelchair' && (
              <div className="space-y-4 max-w-xl">
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.services.wheelchairTitle}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={pickupLoc} onChange={(e) => setPickupLoc(e.target.value)} aria-label={copy.services.pickupPlaceholder} placeholder={copy.services.pickupPlaceholder} className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
                  <input value={destLoc} onChange={(e) => setDestLoc(e.target.value)} aria-label={copy.services.destPlaceholder} placeholder={copy.services.destPlaceholder} className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCreateFacilityBooking({
                      hospitalId: user.hospitalId,
                      patientUid: user.uid,
                      patientName: user.name,
                      facilityType: 'wheelchair',
                      title: copy.services.wheelchairTitle,
                      details: `Pickup: ${pickupLoc} · Destination: ${destLoc}`,
                      amount: 0,
                      status: 'pending_confirmation',
                      passCode: `WC-${Math.floor(100 + Math.random() * 899)}`,
                    });
                    showToast(copy.services.wheelchairToast);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                >
                  {copy.services.requestAttendant}
                </button>
              </div>
            )}

            {facilityCategory === 'food' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.services.foodTitle}</h3>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{copy.services.foodSubtitle}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {foodMenu.map((item) => (
                    <div key={item.id} className="p-4 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] flex justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#0D9488] font-medium">{item.dietaryTag} · {item.category}</p>
                        <p className="text-sm font-bold text-[#102B42] dark:text-white mt-0.5">{item.name}</p>
                        <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-1">{item.description}</p>
                      </div>
                      <div className="flex flex-col items-end justify-between shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums">{formatINR(item.price)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            onCreateFacilityBooking({
                              hospitalId: user.hospitalId,
                              patientUid: user.uid,
                              patientName: user.name,
                              facilityType: 'food',
                              title: item.name,
                              details: `${item.dietaryTag} · OPD Lounge Pickup`,
                              amount: item.price,
                              status: 'pending_confirmation',
                            });
                            showToast(`${copy.services.foodToast} ${item.name}`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-medium"
                        >
                          {copy.services.order}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {facilityCategory === 'parking' && (
              <div className="space-y-4 max-w-xl">
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.services.parkingTitle}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as ParkingVehicleType)}
                    aria-label="Vehicle category"
                    className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
                  >
                    <option value="Two-Wheeler">Two-Wheeler (₹15/hr)</option>
                    <option value="Car">Car (₹30/hr)</option>
                    <option value="SUV / EV">SUV / EV Charger Bay (₹45/hr)</option>
                  </select>
                  <select
                    value={parkingHours}
                    onChange={(e) => setParkingHours(Number(e.target.value))}
                    aria-label="Duration"
                    className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
                  >
                    {[2, 4, 6, 8, 12, 24].map((h) => (
                      <option key={h} value={h}>{h} hours</option>
                    ))}
                  </select>
                </div>
                <input
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  aria-label={copy.services.vehiclePlaceholder}
                  placeholder={copy.services.vehiclePlaceholder}
                  className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
                />
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300 tabular-nums">
                  Estimated fee: <strong className="text-[#102B42] dark:text-white">{formatINR(parkingEstimate.total)}</strong> ({formatINR(parkingEstimate.subtotal)} + {formatINR(parkingEstimate.tax)} GST)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const reg = vehicleNo.trim() || 'KA 01 DEMO 01';
                    void onCreateFacilityBooking({
                      hospitalId: user.hospitalId,
                      patientUid: user.uid,
                      patientName: user.name,
                      facilityType: 'parking',
                      title: `Reserved Parking — ${vehicleType}`,
                      details: `Vehicle: ${reg} · ${parkingEstimate.hours}-hour pass`,
                      amount: parkingEstimate.total,
                      status: 'confirmed',
                      passCode: `PK-${Math.floor(1000 + Math.random() * 8999)}`,
                      vehicleType,
                      parkingHours: parkingEstimate.hours,
                    });
                    setVehicleNo('');
                    showToast(`${copy.services.parkingToast} (${formatINR(parkingEstimate.total)})`);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                >
                  {copy.services.reserveSlot}
                </button>
              </div>
            )}

            {facilityCategory === 'accommodation' && (
              <div className="space-y-4 max-w-xl">
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.services.roomTitle}</h3>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
                  {copy.services.roomSubtitle}
                </p>
                <select value={roomType} onChange={(e) => setRoomType(e.target.value)} aria-label="Room category" className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                  {Object.keys(ACCOMMODATION_RATES).map((label) => (
                    <option key={label} value={label}>{label}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} aria-label="Check-in date" className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
                  <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} aria-label="Check-out date" className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
                </div>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300 tabular-nums">
                  {stayEstimate.nights} night(s) × {formatINR(stayEstimate.nightlyRate)} + 12% GST ({formatINR(stayEstimate.tax)}) = <strong className="text-[#102B42] dark:text-white">{formatINR(stayEstimate.total)}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void onCreateFacilityBooking({
                      hospitalId: user.hospitalId,
                      patientUid: user.uid,
                      patientName: user.name,
                      facilityType: 'accommodation',
                      title: roomType,
                      details: `Request: ${checkIn} to ${checkOut} (${stayEstimate.nights} nights) · Awaiting confirmation`,
                      amount: stayEstimate.total,
                      status: 'pending_confirmation',
                      checkIn,
                      checkOut,
                    });
                    showToast(`${copy.services.roomToast} (${formatINR(stayEstimate.total)})`);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
                >
                  {copy.services.submitRoom}
                </button>
              </div>
            )}

            {facilityCategory === 'charging' && (
              <div className="space-y-4 max-w-xl">
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.services.chargingTitle}</h3>
                <select value={chargingBay} onChange={(e) => setChargingBay(e.target.value)} aria-label="Charging station" className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                  <option>Lounge EV/Device Hub — Bay C2</option>
                  <option>Basement B1 Fast EV Charger — Bay E4</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    void onCreateFacilityBooking({
                      hospitalId: user.hospitalId,
                      patientUid: user.uid,
                      patientName: user.name,
                      facilityType: 'charging',
                      title: chargingBay,
                      details: '60-minute reserved charging slot',
                      amount: 0,
                      status: 'confirmed',
                    });
                    showToast(copy.services.chargingToast);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
                >
                  {copy.services.reserveCharging}
                </button>
              </div>
            )}
          </div>

          {myFacilityBookings.length > 0 && (
            <div className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-[#102B42] dark:text-white">My Facility Requests & Passes</h3>
              <div className="divide-y divide-[#E3E9F0] dark:divide-[#1E3A52]">
                {myFacilityBookings.map((f) => (
                  <div key={f.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#0D9488] capitalize">
                        {f.facilityType} · {f.status.replace(/_/g, ' ')}{f.passCode ? ` · Pass ${f.passCode}` : ''}
                      </p>
                      <p className="text-sm font-bold text-[#102B42] dark:text-white">{f.title}</p>
                      <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{f.details}{f.amount > 0 ? ` · ${formatINR(f.amount)}` : ''}</p>
                    </div>
                    {['pending_confirmation', 'confirmed', 'assigned'].includes(f.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          void onCancelFacilityBooking(f.id);
                          showToast(`Cancelled facility request: ${f.title}`);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium shrink-0"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'family' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-lg font-bold text-[#102B42] dark:text-white">{copy.family.title}</h2>
            {familyMembers.map((m) => {
              const memberInitials = m.name
                .trim()
                .split(/\s+/)
                .map((p) => p[0] || '')
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <div key={m.id} className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5 flex items-center justify-between gap-4 care-card-hover">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#102B42] to-[#0D9488] text-white text-sm font-bold flex items-center justify-center shrink-0">
                      {memberInitials || 'FM'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#0D9488] font-medium">{m.relationship} · {m.mrn}</p>
                      <h3 className="text-base font-bold text-[#102B42] dark:text-white truncate">{m.name}</h3>
                      <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-0.5">
                        {copy.family.dob}: {m.dob} · {copy.family.blood}: {m.bloodGroup} · {copy.family.allergies}: {m.allergies}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => printPatientIdCard(m, user.hospitalName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E3E9F0] dark:border-[#1E3A52] text-xs font-medium hover:border-[#0D9488] shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>ID Card</span>
                  </button>
                </div>
              );
            })}
          </div>
          <form onSubmit={handleFamilySubmit} className="lg:col-span-5 bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3 h-fit shadow-[0_6px_24px_-14px_rgba(16,43,66,0.08)]">
            <h3 className="text-base font-bold text-[#102B42] dark:text-white">{copy.family.addTitle}</h3>
            <input required value={famName} onChange={(e) => setFamName(e.target.value)} aria-label={copy.family.fullName} placeholder={copy.family.fullName} className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={famRel} onChange={(e) => setFamRel(e.target.value as FamilyMember['relationship'])} aria-label="Relationship" className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                <option value="Parent">Parent</option>
                <option value="Spouse">Spouse</option>
                <option value="Child">Child</option>
                <option value="Guardian">Guardian</option>
              </select>
              <select value={famGender} onChange={(e) => setFamGender(e.target.value as FamilyMember['gender'])} aria-label="Gender" className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={famDob} onChange={(e) => setFamDob(e.target.value)} aria-label={copy.family.dob} className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
              <input value={famBlood} onChange={(e) => setFamBlood(e.target.value)} aria-label={copy.family.blood} placeholder={copy.family.blood} className="rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <input value={famAllergies} onChange={(e) => setFamAllergies(e.target.value)} aria-label={copy.family.allergies} placeholder={copy.family.allergies} className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]">
              {copy.family.createProfile}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">{copy.notifications.title}</h2>
          {myNotifications.map((n) => (
            <div
              key={n.id}
              className={`bg-white dark:bg-[#102B42] border rounded-2xl p-5 flex items-start justify-between gap-4 care-card-hover ${
                n.read ? 'border-[#E3E9F0] dark:border-[#1E3A52]' : 'border-[#0D9488]'
              }`}
            >
              <div>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-400">{n.channel} · {n.timestamp}</p>
                <h3 className="text-sm font-bold text-[#102B42] dark:text-white mt-0.5">{n.title}</h3>
                <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => void onMarkNotificationRead(n.id)}
                  className="text-xs font-semibold text-[#0D9488] hover:underline shrink-0"
                >
                  {copy.notifications.markRead}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (ticketSubject.trim().length < 5) return;
              const res = await onCreateTicket(ticketSubject.trim(), ticketCategory);
              if (res.ok) {
                setTicketSubject('');
                showToast('Support ticket submitted to the hospital helpdesk.');
              }
            }}
            className="lg:col-span-5 bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-[#102B42] dark:text-white">Contact Helpdesk</h2>
            <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
              Raise a ticket for billing questions, appointment assistance, or accessibility requests.
            </p>
            <select
              value={ticketCategory}
              onChange={(e) => setTicketCategory(e.target.value as SupportTicket['category'])}
              aria-label="Ticket category"
              className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
            >
              <option value="Technical">Technical</option>
              <option value="Billing">Billing</option>
              <option value="Onboarding">Onboarding</option>
              <option value="Compliance">Compliance</option>
            </select>
            <textarea
              required
              rows={3}
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Describe how we can help..."
              className="w-full rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]">
              Submit Ticket
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-[#102B42] dark:text-white">Hospital Support Tickets</h2>
            {tickets.filter((t) => t.hospitalId === user.hospitalId).map((t) => (
              <div key={t.id} className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-5">
                <p className="text-xs font-mono text-[#0D9488]">{t.id} · {t.category} · {t.status.replace('_', ' ')}</p>
                <p className="text-sm font-semibold text-[#102B42] dark:text-white mt-1">{t.subject}</p>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1">{t.createdAt}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
