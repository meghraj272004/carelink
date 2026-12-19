import { useState, type FormEvent } from 'react';
import {
  LayoutDashboard,
  Building2,
  LifeBuoy,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Search,
} from 'lucide-react';
import { PortalShell, type NavTab } from './PortalShell';
import type { DemoUserProfile, Hospital, SupportTicket } from '../types/carelink';
import { formatINR } from '../lib/carelinkLogic';

interface SuperAdminPortalProps {
  user: DemoUserProfile;
  hospitals: Hospital[];
  tickets: SupportTicket[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  onUpdateHospitalStatus: (id: string, status: Hospital['verificationStatus']) => void;
  onRegisterHospital: (payload: {
    name: string;
    city: string;
    address: string;
    phone: string;
    email: string;
    subscriptionPlan: Hospital['subscriptionPlan'];
  }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateTicketStatus: (id: string, status: SupportTicket['status']) => void;
}

export function SuperAdminPortal({
  user,
  hospitals,
  tickets,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  onUpdateHospitalStatus,
  onRegisterHospital,
  onUpdateTicketStatus,
}: SuperAdminPortalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Register new hospital form
  const [hName, setHName] = useState('');
  const [hCity, setHCity] = useState('');
  const [hAddress, setHAddress] = useState('');
  const [hPhone, setHPhone] = useState('');
  const [hEmail, setHEmail] = useState('');
  const [hPlan, setHPlan] = useState<Hospital['subscriptionPlan']>('Growth');

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredHospitals = hospitals.filter(
    (h) => !q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)
  );
  const filteredTickets = tickets.filter(
    (t) => !q || t.subject.toLowerCase().includes(q) || t.hospitalName.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)
  );

  const totalRevenue = hospitals.reduce((sum, h) => sum + h.monthlyRevenue, 0);
  const verifiedCount = hospitals.filter((h) => h.verificationStatus === 'verified').length;
  const pendingCount = hospitals.filter((h) => h.verificationStatus === 'pending').length;

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Global Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'hospitals', label: 'Hospital Verification', icon: <Building2 className="w-4 h-4" />, badge: pendingCount },
    { id: 'tickets', label: 'Support Tickets', icon: <LifeBuoy className="w-4 h-4" />, badge: tickets.filter((t) => t.status === 'open').length },
    { id: 'security', label: 'Security & Governance', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!hName.trim() || !hCity.trim()) return;
    const res = await onRegisterHospital({
      name: hName.trim(),
      city: hCity.trim(),
      address: hAddress.trim(),
      phone: hPhone.trim(),
      email: hEmail.trim(),
      subscriptionPlan: hPlan,
    });
    if (res.ok) {
      showToast(`Registered ${hName.trim()} — pending verification.`);
      setHName('');
      setHCity('');
      setHAddress('');
      setHPhone('');
      setHEmail('');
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
      title="Platform Super Admin"
      subtitle="Multi-Hospital Tenant Governance & Verification"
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Hospitals', value: `${hospitals.length}` },
              { label: 'Verified Tenants', value: `${verifiedCount}` },
              { label: 'Pending Approval', value: `${pendingCount}` },
              { label: 'Platform GMV (Demo)', value: formatINR(totalRevenue) },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5">
                <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{kpi.label}</p>
                <p className="text-2xl font-bold text-[#102B42] dark:text-white mt-1 tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[#E5EAF0] dark:border-[#1E3A52] text-left text-xs text-[#5B6B7F]">
                <tr>
                  <th className="py-3 px-4">Hospital Tenant</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4 text-right">Monthly Volume</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52]">
                {hospitals.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3.5 px-4 font-semibold text-[#102B42] dark:text-white">{h.name}</td>
                    <td className="py-3.5 px-4">{h.city}</td>
                    <td className="py-3.5 px-4">{h.subscriptionPlan}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{formatINR(h.monthlyRevenue)}</td>
                    <td className="py-3.5 px-4 capitalize text-xs font-semibold text-[#0D9488]">{h.verificationStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'hospitals' && (
        <div className="space-y-6">
          <form onSubmit={(e) => void handleRegister(e)} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#102B42] dark:text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#0D9488]" />
              <span>Register New Hospital Tenant</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required value={hName} onChange={(e) => setHName(e.target.value)} placeholder="Hospital name" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
              <input required value={hCity} onChange={(e) => setHCity(e.target.value)} placeholder="City" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
              <select value={hPlan} onChange={(e) => setHPlan(e.target.value as Hospital['subscriptionPlan'])} className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm">
                <option value="Starter">Starter Plan</option>
                <option value="Growth">Growth Plan</option>
                <option value="Enterprise">Enterprise Plan</option>
              </select>
              <input required value={hAddress} onChange={(e) => setHAddress(e.target.value)} placeholder="Street address" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm sm:col-span-2" />
              <input required value={hPhone} onChange={(e) => setHPhone(e.target.value)} placeholder="Phone" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm" />
              <input required type="email" value={hEmail} onChange={(e) => setHEmail(e.target.value)} placeholder="Admin email" className="rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm sm:col-span-2" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]">
                Register Tenant
              </button>
            </div>
          </form>

          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3 top-2.5" />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search hospitals..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm" />
          </div>

          <div className="space-y-4">
            {filteredHospitals.map((h) => (
              <div key={h.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#0D9488] capitalize">{h.verificationStatus} · {h.subscriptionPlan} Plan</p>
                  <h3 className="text-base font-bold text-[#102B42] dark:text-white mt-0.5">{h.name}</h3>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{h.address}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {h.verificationStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateHospitalStatus(h.id, 'verified');
                        showToast(`Approved and verified ${h.name}.`);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      Approve & Verify
                    </button>
                  )}
                  {h.verificationStatus === 'suspended' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateHospitalStatus(h.id, 'verified');
                        showToast(`Reactivated tenant access for ${h.name}.`);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      Reactivate
                    </button>
                  )}
                  {h.verificationStatus === 'verified' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateHospitalStatus(h.id, 'suspended');
                        showToast(`Suspended tenant access for ${h.name}.`);
                      }}
                      className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3 top-2.5" />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search tickets..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm" />
          </div>
          <div className="space-y-3">
            {filteredTickets.map((t) => (
              <div key={t.id} className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#0D9488]">{t.id} · {t.category} · {t.status.replace('_', ' ')}</p>
                  <h3 className="text-sm font-bold text-[#102B42] dark:text-white mt-0.5">{t.subject}</h3>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{t.hospitalName} · {t.createdAt}</p>
                </div>
                {t.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTicketStatus(t.id, 'resolved');
                      showToast(`Ticket ${t.id} marked resolved.`);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-xs font-semibold shrink-0"
                  >
                    Resolve Ticket
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#102B42] dark:text-white">Platform Isolation & Compliance Safeguards</h2>
          <ul className="space-y-2.5 text-sm text-[#5B6B7F] dark:text-slate-300 list-disc pl-5">
            <li>Hospital tenants are strictly scoped by hospitalId; hospital admins cannot access Platform Super Admin modules.</li>
            <li>Personally identifiable patient data is isolated under owner-only Firestore security subcollections.</li>
            <li>Laboratory report publishing enforces verifier sign-off on both the UI and Express API (`403` otherwise).</li>
            <li>API keys for the AI navigation assistant and payment verification remain strictly server-side.</li>
            <li>Production clinical deployment requires formal DPDP Act legal review, live Razorpay webhooks, and clinical audit approval.</li>
          </ul>
        </div>
      )}
    </PortalShell>
  );
}
