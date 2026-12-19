import { useState, type FormEvent } from 'react';
import {
  Clock,
  FlaskConical,
  ShieldCheck,
  CreditCard,
  Accessibility,
  Activity,
  CheckCircle2,
  UserPlus,
  Play,
  AlertCircle,
} from 'lucide-react';
import { PortalShell, type NavTab } from './PortalShell';
import type {
  DemoUserProfile,
  FacilityBooking,
  Invoice,
  LabOrder,
  NursingTask,
  QueueCategory,
  QueuePriority,
  QueueToken,
} from '../types/carelink';
import {
  canPublishLabReport,
  evaluateAbnormalFlag,
  filterByTenant,
  formatINR,
  sortQueueTokens,
} from '../lib/carelinkLogic';

interface StaffLabPortalProps {
  user: DemoUserProfile;
  queueTokens: QueueToken[];
  labOrders: LabOrder[];
  invoices: Invoice[];
  facilityBookings: FacilityBooking[];
  nursingTasks: NursingTask[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  onRegisterWalkIn: (name: string, category: QueueCategory, priority: QueuePriority) => void;
  onUpdateTokenStatus: (tokenId: string, status: QueueToken['status']) => void;
  onTransferToken: (tokenId: string, category: QueueCategory, delayNote?: string) => void;
  onUpdateLabOrder: (
    id: string,
    patch: Partial<LabOrder>
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string } | void;
  onMarkInvoicePaidOffline: (id: string) => void;
  onProcessRefund: (id: string) => void;
  onUpdateFacilityStatus: (id: string, status: FacilityBooking['status'], staff?: string) => void;
  onUpdateNursingTask: (id: string, status: NursingTask['status'], vitals?: string) => void;
}

const QUEUE_CATEGORIES: QueueCategory[] = [
  'Reception',
  'Consultation',
  'Laboratory',
  'Blood Collection',
  'Radiology',
  'Pharmacy',
  'Billing',
  'Discharge',
];

export function StaffLabPortal({
  user,
  queueTokens,
  labOrders,
  invoices,
  facilityBookings,
  nursingTasks,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  onRegisterWalkIn,
  onUpdateTokenStatus,
  onTransferToken,
  onUpdateLabOrder,
  onMarkInvoicePaidOffline,
  onProcessRefund,
  onUpdateFacilityStatus,
  onUpdateNursingTask,
}: StaffLabPortalProps) {
  const defaultTab =
    user.role === 'lab_tech' || user.role === 'lab_verifier'
      ? 'lab'
      : user.role === 'billing'
        ? 'billing'
        : user.role === 'facility_staff'
          ? 'facilities'
          : user.role === 'nurse'
            ? 'nursing'
            : 'queue';

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [walkInName, setWalkInName] = useState('');
  const [walkInCat, setWalkInCat] = useState<QueueCategory>('Consultation');
  const [walkInPriority, setWalkInPriority] = useState<QueuePriority>('normal');
  const [resultDrafts, setResultDrafts] = useState<Record<string, string>>({});
  const [vitalsDrafts, setVitalsDrafts] = useState<Record<string, string>>({});
  const [delayDrafts, setDelayDrafts] = useState<Record<string, string>>({});
  const [queuePaused, setQueuePaused] = useState(false);

  const tenantQueue = sortQueueTokens(filterByTenant(queueTokens, user.role, user.hospitalId));
  const tenantLabs = filterByTenant(labOrders, user.role, user.hospitalId);
  const tenantInvoices = filterByTenant(invoices, user.role, user.hospitalId);
  const tenantFacilities = filterByTenant(facilityBookings, user.role, user.hospitalId);
  const tenantNursing = filterByTenant(nursingTasks, user.role, user.hospitalId);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4500);
  };

  const tabs: NavTab[] = [
    ...(user.role === 'receptionist' || user.role === 'super_admin'
      ? [{ id: 'queue', label: 'Virtual Queue Desk', icon: <Clock className="w-4 h-4" />, badge: tenantQueue.filter((t) => ['waiting', 'approaching'].includes(t.status)).length }]
      : []),
    ...(user.role === 'nurse' || user.role === 'super_admin'
      ? [{ id: 'nursing', label: 'Ward & Vitals', icon: <Activity className="w-4 h-4" /> }]
      : []),
    ...(user.role === 'billing' || user.role === 'super_admin'
      ? [{ id: 'billing', label: 'Billing & Refunds', icon: <CreditCard className="w-4 h-4" /> }]
      : []),
    ...(user.role === 'facility_staff' || user.role === 'super_admin'
      ? [{ id: 'facilities', label: 'Facility Requests', icon: <Accessibility className="w-4 h-4" /> }]
      : []),
    ...(user.role === 'lab_tech' || user.role === 'lab_verifier' || user.role === 'super_admin'
      ? [
          {
            id: 'lab',
            label: user.role === 'lab_verifier' ? 'Verifier Sign-Off' : 'Lab Operations',
            icon: user.role === 'lab_verifier' ? <ShieldCheck className="w-4 h-4" /> : <FlaskConical className="w-4 h-4" />,
            badge: tenantLabs.filter((l) => l.status === 'pending_verification').length,
          },
        ]
      : []),
  ];

  const handleWalkIn = (e: FormEvent) => {
    e.preventDefault();
    if (walkInName.trim().length < 2) return;
    onRegisterWalkIn(walkInName.trim(), walkInCat, walkInPriority);
    showToast(`Walk-in token generated for ${walkInName.trim()}.`);
    setWalkInName('');
  };

  const nextWaiting = tenantQueue.find((t) => ['waiting', 'approaching', 'registered'].includes(t.status));

  return (
    <PortalShell
      user={user}
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      title={`${user.roleLabel} Portal`}
      subtitle={`${user.department || 'Operations'} · ${user.hospitalName}`}
      darkMode={darkMode}
      onToggleTheme={onToggleTheme}
      onOpenAssistant={onOpenAssistant}
      onSwitchRole={onSwitchRole}
      onSignOut={onSignOut}
    >
      {feedback && (
        <div
          className={`mb-6 flex items-center gap-2 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'err'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-teal-50 dark:bg-teal-950/40 border-[#0D9488]/30 text-[#0F766E] dark:text-teal-200'
          }`}
        >
          {feedback.type === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {activeTab === 'queue' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Hospital Queue Control Board</h2>
              <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
                Emergency triage tokens always take priority ahead of normal waiting order.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {nextWaiting && !queuePaused && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateTokenStatus(nextWaiting.id, 'called');
                    showToast(`Called next token: ${nextWaiting.tokenNumber} (${nextWaiting.patientName}).`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Call Next ({nextWaiting.tokenNumber})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setQueuePaused((v) => !v);
                  showToast(queuePaused ? 'Queue resumed.' : 'Queue paused temporarily.');
                }}
                className="px-4 py-2 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-xs font-semibold"
              >
                {queuePaused ? 'Resume Queue' : 'Pause Queue'}
              </button>
            </div>
          </div>

          <form onSubmit={handleWalkIn} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="wi-name" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Walk-in Patient</label>
              <input id="wi-name" required value={walkInName} onChange={(e) => setWalkInName(e.target.value)} placeholder="Patient name" className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="wi-cat" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Service Category</label>
              <select id="wi-cat" value={walkInCat} onChange={(e) => setWalkInCat(e.target.value as QueueCategory)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                {QUEUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wi-pri" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Priority</label>
              <select id="wi-pri" value={walkInPriority} onChange={(e) => setWalkInPriority(e.target.value as QueuePriority)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                <option value="normal">Normal</option>
                <option value="priority">Senior / Priority</option>
                <option value="emergency_triage">Emergency Triage</option>
              </select>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]">
              <UserPlus className="w-4 h-4" />
              <span>Issue Token</span>
            </button>
          </form>

          <div className="space-y-3">
            {tenantQueue.map((t) => (
              <div key={t.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#0D9488]">
                      {t.tokenNumber} · {t.category} · {t.priority === 'emergency_triage' ? 'EMERGENCY TRIAGE' : t.priority}
                    </p>
                    <p className="text-base font-bold text-[#102B42] dark:text-white mt-0.5">{t.patientName}</p>
                    <p className="text-xs text-[#5B6B7F] dark:text-slate-300 capitalize">
                      Status: {t.status.replace('_', ' ')}
                      {t.delayNote ? ` · Delay note: ${t.delayNote}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {t.status !== 'completed' && t.status !== 'cancelled' && (
                      <>
                        <button type="button" onClick={() => onUpdateTokenStatus(t.id, 'called')} className="px-3 py-1.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-medium">
                          Call / Recall
                        </button>
                        <button type="button" onClick={() => onUpdateTokenStatus(t.id, 'completed')} className="px-3 py-1.5 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-xs font-medium">
                          Mark Completed
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {t.status !== 'completed' && t.status !== 'cancelled' && (
                  <div className="pt-3 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex flex-wrap gap-2 items-center">
                    <select
                      aria-label={`Transfer ${t.tokenNumber} to service`}
                      value={t.category}
                      onChange={(e) => {
                        const targetCat = e.target.value as QueueCategory;
                        onTransferToken(t.id, targetCat);
                        showToast(`Transferred ${t.tokenNumber} to ${targetCat}.`);
                      }}
                      className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-2.5 py-1 text-xs"
                    >
                      {QUEUE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>Transfer → {cat}</option>
                      ))}
                    </select>
                    <input
                      value={delayDrafts[t.id] || ''}
                      onChange={(e) => setDelayDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Add delay note..."
                      className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-2.5 py-1 text-xs flex-1 min-w-[160px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const note = delayDrafts[t.id]?.trim();
                        if (!note) return;
                        onTransferToken(t.id, t.category, note);
                        setDelayDrafts((prev) => ({ ...prev, [t.id]: '' }));
                        showToast(`Saved delay note for ${t.tokenNumber}.`);
                      }}
                      className="px-3 py-1 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-xs font-medium hover:border-[#0D9488]"
                    >
                      Save Note
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'lab' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#102B42] dark:text-white">
              {user.role === 'lab_verifier' ? 'Lab Report Verification Queue' : 'Laboratory Sample Processing'}
            </h2>
            <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-1">
              Safety Gate: Technicians submit results to pending verification only. Authorized Lab Report Verifiers must sign off before publication.
            </p>
          </div>
          {tenantLabs.map((lab) => {
            const canApprove = canPublishLabReport(user.role, lab.status);
            return (
              <div key={lab.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#0D9488]">{lab.sampleId} · v{lab.version}</span>
                  <span className={`font-semibold capitalize ${lab.isAbnormal ? 'text-amber-600 dark:text-amber-300' : 'text-[#5B6B7F] dark:text-slate-300'}`}>
                    {lab.status.replace('_', ' ')}{lab.isAbnormal ? ' · ABNORMAL FLAG' : ''}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">
                  {lab.testName} — {lab.patientName} ({lab.patientMrn})
                </h3>
                <p className="text-sm text-[#5B6B7F] dark:text-slate-300 tabular-nums">
                  {lab.resultValue ? `Result: ${lab.resultValue} ${lab.unit || ''}` : 'Result not entered yet'} · Reference Range: {lab.referenceRange || 'Standard'}
                </p>

                {user.role === 'lab_tech' && !['approved', 'pending_verification'].includes(lab.status) && (
                  <div className="pt-3 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex flex-wrap gap-2 items-center">
                    {lab.status === 'awaiting_sample' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onUpdateLabOrder(lab.id, { status: 'collected' });
                          if (res && !res.ok) showToast(res.error || 'Could not update sample.', 'err');
                          else showToast(`Sample ${lab.sampleId} marked collected.`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#102B42] text-white text-xs font-medium"
                      >
                        Mark Collected
                      </button>
                    )}
                    <input
                      value={resultDrafts[lab.id] || ''}
                      onChange={(e) => setResultDrafts((prev) => ({ ...prev, [lab.id]: e.target.value }))}
                      placeholder="Enter numeric result"
                      className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const val = resultDrafts[lab.id]?.trim();
                        if (!val) return;
                        const abnormal = evaluateAbnormalFlag(val, lab.numericMin, lab.numericMax);
                        const res = await onUpdateLabOrder(lab.id, {
                          resultValue: val,
                          isAbnormal: abnormal,
                          status: 'pending_verification',
                          updatedAt: new Date().toLocaleTimeString(),
                        });
                        if (res && !res.ok) {
                          showToast(res.error || 'Failed to submit result.', 'err');
                        } else {
                          showToast(`Submitted ${lab.sampleId} for verifier review.`);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      Send for Verification
                    </button>
                  </div>
                )}

                {canApprove && (
                  <div className="pt-3 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onUpdateLabOrder(lab.id, {
                          status: 'approved',
                          reviewerName: user.name,
                          updatedAt: new Date().toLocaleTimeString(),
                        });
                        if (res && !res.ok) {
                          showToast(res.error || 'Approval blocked by safety gate.', 'err');
                        } else {
                          showToast(`Approved & published ${lab.sampleId} to patient portal.`);
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      Approve & Digital Sign-Off
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onUpdateLabOrder(lab.id, {
                          status: 'correction_requested',
                          reviewerName: user.name,
                          version: lab.version + 1,
                        });
                        if (res && !res.ok) showToast(res.error || 'Update failed.', 'err');
                        else showToast(`Requested correction on ${lab.sampleId}.`);
                      }}
                      className="px-4 py-2 rounded-lg border border-amber-300 text-amber-800 dark:text-amber-200 text-xs font-medium"
                    >
                      Request Correction
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await onUpdateLabOrder(lab.id, { status: 'rejected', reviewerName: user.name });
                        if (res && !res.ok) showToast(res.error || 'Update failed.', 'err');
                        else showToast(`Rejected sample ${lab.sampleId}.`);
                      }}
                      className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'nursing' && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Assigned Ward Tasks & Vitals</h2>
          {tenantNursing.map((t) => (
            <div key={t.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#0D9488]">{t.ward} · Bed {t.bed} · {t.status.replace('_', ' ')}</p>
                  <h3 className="text-base font-bold text-[#102B42] dark:text-white mt-0.5">{t.patientName} — {t.task}</h3>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-1">{t.doctorInstruction}</p>
                  <p className="text-xs font-mono text-[#172B3A] dark:text-slate-200 mt-1">{t.vitals}</p>
                </div>
                {t.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => {
                      const updatedVitals = vitalsDrafts[t.id]?.trim();
                      onUpdateNursingTask(t.id, 'completed', updatedVitals || undefined);
                      setVitalsDrafts((prev) => ({ ...prev, [t.id]: '' }));
                      showToast(`Completed task for ${t.patientName}.`);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold shrink-0"
                  >
                    Mark Done
                  </button>
                )}
              </div>
              {t.status !== 'completed' && (
                <div className="pt-3 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex flex-wrap gap-2">
                  <input
                    value={vitalsDrafts[t.id] || ''}
                    onChange={(e) => setVitalsDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Record updated vitals (e.g., BP 118/76 · HR 72 · SpO2 99%)"
                    className="flex-1 min-w-[220px] rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = vitalsDrafts[t.id]?.trim();
                      if (!val) return;
                      onUpdateNursingTask(t.id, 'in_progress', val);
                      setVitalsDrafts((prev) => ({ ...prev, [t.id]: '' }));
                      showToast(`Recorded vitals for ${t.patientName}.`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-medium"
                  >
                    Save Vitals
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[#E5EAF0] dark:border-[#1E3A52] text-left text-xs text-[#5B6B7F]">
              <tr>
                <th className="py-3 px-4">Invoice</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
              {tenantInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3.5 px-4 font-mono text-xs">{inv.id}</td>
                  <td className="py-3.5 px-4">{inv.patientName} · {inv.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{formatINR(inv.total)}</td>
                  <td className="py-3.5 px-4 capitalize text-xs font-semibold text-[#0D9488]">{inv.status.replace('_', ' ')}</td>
                  <td className="py-3.5 px-4 text-right">
                    {inv.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkInvoicePaidOffline(inv.id);
                          showToast(`Recorded offline payment for ${inv.id}.`);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs"
                      >
                        Record Offline Paid
                      </button>
                    )}
                    {inv.status === 'refund_requested' && (
                      <button
                        type="button"
                        onClick={() => {
                          onProcessRefund(inv.id);
                          showToast(`Approved refund for ${inv.id}.`);
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs"
                      >
                        Approve Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'facilities' && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#102B42] dark:text-white">Active Facility & Guest Requests</h2>
          {tenantFacilities.map((f) => (
            <div key={f.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#0D9488] capitalize">{f.facilityType} · {f.status.replace('_', ' ')}</p>
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{f.title} — {f.patientName}</h3>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300 mt-0.5">{f.details}</p>
              </div>
              <div className="flex gap-2">
                {f.status === 'pending_confirmation' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateFacilityStatus(f.id, 'confirmed', user.name);
                      showToast(`Confirmed ${f.title}.`);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-semibold"
                  >
                    Confirm & Assign
                  </button>
                )}
                {['confirmed', 'assigned', 'in_progress'].includes(f.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateFacilityStatus(f.id, 'completed');
                      showToast(`Completed ${f.title}.`);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
