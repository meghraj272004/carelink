import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLanding } from './components/PublicLanding';
import { AuthModal } from './components/AuthModal';
import { AssistantDrawer } from './components/AssistantDrawer';
import { PatientPortal } from './components/PatientPortal';
import { DoctorConsultantPortal } from './components/DoctorConsultantPortal';
import { StaffLabPortal } from './components/StaffLabPortal';
import { HospitalAdminPortal } from './components/HospitalAdminPortal';
import { SuperAdminPortal } from './components/SuperAdminPortal';
import {
  DEMO_USERS,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONSULTATIONS,
  INITIAL_DOCTORS,
  INITIAL_FACILITY_BOOKINGS,
  INITIAL_FAMILY_MEMBERS,
  INITIAL_FOOD_MENU,
  INITIAL_HOSPITALS,
  INITIAL_INVOICES,
  INITIAL_LAB_ORDERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_NURSING_TASKS,
  INITIAL_QUEUE_TOKENS,
  INITIAL_REFERRALS,
  INITIAL_SUPPORT_TICKETS,
} from './data/seedData';
import type {
  Appointment,
  AuditLogEntry,
  BlockedDoctorSlot,
  CareLinkStateSnapshot,
  ConsultationNote,
  DemoUserProfile,
  Doctor,
  FacilityBooking,
  FamilyMember,
  Hospital,
  Invoice,
  LabOrder,
  NotificationItem,
  NursingTask,
  QueueCategory,
  QueuePriority,
  QueueStatus,
  QueueToken,
  Referral,
  SupportTicket,
} from './types/carelink';
import { apiRequest, fetchCareLinkState } from './lib/apiClient';
import {
  computeAccommodationEstimate,
  computeInvoiceTotals,
  computeParkingEstimate,
  generateQueueTokenNumber,
  hasSlotConflict,
  isSlotBlocked,
  type ParkingVehicleType,
} from './lib/carelinkLogic';
import { auth, signOutUser, syncAppointmentToCloud, testConnection } from './lib/firebase';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [currentUser, setCurrentUser] = useState<DemoUserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [pendingBookingIntent, setPendingBookingIntent] = useState<{ hospitalId?: string; doctorId?: string } | null>(null);

  // Connected platform state (hydrated from /api/state when backend is reachable)
  const [hospitals, setHospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [queueTokens, setQueueTokens] = useState<QueueToken[]>(INITIAL_QUEUE_TOKENS);
  const [consultations, setConsultations] = useState<ConsultationNote[]>(INITIAL_CONSULTATIONS);
  const [referrals, setReferrals] = useState<Referral[]>(INITIAL_REFERRALS);
  const [nursingTasks, setNursingTasks] = useState<NursingTask[]>(INITIAL_NURSING_TASKS);
  const [labOrders, setLabOrders] = useState<LabOrder[]>(INITIAL_LAB_ORDERS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [facilityBookings, setFacilityBookings] = useState<FacilityBooking[]>(INITIAL_FACILITY_BOOKINGS);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(INITIAL_FAMILY_MEMBERS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_SUPPORT_TICKETS);
  const [blockedSlots, setBlockedSlots] = useState<BlockedDoctorSlot[]>([
    {
      id: 'blk-seed-1',
      hospitalId: 'hosp-apex',
      doctorId: 'doc-priya',
      date: '*',
      slot: '03:30 PM',
      reason: 'Ward rounds & inpatient reviews',
    },
  ]);

  const applySnapshot = (snap?: CareLinkStateSnapshot) => {
    if (!snap) return;
    setHospitals(snap.hospitals);
    setDoctors(snap.doctors);
    setAppointments(snap.appointments);
    setQueueTokens(snap.queueTokens);
    setConsultations(snap.consultations);
    setReferrals(snap.referrals);
    setNursingTasks(snap.nursingTasks);
    setLabOrders(snap.labOrders);
    setInvoices(snap.invoices);
    setFacilityBookings(snap.facilityBookings);
    setFamilyMembers(snap.familyMembers);
    setNotifications(snap.notifications);
    setAuditLogs(snap.auditLogs);
    setTickets(snap.tickets);
    if (Array.isArray(snap.blockedSlots)) {
      setBlockedSlots(snap.blockedSlots);
    }
  };

  useEffect(() => {
    let active = true;
    void fetchCareLinkState().then((snap) => {
      if (active && snap) {
        applySnapshot(snap);
        setApiConnected(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const isSuper = fbUser.email === 'meghraj272004@gmail.com';
        setCurrentUser((prev) =>
          prev?.isLiveFirebase && prev.uid === fbUser.uid
            ? prev
            : {
                uid: fbUser.uid,
                name: fbUser.displayName || 'CareLink Member',
                email: fbUser.email || '',
                role: isSuper ? 'super_admin' : 'patient',
                roleLabel: isSuper ? 'Platform Super Admin' : 'Patient',
                hospitalId: 'hosp-apex',
                hospitalName: isSuper ? 'All Hospitals (Global)' : 'Apex Metro Medical Center',
                branchId: 'br-apex-main',
                mrn: `CL-USR-${fbUser.uid.slice(0, 4).toUpperCase()}`,
                isLiveFirebase: true,
              }
        );
      }
    });
    return unsubscribe;
  }, []);

  const appendAudit = (action: string, resource: string) => {
    if (!currentUser) return;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        hospitalId: currentUser.hospitalId,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action,
        resource,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  const handleBookAppointment = async (payload: {
    hospitalId: string;
    branchId: string;
    doctor: Doctor;
    patientName: string;
    patientMrn: string;
    date: string;
    slot: string;
    reason: string;
    payMode: 'UPI' | 'pay_at_hospital';
  }): Promise<{ ok: boolean; error?: string; token?: string }> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };

    if (apiConnected) {
      const apiRes = await apiRequest<{
        ok: boolean;
        appointment: Appointment;
        token: QueueToken;
        state: CareLinkStateSnapshot;
      }>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          hospitalId: payload.hospitalId,
          branchId: payload.branchId,
          doctorId: payload.doctor.id,
          patientUid: currentUser.uid,
          patientName: payload.patientName,
          patientMrn: payload.patientMrn,
          date: payload.date,
          slot: payload.slot,
          reason: payload.reason,
          payMode: payload.payMode,
        }),
      });
      if (!apiRes.ok) {
        return { ok: false, error: apiRes.error || 'Could not complete booking.' };
      }
      if (apiRes.data?.state) applySnapshot(apiRes.data.state);
      const appt = apiRes.data?.appointment;
      if (currentUser.isLiveFirebase && appt) {
        void syncAppointmentToCloud({
          id: appt.id,
          hospitalId: appt.hospitalId,
          branchId: appt.branchId,
          patientName: appt.patientName,
          doctorId: appt.doctorId,
          doctorName: appt.doctorName,
          department: appt.department,
          date: appt.date,
          slot: appt.slot,
          reason: appt.reason,
          fee: appt.fee,
          paymentStatus: appt.paymentStatus,
          tokenNumber: appt.tokenNumber,
        }).catch(() => undefined);
      }
      return { ok: true, token: apiRes.data?.token.tokenNumber };
    }

    // Offline fallback
    if (isSlotBlocked(blockedSlots, payload.hospitalId, payload.doctor.id, payload.date, payload.slot)) {
      return { ok: false, error: 'That time slot is blocked by the doctor. Please choose another slot.' };
    }
    if (hasSlotConflict(appointments, payload.hospitalId, payload.doctor.id, payload.date, payload.slot)) {
      return { ok: false, error: 'That time slot was just booked. Please select another available slot.' };
    }

    const tokenNumber = generateQueueTokenNumber(
      'Consultation',
      queueTokens.filter((t) => t.category === 'Consultation').length
    );
    const apptId = `appt-${Date.now()}`;
    const newAppt: Appointment = {
      id: apptId,
      hospitalId: payload.hospitalId,
      branchId: payload.branchId,
      patientUid: currentUser.uid,
      patientName: payload.patientName,
      patientMrn: payload.patientMrn,
      doctorId: payload.doctor.id,
      doctorName: payload.doctor.name,
      department: payload.doctor.department,
      date: payload.date,
      slot: payload.slot,
      reason: payload.reason,
      fee: payload.doctor.fee,
      status: 'confirmed',
      paymentStatus: payload.payMode === 'UPI' ? 'paid' : 'pay_at_hospital',
      tokenNumber,
      createdAt: new Date().toISOString(),
    };

    setAppointments((prev) => [newAppt, ...prev]);
    setQueueTokens((prev) => [
      ...prev,
      {
        id: `tok-${Date.now()}`,
        hospitalId: payload.hospitalId,
        patientUid: currentUser.uid,
        patientName: payload.patientName,
        tokenNumber,
        category: 'Consultation',
        serviceName: payload.doctor.name,
        department: payload.doctor.department,
        status: 'waiting',
        priority: 'normal',
        position: prev.length + 1,
        avgMinutesPerVisit: payload.doctor.consultationMinutes,
        updatedAt: 'Just now',
      },
    ]);
    const totals = computeInvoiceTotals(payload.doctor.fee, 'Consultation');
    setInvoices((prev) => [
      {
        id: `INV-${Date.now().toString().slice(-6)}`,
        hospitalId: payload.hospitalId,
        patientUid: currentUser.uid,
        patientName: payload.patientName,
        category: 'Consultation',
        description: `${payload.doctor.department} Consultation — ${payload.doctor.name}`,
        ...totals,
        status: payload.payMode === 'UPI' ? 'paid' : 'pending',
        paymentMethod: payload.payMode === 'UPI' ? 'UPI (Demo)' : undefined,
        issuedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setNotifications((prev) => [
      {
        id: `not-${Date.now()}`,
        hospitalId: payload.hospitalId,
        targetRole: 'patient',
        title: `Appointment Confirmed — ${tokenNumber}`,
        message: `${payload.doctor.name} on ${payload.date} at ${payload.slot}.`,
        channel: 'In-App',
        read: false,
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    appendAudit('Booked appointment & generated token', `${tokenNumber} (${payload.doctor.name})`);
    return { ok: true, token: tokenNumber };
  };

  const handleCancelAppointment = async (id: string) => {
    const target = appointments.find((a) => a.id === id);
    if (apiConnected) {
      const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/appointments/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ actorName: currentUser?.name, actorRole: currentUser?.role }),
      });
      if (res.ok && res.data?.state) {
        applySnapshot(res.data.state);
        return;
      }
    }
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)));
    if (target) {
      setQueueTokens((prev) =>
        prev.map((t) =>
          t.hospitalId === target.hospitalId && t.tokenNumber === target.tokenNumber
            ? { ...t, status: 'cancelled', updatedAt: 'Just now' }
            : t
        )
      );
    }
    appendAudit('Cancelled appointment & queue token', target?.tokenNumber || id);
  };

  const handleRescheduleAppointment = async (
    id: string,
    date: string,
    slot: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (apiConnected) {
      const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/appointments/${id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ date, slot, actorName: currentUser?.name, actorRole: currentUser?.role }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      if (res.data?.state) applySnapshot(res.data.state);
      return { ok: true };
    }
    const target = appointments.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'Appointment not found.' };
    if (isSlotBlocked(blockedSlots, target.hospitalId, target.doctorId, date, slot)) {
      return { ok: false, error: 'Selected slot is blocked by the doctor.' };
    }
    if (hasSlotConflict(appointments.filter((a) => a.id !== id), target.hospitalId, target.doctorId, date, slot)) {
      return { ok: false, error: 'Selected slot is already booked.' };
    }
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, date, slot, status: 'rescheduled' } : a)));
    appendAudit('Rescheduled appointment', `${target.tokenNumber} → ${date} ${slot}`);
    return { ok: true };
  };

  const handlePayInvoice = async (invoice: Invoice, method: 'UPI' | 'Card' | 'Net Banking' | 'Wallet') => {
    const res = await fetch('/api/payments/verify-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: invoice.id, amount: invoice.total, method }),
    });
    const data = await res.json();
    if (res.ok && data.verified) {
      if (data.state) {
        applySnapshot(data.state as CareLinkStateSnapshot);
      } else {
        setInvoices((prev) =>
          prev.map((i) =>
            i.id === invoice.id
              ? { ...i, status: 'paid', paymentMethod: method, verificationMode: data.mode }
              : i
          )
        );
        appendAudit(`Verified payment (${method})`, invoice.id);
      }
    }
  };

  const handleCreateFacilityBooking = async (
    booking: Omit<FacilityBooking, 'id' | 'createdAt'> & {
      vehicleType?: ParkingVehicleType;
      parkingHours?: number;
      checkIn?: string;
      checkOut?: string;
    }
  ) => {
    if (apiConnected) {
      const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/facilities', {
        method: 'POST',
        body: JSON.stringify(booking),
      });
      if (res.ok && res.data?.state) {
        applySnapshot(res.data.state);
        return;
      }
    }
    let total = booking.amount;
    let subtotal = booking.amount;
    let tax = 0;
    if (booking.facilityType === 'parking' && booking.vehicleType && booking.parkingHours) {
      const est = computeParkingEstimate(booking.vehicleType, booking.parkingHours);
      subtotal = est.subtotal;
      tax = est.tax;
      total = est.total;
    } else if (booking.facilityType === 'accommodation' && booking.checkIn && booking.checkOut) {
      const est = computeAccommodationEstimate(booking.title, booking.checkIn, booking.checkOut);
      subtotal = est.subtotal;
      tax = est.tax;
      total = est.total;
    }
    setFacilityBookings((prev) => [
      {
        hospitalId: booking.hospitalId,
        patientUid: booking.patientUid,
        patientName: booking.patientName,
        facilityType: booking.facilityType,
        title: booking.title,
        details: booking.details,
        amount: total,
        status: booking.status,
        passCode: booking.passCode,
        id: `fac-${Date.now()}`,
        createdAt: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
    if (total > 0) {
      const categoryMap = {
        food: 'Food',
        parking: 'Parking',
        accommodation: 'Accommodation',
        wheelchair: 'Facility',
        charging: 'Facility',
      } as const;
      setInvoices((prev) => [
        {
          id: `INV-${Date.now().toString().slice(-6)}`,
          hospitalId: booking.hospitalId,
          patientUid: booking.patientUid,
          patientName: booking.patientName,
          category: categoryMap[booking.facilityType],
          description: `${booking.title} — ${booking.details.slice(0, 80)}`,
          subtotal,
          tax,
          total,
          status: 'pending',
          issuedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    }
    appendAudit(`Requested facility: ${booking.facilityType}`, booking.title);
  };

  const handleUpdateQueueToken = async (
    tokenId: string,
    patch: { status?: QueueStatus; category?: QueueCategory; delayNote?: string; paused?: boolean }
  ) => {
    if (apiConnected) {
      const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/queue/${tokenId}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...patch, actorName: currentUser?.name, actorRole: currentUser?.role }),
      });
      if (res.ok && res.data?.state) {
        applySnapshot(res.data.state);
        return;
      }
    }
    setQueueTokens((prev) =>
      prev.map((t) =>
        t.id === tokenId
          ? {
              ...t,
              ...patch,
              department: patch.category ?? t.department,
              serviceName: patch.category ? `${patch.category} Desk` : t.serviceName,
              updatedAt: new Date().toLocaleTimeString(),
            }
          : t
      )
    );
    appendAudit(`Queue token updated (${patch.status || patch.category || 'note'})`, tokenId);
  };

  const handleSignOut = async () => {
    if (currentUser?.isLiveFirebase) {
      await signOutUser().catch(() => undefined);
    }
    setCurrentUser(null);
    setPendingBookingIntent(null);
  };

  const activeHospital = hospitals.find((h) => h.id === currentUser?.hospitalId) || hospitals[0];

  const renderPortal = () => {
    if (!currentUser) {
      return (
        <PublicLanding
          hospitals={hospitals}
          doctors={doctors}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAuth={() => setAuthModalOpen(true)}
          onStartBooking={(hospitalId, doctorId) => {
            setPendingBookingIntent({ hospitalId, doctorId });
            setCurrentUser(DEMO_USERS[0]);
          }}
          onOpenAssistant={() => setAssistantOpen(true)}
        />
      );
    }

    if (currentUser.role === 'patient') {
      return (
        <PatientPortal
          user={currentUser}
          initialTab={pendingBookingIntent ? 'book' : 'overview'}
          initialHospitalId={pendingBookingIntent?.hospitalId}
          initialDoctorId={pendingBookingIntent?.doctorId}
          hospitals={hospitals}
          doctors={doctors}
          appointments={appointments}
          queueTokens={queueTokens}
          consultations={consultations}
          labOrders={labOrders}
          invoices={invoices}
          facilityBookings={facilityBookings}
          foodMenu={INITIAL_FOOD_MENU}
          familyMembers={familyMembers}
          notifications={notifications}
          tickets={tickets}
          blockedSlots={blockedSlots}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAssistant={() => setAssistantOpen(true)}
          onSwitchRole={() => setAuthModalOpen(true)}
          onSignOut={() => void handleSignOut()}
          onBookAppointment={handleBookAppointment}
          onCancelAppointment={handleCancelAppointment}
          onRescheduleAppointment={handleRescheduleAppointment}
          onPayInvoice={handlePayInvoice}
          onRequestRefund={async (id) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/invoices/${id}/refund-request`, { method: 'POST' });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'refund_requested' } : i)));
            appendAudit('Requested refund', id);
          }}
          onCreateFacilityBooking={handleCreateFacilityBooking}
          onCancelFacilityBooking={async (id) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/facilities/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'cancelled', actorName: currentUser.name, actorRole: currentUser.role }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setFacilityBookings((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'cancelled' } : f)));
            appendAudit('Cancelled facility request', id);
          }}
          onAddFamilyMember={async (member) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/family', {
                method: 'POST',
                body: JSON.stringify({ ...member, ownerUid: currentUser.uid }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setFamilyMembers((prev) => [
              ...prev,
              {
                ...member,
                id: `fam-${Date.now()}`,
                ownerUid: currentUser.uid,
                mrn: `CL-APX-${Math.floor(4900 + Math.random() * 999)}`,
              },
            ]);
          }}
          onMarkNotificationRead={async (id) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/notifications/${id}/read`, { method: 'PATCH' });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
          }}
          onCreateTicket={async (subject, category) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/tickets', {
                method: 'POST',
                body: JSON.stringify({
                  hospitalId: currentUser.hospitalId,
                  hospitalName: currentUser.hospitalName,
                  subject,
                  category,
                }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return { ok: true };
              }
              return { ok: false, error: res.error };
            }
            setTickets((prev) => [
              {
                id: `TKT-${Date.now().toString().slice(-4)}`,
                hospitalId: currentUser.hospitalId,
                hospitalName: currentUser.hospitalName,
                subject,
                category,
                status: 'open',
                createdAt: new Date().toISOString().slice(0, 10),
              },
              ...prev,
            ]);
            return { ok: true };
          }}
        />
      );
    }

    if (currentUser.role === 'doctor' || currentUser.role === 'consultant') {
      const doctorRecord = doctors.find((d) => d.name === currentUser.name) || doctors.find((d) => d.hospitalId === currentUser.hospitalId);
      return (
        <DoctorConsultantPortal
          user={currentUser}
          doctorId={doctorRecord?.id || 'doc-priya'}
          appointments={appointments}
          queueTokens={queueTokens}
          consultations={consultations}
          labOrders={labOrders}
          referrals={referrals}
          blockedSlots={blockedSlots}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAssistant={() => setAssistantOpen(true)}
          onSwitchRole={() => setAuthModalOpen(true)}
          onSignOut={() => void handleSignOut()}
          onUpdateTokenStatus={(tokenId, status) => void handleUpdateQueueToken(tokenId, { status })}
          onToggleBlockedSlot={async (slot) => {
            const docId = doctorRecord?.id || 'doc-priya';
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/blocked-slots/toggle', {
                method: 'POST',
                body: JSON.stringify({
                  hospitalId: currentUser.hospitalId,
                  doctorId: docId,
                  date: '*',
                  slot,
                }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setBlockedSlots((prev) => {
              const exists = prev.some(
                (b) => b.hospitalId === currentUser.hospitalId && b.doctorId === docId && b.date === '*' && b.slot === slot
              );
              if (exists) {
                return prev.filter(
                  (b) => !(b.hospitalId === currentUser.hospitalId && b.doctorId === docId && b.date === '*' && b.slot === slot)
                );
              }
              return [
                ...prev,
                { id: `blk-${Date.now()}`, hospitalId: currentUser.hospitalId, doctorId: docId, date: '*', slot },
              ];
            });
          }}
          onSaveConsultation={async (note, extras) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/consultations', {
                method: 'POST',
                body: JSON.stringify({
                  ...note,
                  labTestName: extras?.labTestName,
                  referralReason: extras?.referralReason,
                }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setConsultations((prev) => [{ ...note, id: `con-${Date.now()}` }, ...prev]);
            if (extras?.labTestName) {
              setLabOrders((prev) => [
                {
                  id: `lab-${Date.now()}`,
                  hospitalId: currentUser.hospitalId,
                  patientUid: 'demo-patient-1',
                  patientName: note.patientName,
                  patientMrn: note.patientMrn,
                  orderedBy: currentUser.name,
                  testName: extras.labTestName!,
                  category: 'Diagnostics',
                  sampleId: `SMP-APX-${Math.floor(9100 + Math.random() * 899)}`,
                  status: 'awaiting_sample',
                  version: 1,
                  updatedAt: new Date().toLocaleTimeString(),
                },
                ...prev,
              ]);
            }
            if (extras?.referralReason) {
              setReferrals((prev) => [
                {
                  id: `ref-${Date.now()}`,
                  hospitalId: currentUser.hospitalId,
                  patientName: note.patientName,
                  patientMrn: note.patientMrn,
                  fromDoctor: currentUser.name,
                  toConsultant: 'Dr. Arvind Menon',
                  department: 'Interventional Cardiology',
                  reason: extras.referralReason!,
                  notes: note.findings,
                  status: 'incoming',
                  date: new Date().toISOString().slice(0, 10),
                },
                ...prev,
              ]);
            }
            appendAudit('Finalized consultation & prescription', note.patientName);
          }}
          onUpdateReferral={async (id, status, recommendation) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/referrals/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status, recommendation, actorName: currentUser.name, actorRole: currentUser.role }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setReferrals((prev) => prev.map((r) => (r.id === id ? { ...r, status, recommendation } : r)));
          }}
        />
      );
    }

    if (currentUser.role === 'hospital_admin') {
      return (
        <HospitalAdminPortal
          user={currentUser}
          hospital={activeHospital}
          doctors={doctors}
          appointments={appointments}
          queueTokens={queueTokens}
          labOrders={labOrders}
          invoices={invoices}
          facilityBookings={facilityBookings}
          auditLogs={auditLogs}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAssistant={() => setAssistantOpen(true)}
          onSwitchRole={() => setAuthModalOpen(true)}
          onSignOut={() => void handleSignOut()}
          onAddBranch={async (branch) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(
                `/api/hospitals/${activeHospital.id}/branches`,
                {
                  method: 'POST',
                  body: JSON.stringify({ ...branch, actorName: currentUser.name, actorRole: currentUser.role }),
                }
              );
              if (!res.ok) return { ok: false, error: res.error };
              if (res.data?.state) applySnapshot(res.data.state);
              return { ok: true };
            }
            setHospitals((prev) =>
              prev.map((h) =>
                h.id === activeHospital.id
                  ? { ...h, branches: [...h.branches, { ...branch, id: `br-${Date.now()}` }] }
                  : h
              )
            );
            return { ok: true };
          }}
          onAddDoctor={async (docPayload) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/doctors', {
                method: 'POST',
                body: JSON.stringify({
                  ...docPayload,
                  hospitalId: activeHospital.id,
                  branchId: activeHospital.branches[0]?.id || 'br-main',
                  actorName: currentUser.name,
                  actorRole: currentUser.role,
                }),
              });
              if (!res.ok) return { ok: false, error: res.error };
              if (res.data?.state) applySnapshot(res.data.state);
              return { ok: true };
            }
            setDoctors((prev) => [
              ...prev,
              {
                ...docPayload,
                id: `doc-${Date.now()}`,
                hospitalId: activeHospital.id,
                branchId: activeHospital.branches[0]?.id || 'br-main',
                availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'],
                consultationMinutes: 15,
                rating: 4.8,
                bio: `${docPayload.title} specializing in ${docPayload.specialization}.`,
              },
            ]);
            return { ok: true };
          }}
        />
      );
    }

    if (currentUser.role === 'super_admin') {
      return (
        <SuperAdminPortal
          user={currentUser}
          hospitals={hospitals}
          tickets={tickets}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAssistant={() => setAssistantOpen(true)}
          onSwitchRole={() => setAuthModalOpen(true)}
          onSignOut={() => void handleSignOut()}
          onUpdateHospitalStatus={async (id, status) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/hospitals/${id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ verificationStatus: status, actorName: currentUser.name, actorRole: currentUser.role }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setHospitals((prev) => prev.map((h) => (h.id === id ? { ...h, verificationStatus: status } : h)));
            appendAudit(`Hospital tenant status changed to ${status}`, id);
          }}
          onRegisterHospital={async (hospPayload) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/hospitals', {
                method: 'POST',
                body: JSON.stringify({ ...hospPayload, actorName: currentUser.name, actorRole: currentUser.role }),
              });
              if (!res.ok) return { ok: false, error: res.error };
              if (res.data?.state) applySnapshot(res.data.state);
              return { ok: true };
            }
            setHospitals((prev) => [
              ...prev,
              {
                ...hospPayload,
                id: `hosp-${Date.now()}`,
                location: `${hospPayload.city}, India`,
                imageUrl: '/src/assets/images/hospital_apex_metro_1797668989363.jpg',
                hours: '24/7 Emergency · OPD 8:00 AM – 8:00 PM',
                specializations: ['Cardiology', 'General Medicine'],
                facilities: ['Wheelchair', 'Parking'],
                minFee: 600,
                maxFee: 1800,
                availableDoctors: 0,
                bedOccupancy: 64,
                rating: 4.5,
                verificationStatus: 'pending',
                monthlyRevenue: 0,
                branches: [
                  {
                    id: `br-${Date.now()}`,
                    name: `${hospPayload.city} Main Campus`,
                    address: hospPayload.address,
                    phone: hospPayload.phone,
                    hours: '24/7',
                  },
                ],
                isDemo: true,
              },
            ]);
            return { ok: true };
          }}
          onUpdateTicketStatus={async (id, status) => {
            if (apiConnected) {
              const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/tickets/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status }),
              });
              if (res.ok && res.data?.state) {
                applySnapshot(res.data.state);
                return;
              }
            }
            setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
          }}
        />
      );
    }

    return (
      <StaffLabPortal
        user={currentUser}
        queueTokens={queueTokens}
        labOrders={labOrders}
        invoices={invoices}
        facilityBookings={facilityBookings}
        nursingTasks={nursingTasks}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onSwitchRole={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
        onRegisterWalkIn={async (name: string, category: QueueCategory, priority: QueuePriority) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>('/api/queue/walkin', {
              method: 'POST',
              body: JSON.stringify({
                hospitalId: currentUser.hospitalId,
                patientName: name,
                category,
                priority,
                actorName: currentUser.name,
                actorRole: currentUser.role,
              }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return;
            }
          }
          const tokenNumber = generateQueueTokenNumber(
            category,
            queueTokens.filter((t) => t.category === category).length
          );
          setQueueTokens((prev) => [
            ...prev,
            {
              id: `tok-${Date.now()}`,
              hospitalId: currentUser.hospitalId,
              patientUid: `walkin-${Date.now()}`,
              patientName: name,
              tokenNumber,
              category,
              serviceName: `${category} Desk`,
              department: category,
              status: 'waiting',
              priority,
              position: prev.length + 1,
              avgMinutesPerVisit: 8,
              updatedAt: new Date().toLocaleTimeString(),
            },
          ]);
          appendAudit('Registered walk-in token', `${tokenNumber} (${priority})`);
        }}
        onUpdateTokenStatus={(tokenId, status) => void handleUpdateQueueToken(tokenId, { status })}
        onTransferToken={(tokenId, category, delayNote) =>
          void handleUpdateQueueToken(tokenId, { category, delayNote })
        }
        onUpdateLabOrder={async (id, patch) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/labs/${id}`, {
              method: 'PATCH',
              body: JSON.stringify({
                ...patch,
                actorName: currentUser.name,
                actorRole: currentUser.role,
              }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return { ok: true };
            }
            return { ok: false, error: res.error };
          }
          setLabOrders((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
          appendAudit(`Lab order updated: ${patch.status || 'edit'}`, id);
          return { ok: true };
        }}
        onMarkInvoicePaidOffline={async (id) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/invoices/${id}/mark-paid-offline`, {
              method: 'POST',
              body: JSON.stringify({ actorName: currentUser.name }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return;
            }
          }
          setInvoices((prev) =>
            prev.map((i) => (i.id === id ? { ...i, status: 'paid', paymentMethod: 'Offline Desk' } : i))
          );
        }}
        onProcessRefund={async (id) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/invoices/${id}/refund`, {
              method: 'POST',
              body: JSON.stringify({ actorName: currentUser.name }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return;
            }
          }
          setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'refunded' } : i)));
        }}
        onUpdateFacilityStatus={async (id, status, staff) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/facilities/${id}`, {
              method: 'PATCH',
              body: JSON.stringify({
                status,
                assignedStaff: staff,
                actorName: currentUser.name,
                actorRole: currentUser.role,
              }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return;
            }
          }
          setFacilityBookings((prev) =>
            prev.map((f) => (f.id === id ? { ...f, status, assignedStaff: staff || f.assignedStaff } : f))
          );
        }}
        onUpdateNursingTask={async (id, status, vitals) => {
          if (apiConnected) {
            const res = await apiRequest<{ ok: boolean; state: CareLinkStateSnapshot }>(`/api/nursing/${id}`, {
              method: 'PATCH',
              body: JSON.stringify({ status, vitals, actorName: currentUser.name, actorRole: currentUser.role }),
            });
            if (res.ok && res.data?.state) {
              applySnapshot(res.data.state);
              return;
            }
          }
          setNursingTasks((prev) =>
            prev.map((n) => (n.id === id ? { ...n, status, vitals: vitals || n.vitals } : n))
          );
        }}
      />
    );
  };

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {renderPortal()}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSelectUser={(u) => {
          setPendingBookingIntent(null);
          setCurrentUser(u);
        }}
      />
      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        role={currentUser?.role || 'patient'}
        hospitalName={activeHospital?.name || 'CareLink Network'}
      />
    </ErrorBoundary>
  );
}
