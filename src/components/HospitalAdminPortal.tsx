import { useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  Building2,
  Stethoscope,
  CalendarCheck,
  Clock,
  FlaskConical,
  CreditCard,
  ShieldCheck,
  Download,
  Plus,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { PortalShell, type NavTab } from './PortalShell';
import { ADMIN_TREND_DATA, DEPARTMENT_PERFORMANCE_DATA } from '../data/seedData';
import type {
  Appointment,
  AuditLogEntry,
  DemoUserProfile,
  Doctor,
  FacilityBooking,
  Hospital,
  HospitalBranch,
  Invoice,
  LabOrder,
  QueueToken,
} from '../types/carelink';
import { filterByTenant, formatINR } from '../lib/carelinkLogic';
import { downloadCsvFile } from '../lib/exportReceipt';

interface HospitalAdminPortalProps {
  user: DemoUserProfile;
  hospital: Hospital;
  doctors: Doctor[];
  appointments: Appointment[];
  queueTokens: QueueToken[];
  labOrders: LabOrder[];
  invoices: Invoice[];
  facilityBookings: FacilityBooking[];
  auditLogs: AuditLogEntry[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  onAddBranch: (branch: Omit<HospitalBranch, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onAddDoctor: (doc: {
    name: string;
    title: string;
    department: string;
    specialization: string;
    experienceYears: number;
    fee: number;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function HospitalAdminPortal({
  user,
  hospital,
  doctors,
  appointments,
  queueTokens,
  labOrders,
  invoices,
  facilityBookings,
  auditLogs,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  onAddBranch,
  onAddDoctor,
}: HospitalAdminPortalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState<'7d' | '30d'>('7d');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add branch form
  const [brName, setBrName] = useState('');
  const [brAddress, setBrAddress] = useState('');
  const [brPhone, setBrPhone] = useState('');
  const [brHours, setBrHours] = useState('24/7 Emergency · OPD 8 AM – 8 PM');

  // Add doctor form
  const [docName, setDocName] = useState('');
  const [docTitle, setDocTitle] = useState('Senior Consultant');
  const [docDept, setDocDept] = useState('Cardiology');
  const [docExp, setDocExp] = useState(10);
  const [docFee, setDocFee] = useState(1000);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  // Strict multi-tenant isolation enforced via filterByTenant
  const tenantDoctors = filterByTenant(doctors, user.role, user.hospitalId);
  const tenantAppts = filterByTenant(appointments, user.role, user.hospitalId);
  const tenantQueue = filterByTenant(queueTokens, user.role, user.hospitalId);
  const tenantLabs = filterByTenant(labOrders, user.role, user.hospitalId);
  const tenantInvoices = filterByTenant(invoices, user.role, user.hospitalId);
  const tenantFacilities = filterByTenant(facilityBookings, user.role, user.hospitalId);
  const tenantAudits = filterByTenant(auditLogs, user.role, user.hospitalId);

  const q = searchQuery.trim().toLowerCase();
  const filteredDoctors = tenantDoctors.filter(
    (d) => !q || d.name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q)
  );
  const filteredAppts = tenantAppts.filter(
    (a) => !q || a.patientName.toLowerCase().includes(q) || a.doctorName.toLowerCase().includes(q) || a.tokenNumber.toLowerCase().includes(q)
  );
  const filteredAudits = tenantAudits.filter(
    (l) => !q || l.action.toLowerCase().includes(q) || l.actorName.toLowerCase().includes(q) || l.resource.toLowerCase().includes(q)
  );

  const collected = tenantInvoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.total, 0);

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'branches', label: 'Branches & Depts', icon: <Building2 className="w-4 h-4" /> },
    { id: 'doctors', label: 'Doctors & Staff', icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'appointments', label: 'Appointments', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'queue', label: 'Queue Analytics', icon: <Clock className="w-4 h-4" /> },
    { id: 'labs', label: 'Laboratory', icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'billing', label: 'Billing & Revenue', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'audit', label: 'Audit Logs', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const axisColor = darkMode ? '#94A3B8' : '#5B6B7F';
  const gridColor = darkMode ? '#1E3A52' : '#E5EAF0';

  const handleAddBranch = async (e: FormEvent) => {
    e.preventDefault();
    if (!brName.trim() || !brAddress.trim() || !brPhone.trim()) return;
    const res = await onAddBranch({
      name: brName.trim(),
      address: brAddress.trim(),
      phone: brPhone.trim(),
      hours: brHours.trim(),
    });
    if (res.ok) {
      showToast(`Added branch: ${brName.trim()}`);
      setBrName('');
      setBrAddress('');
      setBrPhone('');
    }
  };

  const handleAddDoctor = async (e: FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    const res = await onAddDoctor({
      name: docName.trim(),
      title: docTitle.trim(),
      department: docDept.trim(),
      specialization: docDept.trim(),
      experienceYears: Number(docExp) || 8,
      fee: Number(docFee) || 1000,
    });
    if (res.ok) {
      showToast(`Onboarded ${docName.trim()} to ${docDept.trim()}.`);
      setDocName('');
    }
  };

  return (
    <PortalShell
      user={user}
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setSearchQuery('');
      }}
      title="Hospital Administration"
      subtitle={`Tenant Isolated · ${hospital.name} (${hospital.city})`}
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

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
              Showing data strictly scoped to <strong>{hospital.name}</strong>. Other hospitals&apos; private records are isolated.
            </p>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52]">
              {(['7d', '30d'] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setDateRange(range)}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    dateRange === range
                      ? 'bg-[#102B42] text-white dark:bg-[#0D9488]'
                      : 'text-[#5B6B7F] dark:text-slate-300'
                  }`}
                >
                  {range === '7d' ? 'Last 7 days' : 'Last 30 days'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Appointments (Active)', value: `${tenantAppts.length}` },
              { label: 'Waiting Patients', value: `${tenantQueue.filter((t) => t.status === 'waiting').length}` },
              { label: 'Pending Lab Sign-Off', value: `${tenantLabs.filter((l) => l.status === 'pending_verification').length}` },
              { label: 'Collections (Tenant)', value: formatINR(collected) },
              { label: 'Doctors Available', value: `${tenantDoctors.length}` },
              { label: 'Facility Requests', value: `${tenantFacilities.length}` },
              { label: 'Bed Occupancy', value: `${hospital.bedOccupancy}%` },
              { label: 'Plan Tier', value: hospital.subscriptionPlan },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5">
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{kpi.label}</p>
                <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-1 tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
              <h2 className="text-sm font-bold text-[#102B42] dark:text-white mb-4">
                Appointment Volume Trend ({dateRange === '7d' ? 'Last 7 days' : 'Last 30 days avg'})
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={ADMIN_TREND_DATA.map((d) => ({
                      ...d,
                      appointments: dateRange === '30d' ? Math.round(d.appointments * 1.14) : d.appointments,
                    }))}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="day" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="appointments" stroke="#0D9488" fill="#0D9488" fillOpacity={0.18} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
              <h2 className="text-sm font-bold text-[#102B42] dark:text-white mb-4">
                Department Throughput (Visits)
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={DEPARTMENT_PERFORMANCE_DATA.map((d) => ({
                      ...d,
                      visits: dateRange === '30d' ? Math.round(d.visits * 3.8) : d.visits,
                    }))}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="dept" stroke={axisColor} fontSize={12} />
                    <YAxis stroke={axisColor} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="visits" fill={darkMode ? '#22D3EE' : '#102B42'} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'branches' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hospital.branches.map((b) => (
              <div key={b.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
                <h3 className="text-base font-bold text-[#102B42] dark:text-white">{b.name}</h3>
                <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">{b.address}</p>
                <p className="text-xs text-[#0D9488] mt-2">{b.phone} · {b.hours}</p>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => void handleAddBranch(e)} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3 max-w-2xl">
            <h3 className="text-sm font-bold text-[#102B42] dark:text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#0D9488]" />
              <span>Add Hospital Branch</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={brName} onChange={(e) => setBrName(e.target.value)} placeholder="Branch name (e.g., Whitefield Wing)" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
              <input required value={brPhone} onChange={(e) => setBrPhone(e.target.value)} placeholder="Contact phone" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <input required value={brAddress} onChange={(e) => setBrAddress(e.target.value)} placeholder="Full address" className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            <input required value={brHours} onChange={(e) => setBrHours(e.target.value)} placeholder="Operating hours" className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]">
              Create Branch
            </button>
          </form>
        </div>
      )}

      {activeTab === 'doctors' && (
        <div className="space-y-5">
          <form onSubmit={(e) => void handleAddDoctor(e)} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
            <div className="sm:col-span-2">
              <label htmlFor="adm-doc-name" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Clinician Name</label>
              <input id="adm-doc-name" required value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="Dr. Kavya Rao" className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="adm-doc-dept" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Department</label>
              <input id="adm-doc-dept" required value={docDept} onChange={(e) => setDocDept(e.target.value)} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="adm-doc-exp" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Exp (yrs)</label>
              <input id="adm-doc-exp" type="number" min={1} max={60} value={docExp} onChange={(e) => setDocExp(Number(e.target.value))} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="adm-doc-fee" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1">Fee (₹)</label>
              <input id="adm-doc-fee" type="number" min={100} max={50000} value={docFee} onChange={(e) => setDocFee(Number(e.target.value))} className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]">
              Add Doctor
            </button>
          </form>

          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3 top-2.5" />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search doctors or department..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm" />
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[#E5EAF0] dark:border-[#1E3A52] text-left text-xs text-[#5B6B7F]">
                <tr>
                  <th className="py-3 px-4">Clinician</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4 text-right">Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
                {filteredDoctors.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3.5 px-4 font-medium text-[#102B42] dark:text-white">{d.name}</td>
                    <td className="py-3.5 px-4">{d.department}</td>
                    <td className="py-3.5 px-4 tabular-nums">{d.experienceYears} yrs</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{formatINR(d.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3 top-2.5" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Filter by token, patient, or doctor..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm" />
            </div>
            <button
              type="button"
              onClick={() => {
                downloadCsvFile(
                  `carelink-appointments-${hospital.id}.csv`,
                  ['Token', 'Patient', 'MRN', 'Doctor', 'Department', 'Date', 'Slot', 'Status', 'Fee'],
                  filteredAppts.map((a) => [a.tokenNumber, a.patientName, a.patientMrn, a.doctorName, a.department, a.date, a.slot, a.status, a.fee])
                );
                showToast('Exported appointments CSV.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-xs font-semibold hover:border-[#0D9488]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[#E5EAF0] dark:border-[#1E3A52] text-left text-xs text-[#5B6B7F]">
                <tr>
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
                {filteredAppts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#0D9488]">{a.tokenNumber}</td>
                    <td className="py-3.5 px-4">{a.patientName}</td>
                    <td className="py-3.5 px-4">{a.doctorName}</td>
                    <td className="py-3.5 px-4 tabular-nums">{a.date} · {a.slot}</td>
                    <td className="py-3.5 px-4 capitalize text-xs">{a.status.replace('_', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'queue' && (
        <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
          <h2 className="text-sm font-bold text-[#102B42] dark:text-white mb-4">Average Waiting Time (Minutes)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ADMIN_TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={12} />
                <YAxis stroke={axisColor} fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="avgWait" stroke="#22D3EE" fill="#22D3EE" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'labs' && (
        <div className="space-y-3">
          {tenantLabs.map((l) => (
            <div key={l.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 flex justify-between items-center gap-4">
              <div>
                <p className="text-xs font-mono text-[#0D9488]">{l.sampleId} · {l.status.replace('_', ' ')}</p>
                <p className="text-sm font-bold text-[#102B42] dark:text-white">{l.testName} — {l.patientName}</p>
              </div>
              <span className="text-xs text-[#5B6B7F] dark:text-slate-300">{l.reviewerName || 'Awaiting verifier'}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                downloadCsvFile(
                  `carelink-invoices-${hospital.id}.csv`,
                  ['Invoice', 'Patient', 'Category', 'Subtotal', 'Tax', 'Total', 'Status', 'Date'],
                  tenantInvoices.map((i) => [i.id, i.patientName, i.category, i.subtotal, i.tax, i.total, i.status, i.issuedAt])
                );
                showToast('Exported invoices CSV.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-xs font-semibold hover:border-[#0D9488]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Invoices CSV</span>
            </button>
          </div>
          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6">
            <h2 className="text-sm font-bold text-[#102B42] dark:text-white mb-4">Daily Collections Trend (Demo INR)</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ADMIN_TREND_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="day" stroke={axisColor} fontSize={12} />
                  <YAxis stroke={axisColor} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="collections" fill="#0D9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3 top-2.5" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search audit logs..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm" />
            </div>
            <button
              type="button"
              onClick={() => {
                downloadCsvFile(
                  `carelink-audit-${hospital.id}.csv`,
                  ['Timestamp', 'Actor', 'Role', 'Action', 'Resource'],
                  filteredAudits.map((l) => [l.timestamp, l.actorName, l.actorRole, l.action, l.resource])
                );
                showToast('Exported audit logs CSV.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-xs font-semibold hover:border-[#0D9488]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
            {filteredAudits.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#102B42] dark:text-white">{log.action}</p>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300">
                    {log.actorName} ({log.actorRole}) · {log.resource}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#5B6B7F] tabular-nums">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
