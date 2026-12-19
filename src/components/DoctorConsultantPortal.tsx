import { useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  Clock,
  ClipboardPlus,
  FlaskConical,
  Share2,
  Calendar,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { PortalShell, type NavTab } from './PortalShell';
import type {
  Appointment,
  BlockedDoctorSlot,
  ConsultationNote,
  DemoUserProfile,
  LabOrder,
  QueueToken,
  Referral,
} from '../types/carelink';
import { filterByTenant, isSlotBlocked, sortQueueTokens } from '../lib/carelinkLogic';

interface DoctorConsultantPortalProps {
  user: DemoUserProfile;
  doctorId: string;
  appointments: Appointment[];
  queueTokens: QueueToken[];
  consultations: ConsultationNote[];
  labOrders: LabOrder[];
  referrals: Referral[];
  blockedSlots: BlockedDoctorSlot[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  onUpdateTokenStatus: (tokenId: string, status: QueueToken['status']) => void;
  onToggleBlockedSlot: (slot: string) => Promise<void> | void;
  onSaveConsultation: (
    note: Omit<ConsultationNote, 'id'>,
    extras?: { labTestName?: string; referralReason?: string }
  ) => Promise<void> | void;
  onUpdateReferral: (id: string, status: Referral['status'], recommendation?: string) => void;
}

export function DoctorConsultantPortal({
  user,
  doctorId,
  appointments,
  queueTokens,
  consultations,
  labOrders,
  referrals,
  blockedSlots,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  onUpdateTokenStatus,
  onToggleBlockedSlot,
  onSaveConsultation,
  onUpdateReferral,
}: DoctorConsultantPortalProps) {
  const isConsultant = user.role === 'consultant';
  const [activeTab, setActiveTab] = useState(isConsultant ? 'referrals' : 'dashboard');
  const [feedback, setFeedback] = useState<string | null>(null);

  const tenantAppointments = filterByTenant(appointments, user.role, user.hospitalId);
  const tenantQueue = sortQueueTokens(filterByTenant(queueTokens, user.role, user.hospitalId));
  const tenantReferrals = filterByTenant(referrals, user.role, user.hospitalId);
  const tenantLabs = filterByTenant(labOrders, user.role, user.hospitalId).filter((l) => l.status === 'approved');
  const tenantConsults = filterByTenant(consultations, user.role, user.hospitalId);

  const uniquePatients = Array.from(
    new Map(
      tenantAppointments.map((a) => [a.patientMrn, { name: a.patientName, mrn: a.patientMrn }])
    ).values()
  );

  // Consultation form state
  const [selectedPatientMrn, setSelectedPatientMrn] = useState(uniquePatients[0]?.mrn || 'CL-APX-4821');
  const [conSymptoms, setConSymptoms] = useState('');
  const [conFindings, setConFindings] = useState('');
  const [conDiagnosis, setConDiagnosis] = useState('');
  const [conRx, setConRx] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [labTestName, setLabTestName] = useState('');
  const [refReason, setRefReason] = useState('');

  // Consultant recommendation
  const [recNotes, setRecNotes] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const tabs: NavTab[] = isConsultant
    ? [
        { id: 'referrals', label: 'Specialist Referrals', icon: <Share2 className="w-4 h-4" />, badge: tenantReferrals.filter((r) => r.status === 'incoming').length },
        { id: 'records', label: 'Consultation History', icon: <ClipboardPlus className="w-4 h-4" /> },
        { id: 'labs', label: 'Approved Lab Reports', icon: <FlaskConical className="w-4 h-4" /> },
      ]
    : [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'queue', label: 'Patient Queue', icon: <Clock className="w-4 h-4" />, badge: tenantQueue.filter((t) => ['waiting', 'approaching'].includes(t.status)).length },
        { id: 'consult', label: 'Consultations & Rx', icon: <ClipboardPlus className="w-4 h-4" /> },
        { id: 'records', label: 'Consultation History', icon: <ClipboardPlus className="w-4 h-4" /> },
        { id: 'labs', label: 'Approved Reports', icon: <FlaskConical className="w-4 h-4" /> },
        { id: 'referrals', label: 'Referrals', icon: <Share2 className="w-4 h-4" /> },
        { id: 'schedule', label: 'Schedule & Leave', icon: <Calendar className="w-4 h-4" /> },
      ];

  const handleSaveConsult = async (e: FormEvent) => {
    e.preventDefault();
    if (!conDiagnosis.trim()) return;
    const chosen =
      uniquePatients.find((p) => p.mrn === selectedPatientMrn) || {
        name: 'Ananya Rao',
        mrn: selectedPatientMrn || 'CL-APX-4821',
      };
    await onSaveConsultation(
      {
        hospitalId: user.hospitalId,
        patientName: chosen.name,
        patientMrn: chosen.mrn,
        doctorName: user.name,
        department: user.department || 'Cardiology',
        date: new Date().toISOString().slice(0, 10),
        symptoms: conSymptoms.trim() || 'Reviewed during outpatient visit',
        findings: conFindings.trim() || 'Vitals within normal outpatient baseline',
        diagnosis: conDiagnosis.trim(),
        prescription: conRx
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        followUpDate: followUpDate || undefined,
      },
      {
        labTestName: labTestName.trim() || undefined,
        referralReason: refReason.trim() || undefined,
      }
    );
    setConSymptoms('');
    setConFindings('');
    setConDiagnosis('');
    setConRx('');
    setFollowUpDate('');
    setLabTestName('');
    setRefReason('');
    showToast(`Consultation finalized for ${chosen.name} (${chosen.mrn}).`);
  };

  const nextWaiting = tenantQueue.find((t) => ['waiting', 'approaching', 'registered'].includes(t.status));

  return (
    <PortalShell
      user={user}
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      title={isConsultant ? 'Consultant Workspace' : 'Doctor Portal'}
      subtitle={`${user.department || 'Clinical Care'} · ${user.hospitalName}`}
      darkMode={darkMode}
      onToggleTheme={onToggleTheme}
      onOpenAssistant={onOpenAssistant}
      onSwitchRole={onSwitchRole}
      onSignOut={onSignOut}
    >
      {feedback && (
        <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-[#0D9488]/30 text-sm text-[#0F766E] dark:text-teal-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Today's Appointments", value: tenantAppointments.length },
              { label: 'Waiting Patients', value: tenantQueue.filter((t) => ['waiting', 'approaching'].includes(t.status)).length },
              { label: 'Completed Visits', value: tenantAppointments.filter((a) => a.status === 'completed').length },
              { label: 'Approved Lab Reports', value: tenantLabs.length },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5">
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{kpi.label}</p>
                <p className="text-3xl font-bold text-[#102B42] dark:text-white mt-1 tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#102B42] dark:text-white mb-4">Assigned Appointments</h2>
            <div className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
              {tenantAppointments.map((a) => (
                <div key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#102B42] dark:text-white">{a.patientName} ({a.patientMrn})</p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{a.date} · {a.slot} · {a.reason}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs capitalize text-[#5B6B7F] dark:text-slate-400">{a.status.replace('_', ' ')}</span>
                    <span className="font-mono text-xs text-[#0D9488] tabular-nums">{a.tokenNumber}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Live Consultation Queue</h2>
              <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
                Emergency triage tokens always take precedence over routine waiting order.
              </p>
            </div>
            {nextWaiting && (
              <button
                type="button"
                onClick={() => {
                  onUpdateTokenStatus(nextWaiting.id, 'called');
                  showToast(`Called next patient: ${nextWaiting.tokenNumber} (${nextWaiting.patientName}).`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Call Next ({nextWaiting.tokenNumber})</span>
              </button>
            )}
          </div>
          <div className="space-y-3">
            {tenantQueue.map((t) => (
              <div key={t.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#0D9488]">
                    {t.tokenNumber} · {t.priority === 'emergency_triage' ? 'EMERGENCY TRIAGE' : t.priority} · {t.status.replace('_', ' ')}
                  </p>
                  <h3 className="text-base font-bold text-[#102B42] dark:text-white mt-0.5">{t.patientName}</h3>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
                    {t.category} · {t.serviceName}
                    {t.delayNote ? ` · Delay: ${t.delayNote}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {t.status !== 'completed' && t.status !== 'cancelled' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTokenStatus(t.id, 'called');
                          showToast(`Called token ${t.tokenNumber}.`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-medium"
                      >
                        Call
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTokenStatus(t.id, 'in_service');
                          showToast(`Started consultation for ${t.tokenNumber}.`);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-xs font-medium"
                      >
                        In Service
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTokenStatus(t.id, 'completed');
                          showToast(`Completed ${t.tokenNumber}.`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-medium"
                      >
                        Complete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'consult' && (
        <form onSubmit={(e) => void handleSaveConsult(e)} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 sm:p-8 max-w-3xl space-y-4">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Record Consultation & Orders</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-pat" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Select Patient</label>
              <select
                id="c-pat"
                value={selectedPatientMrn}
                onChange={(e) => setSelectedPatientMrn(e.target.value)}
                className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
              >
                {uniquePatients.length > 0 ? (
                  uniquePatients.map((p) => (
                    <option key={p.mrn} value={p.mrn}>
                      {p.name} ({p.mrn})
                    </option>
                  ))
                ) : (
                  <option value="CL-APX-4821">Ananya Rao (CL-APX-4821)</option>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="c-fu" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Follow-Up Date (optional)</label>
              <input
                id="c-fu"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-sym" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Symptoms</label>
              <textarea id="c-sym" rows={2} value={conSymptoms} onChange={(e) => setConSymptoms(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="c-fnd" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Clinical Findings</label>
              <textarea id="c-fnd" rows={2} value={conFindings} onChange={(e) => setConFindings(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="c-dx" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Diagnosis (Required)</label>
            <input id="c-dx" required value={conDiagnosis} onChange={(e) => setConDiagnosis(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="c-rx" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Prescription (one line per item)</label>
            <textarea id="c-rx" rows={3} value={conRx} onChange={(e) => setConRx(e.target.value)} placeholder="Tab. Aspirin 75mg OD after breakfast" className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-lab" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Order Lab Investigation (optional)</label>
              <input id="c-lab" placeholder="e.g., Complete Blood Count (CBC)" value={labTestName} onChange={(e) => setLabTestName(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="c-ref" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Refer to Specialist (optional reason)</label>
              <input id="c-ref" placeholder="e.g., Echocardiogram review" value={refReason} onChange={(e) => setRefReason(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="px-6 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]">
            Finalize Consultation
          </button>
        </form>
      )}

      {activeTab === 'records' && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Authorized Consultation History</h2>
          {tenantConsults.map((c) => (
            <div key={c.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 space-y-2">
              <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{c.date} · {c.patientName} ({c.patientMrn})</p>
              <h3 className="text-base font-bold text-[#102B42] dark:text-white">{c.diagnosis}</h3>
              <p className="text-sm text-[#5B6B7F] dark:text-slate-300">{c.findings}</p>
              {c.prescription.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-[#172B3A] dark:text-slate-200 space-y-0.5">
                  {c.prescription.map((rx) => (
                    <li key={rx}>{rx}</li>
                  ))}
                </ul>
              )}
              {c.followUpDate && (
                <p className="text-xs text-[#0D9488] font-medium">Follow-up scheduled: {c.followUpDate}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'labs' && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Approved Laboratory Reports</h2>
          {tenantLabs.map((l) => (
            <div key={l.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5">
              <p className="text-xs font-mono text-[#0D9488]">{l.sampleId} · Verified by {l.reviewerName}</p>
              <h3 className="text-base font-bold text-[#102B42] dark:text-white mt-1">{l.testName} — {l.patientName}</h3>
              <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1 tabular-nums">{l.resultValue} {l.unit} (Ref: {l.referenceRange})</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'referrals' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Specialist Referrals</h2>
          {tenantReferrals.map((r) => (
            <div key={r.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap justify-between gap-2 text-xs text-[#5B6B7F] dark:text-slate-300">
                <span>{r.fromDoctor} → {r.toConsultant} · {r.department}</span>
                <span className="font-semibold text-[#0D9488] capitalize">{r.status}</span>
              </div>
              <h3 className="text-base font-bold text-[#102B42] dark:text-white">{r.patientName} ({r.patientMrn})</h3>
              <p className="text-sm text-[#5B6B7F] dark:text-slate-300">{r.reason}</p>
              {r.recommendation && (
                <p className="text-sm text-[#0D9488]">Recommendation: {r.recommendation}</p>
              )}
              {isConsultant && r.status === 'incoming' && (
                <div className="pt-3 border-t border-[#E5EAF0] dark:border-[#1E3A52] space-y-3">
                  <input
                    value={recNotes[r.id] || ''}
                    onChange={(e) => setRecNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    placeholder="Specialist recommendation note..."
                    className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateReferral(r.id, 'accepted', recNotes[r.id] || 'Accepted for specialist review');
                        showToast(`Accepted referral for ${r.patientName}.`);
                      }}
                      className="px-4 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      Accept Referral
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateReferral(r.id, 'rejected', recNotes[r.id] || 'Redirected to primary department');
                        showToast(`Declined referral for ${r.patientName}.`);
                      }}
                      className="px-4 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'schedule' && (
        <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-4 max-w-xl">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Block Unavailable Slots</h2>
          <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
            Changes sync immediately to the Patient Portal booking wizard so blocked slots cannot be booked.
          </p>
          <div className="flex flex-wrap gap-2">
            {['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '04:30 PM'].map((slot) => {
              const blocked = isSlotBlocked(blockedSlots, user.hospitalId, doctorId, '2026-12-20', slot);
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    void onToggleBlockedSlot(slot);
                    showToast(blocked ? `Re-opened ${slot} for booking.` : `Blocked ${slot} for booking.`);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-medium border tabular-nums transition-colors ${
                    blocked
                      ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-[#E5EAF0] dark:border-[#1E3A52] hover:border-[#0D9488]'
                  }`}
                >
                  {slot} {blocked ? '(Blocked)' : '(Open)'}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
