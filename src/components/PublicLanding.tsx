import { useState, type FormEvent } from 'react';
import {
  Search,
  MapPin,
  Clock,
  ChevronDown,
  ChevronUp,
  Menu,
  X,
  ArrowRight,
  Moon,
  Sun,
  Building2,
  Calendar,
  FileCheck2,
  Accessibility,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { HospitalLogoMark } from './HospitalLogoMark';
import { CityHospitalFinder } from './CityHospitalFinder';
import type { Doctor, Hospital } from '../types/carelink';
import { formatINR } from '../lib/carelinkLogic';
import { saveContactInquiryToCloud } from '../lib/firebase';

interface PublicLandingProps {
  hospitals: Hospital[];
  doctors: Doctor[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onStartBooking: (hospitalId?: string, doctorId?: string) => void;
  onOpenAssistant: () => void;
}

const FAQS = [
  {
    q: 'How does CareLink prevent unnecessary hospital waiting?',
    a: 'Every appointment or walk-in generates a unique department token. Estimated wait times are calculated continuously from active consultation flow, and emergency triage always takes medical priority.',
  },
  {
    q: 'Are laboratory reports published immediately after processing?',
    a: 'No. CareLink enforces a clinical safety gate where every result entered by a technician must be reviewed and digitally signed off by an authorized Lab Report Verifier before becoming visible to patients or doctors.',
  },
  {
    q: 'Can one family account manage appointments for parents and children?',
    a: 'Yes. Primary accounts can manage appointments and facility bookings for authorized family members while maintaining distinct patient identifiers (MRN) and medical histories for each person.',
  },
  {
    q: 'Is hospital data isolated between different healthcare groups?',
    a: 'Yes. Every hospital operates as an isolated tenant with its own branches, departments, staff permissions, appointments, lab workflows, invoices, and facility inventory.',
  },
  {
    q: 'Are external payment and messaging integrations live right now?',
    a: 'This demonstration workspace ships with realistic sample hospitals and clearly labeled test-mode billing verification. Live Razorpay webhooks, SMS, and WhatsApp channels require production keys and regulatory review before launch.',
  },
];

export function PublicLanding({
  hospitals,
  doctors,
  darkMode,
  onToggleTheme,
  onOpenAuth,
  onStartBooking,
  onOpenAssistant,
}: PublicLandingProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedSpec, setSelectedSpec] = useState('All');
  const [selectedFacility, setSelectedFacility] = useState('All');
  const [maxFee, setMaxFee] = useState(2500);
  const [hospitalTab, setHospitalTab] = useState<'live' | 'demo'>('live');
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [contactError, setContactError] = useState('');

  const cities = ['All', ...Array.from(new Set(hospitals.map((h) => h.city)))];
  const specs = ['All', 'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Radiology', 'Endocrinology'];
  const facilityFilters = ['All', 'Wheelchair', 'Cafeteria', 'Parking', 'Guest Rooms', 'Charging Stations'];

  const filteredHospitals = hospitals.filter((h) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      h.name.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q) ||
      h.specializations.some((s) => s.toLowerCase().includes(q));
    const matchesCity = selectedCity === 'All' || h.city === selectedCity;
    const matchesSpec = selectedSpec === 'All' || h.specializations.includes(selectedSpec);
    const matchesFacility = selectedFacility === 'All' || h.facilities.includes(selectedFacility);
    const matchesFee = h.minFee <= maxFee;
    return matchesSearch && matchesCity && matchesSpec && matchesFacility && matchesFee;
  });

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (contactName.trim().length < 2) {
      setContactError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactError('Please include a short message (at least 10 characters).');
      return;
    }

    setContactStatus('submitting');
    const apiPayload = {
      name: contactName.trim(),
      email: contactEmail.trim(),
      organization: contactOrg.trim(),
      message: contactMessage.trim(),
    };
    let savedRemotely = false;
    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload),
      });
      if (apiRes.ok) {
        savedRemotely = true;
      }
    } catch {
      // Fall back to Firestore below
    }

    try {
      await saveContactInquiryToCloud(apiPayload);
      savedRemotely = true;
    } catch {
      // Reported below only if neither persistence path succeeded
    }

    if (savedRemotely) {
      setContactStatus('sent');
      setContactName('');
      setContactEmail('');
      setContactOrg('');
      setContactMessage('');
    } else {
      setContactStatus('error');
      setContactError('Unable to submit your inquiry right now. Please try again shortly.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FB] dark:bg-[#0B1D2A] text-[#172B3A] dark:text-slate-100">
      {/* Top Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0B1D2A]/90 backdrop-blur-md border-b border-[#E3E9F0] dark:border-[#1E3A52]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#102B42] dark:text-white whitespace-nowrap shrink-0"
          >
            <HospitalLogoMark className="w-7 h-7" />
            <span>CareLink</span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5B6B7F] dark:text-slate-300"
          >
            <a href="#hospitals" className="hover:text-[#102B42] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Hospitals
            </a>
            <a href="#doctors" className="hover:text-[#102B42] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Doctors
            </a>
            <a href="#how-it-works" className="hover:text-[#102B42] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#services" className="hover:text-[#102B42] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Services
            </a>
            <a href="#contact" className="hover:text-[#102B42] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center px-5 py-2.5 text-sm font-medium rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white hover:bg-[#0B1D2A] dark:hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-[#102B42] dark:text-white hover:bg-[#F7F9FC] dark:hover:bg-[#102B42]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#0B1D2A] px-4 py-4 space-y-3">
            {['#hospitals:Hospitals', '#doctors:Doctors', '#how-it-works:How It Works', '#services:Services', '#contact:Contact'].map(
              (entry) => {
                const [href, label] = entry.split(':');
                return (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm font-medium text-[#172B3A] dark:text-slate-200"
                  >
                    {label}
                  </a>
                );
              }
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="w-full py-2.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-sm font-medium"
            >
              Get Started / Sign In
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_75%_60%_at_75%_10%,rgba(13,148,136,0.11),transparent_70%),radial-gradient(ellipse_60%_50%_at_15%_0%,rgba(16,43,66,0.06),transparent_65%)] dark:bg-[radial-gradient(ellipse_75%_60%_at_75%_10%,rgba(13,148,136,0.22),transparent_70%)]" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-semibold text-[#0D9488] mb-4">
                  Multi-hospital care infrastructure · Demonstration network
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight leading-[1.06] text-[#102B42] dark:text-white">
                  Healthcare Without the Waiting.
                </h1>
                <p className="mt-6 text-base sm:text-lg leading-relaxed text-[#5B6B7F] dark:text-slate-300 max-w-xl">
                  One connected platform for hospital appointments, live queues, medical records, verified laboratory reports, and essential patient services.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#hospitals"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] shadow-[0_10px_24px_-10px_rgba(13,148,136,0.55)] transition-all whitespace-nowrap shrink-0"
                  >
                    <span>Find a Hospital</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-[#102B42] dark:text-white text-sm font-semibold hover:border-[#0D9488] shadow-xs transition-all whitespace-nowrap shrink-0"
                  >
                    Explore CareLink Portals
                  </button>
                </div>
                <div className="mt-6 flex items-center gap-5 text-xs text-[#5B6B7F] dark:text-slate-400">
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-1.5 hover:text-[#102B42] dark:hover:text-white transition-colors"
                  >
                    {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenAssistant}
                    className="inline-flex items-center gap-1.5 hover:text-[#0D9488] transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask navigation assistant</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#102B42] min-h-[300px] lg:min-h-[430px] shadow-[0_24px_60px_-24px_rgba(16,43,66,0.38)]">
                <img
                  src="/src/assets/images/hero_carelink_hospital_1797668989329.jpg"
                  alt="Modern hospital atrium with digital check-in kiosk and sunlit patient waiting lounge"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1D2A]/95 via-[#0B1D2A]/55 to-transparent pt-24 px-5 pb-5">
                  <div className="rounded-xl bg-[#0B1D2A]/70 backdrop-blur-md border border-white/15 px-4 py-3">
                    <p className="text-xs font-semibold text-[#67E8F9]">
                      Live Queue Preview · Cardiology Wing
                    </p>
                    <p className="text-sm text-white mt-0.5 font-medium tabular-nums">
                      Now serving OP-101 · 2 patients ahead · Est. 18 min wait
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-column summary strip */}
            <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#102B42] rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] shadow-[0_8px_28px_-14px_rgba(16,43,66,0.09)] divide-y lg:divide-y-0 lg:divide-x divide-[#E3E9F0] dark:divide-[#1E3A52] overflow-hidden">
              {[
                { label: 'Connected Portals', value: '12', meta: 'Patient to Super Admin' },
                { label: 'Demo Hospitals', value: `${hospitals.length}`, meta: 'Isolated tenant records' },
                { label: 'Queue Categories', value: '8', meta: 'Consultation to Discharge' },
                { label: 'Lab Release Policy', value: '100%', meta: 'Verifier sign-off required' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="py-6 px-5 lg:px-6 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A]/45 transition-colors"
                >
                  <p className="text-2xl sm:text-3xl font-bold text-[#102B42] dark:text-white tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-sm font-semibold text-[#172B3A] dark:text-slate-200 mt-1">
                    {item.label}
                  </p>
                  <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-0.5">{item.meta}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white dark:bg-[#102B42] border-y border-[#E5EAF0] dark:border-[#1E3A52] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102B42] dark:text-white">
                How CareLink connects every step of a hospital visit.
              </h2>
              <p className="mt-3 text-base text-[#5B6B7F] dark:text-slate-300">
                Built around calm patient movement, strict clinical verification, and clear hospital operations.
              </p>
            </div>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  num: '01',
                  title: 'Discover & book',
                  desc: 'Compare verified demo hospitals by city, specialty, fee range, and facilities. Slot validation prevents double booking.',
                },
                {
                  num: '02',
                  title: 'Track your live queue',
                  desc: 'Receive a service token automatically and follow real-time position and estimated wait times from anywhere.',
                },
                {
                  num: '03',
                  title: 'Verified clinical records',
                  desc: 'Consultations, prescriptions, and lab reports flow cleanly—with mandatory verifier sign-off before any report is published.',
                },
                {
                  num: '04',
                  title: 'Hospital facilities on demand',
                  desc: 'Request wheelchair escorts, dietary meals, parking passes, charging bays, and family guest rooms in one workspace.',
                },
              ].map((step) => (
                <div key={step.num} className="border-t-2 border-[#0D9488]/30 pt-5">
                  <p className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">{step.num}</p>
                  <h3 className="mt-3 text-lg font-bold text-[#102B42] dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Hospital Discovery */}
        <section id="hospitals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102B42] dark:text-white">
                Find a Hospital in Any City
              </h2>
              <p className="mt-2 text-sm text-[#5B6B7F] dark:text-slate-300">
                {hospitalTab === 'live'
                  ? 'Search real-world hospitals worldwide with live ratings, open status, phone numbers, and directions.'
                  : 'Realistic demonstration listings showing multi-branch profiles, consultation fees, and instant booking.'}
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] p-1 shrink-0 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setHospitalTab('live')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  hospitalTab === 'live'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#5B6B7F] dark:text-slate-300 hover:text-[#102B42] dark:hover:text-white'
                }`}
              >
                Live Hospitals (Any City)
              </button>
              <button
                type="button"
                onClick={() => setHospitalTab('demo')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  hospitalTab === 'demo'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#5B6B7F] dark:text-slate-300 hover:text-[#102B42] dark:hover:text-white'
                }`}
              >
                Demo Network ({hospitals.length})
              </button>
            </div>
          </div>

          {hospitalTab === 'live' ? (
            <CityHospitalFinder />
          ) : (
            <>
              <div className="relative w-full lg:w-80 mb-6">
                <Search className="w-4 h-4 text-[#5B6B7F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <label htmlFor="hospital-search" className="sr-only">
                  Search demo hospitals by name, city, or specialty
                </label>
                <input
                  id="hospital-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search demo hospital, city, or specialty..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-sm text-[#172B3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

          {/* Interactive filters */}
          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="filter-city" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                City
              </label>
              <select
                id="filter-city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm text-[#172B3A] dark:text-white"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-spec" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                Specialization
              </label>
              <select
                id="filter-spec"
                value={selectedSpec}
                onChange={(e) => setSelectedSpec(e.target.value)}
                className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm text-[#172B3A] dark:text-white"
              >
                {specs.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-facility" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                Facility
              </label>
              <select
                id="filter-facility"
                value={selectedFacility}
                onChange={(e) => setSelectedFacility(e.target.value)}
                className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3 py-2 text-sm text-[#172B3A] dark:text-white"
              >
                {facilityFilters.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-fee" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5 tabular-nums">
                Starting fee up to {formatINR(maxFee)}
              </label>
              <input
                id="filter-fee"
                type="range"
                min={500}
                max={2500}
                step={100}
                value={maxFee}
                onChange={(e) => setMaxFee(Number(e.target.value))}
                className="w-full accent-[#0D9488] mt-2"
              />
            </div>
          </div>

          {filteredHospitals.length === 0 ? (
            <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-12 text-center">
              <p className="text-base font-medium text-[#102B42] dark:text-white">No hospitals match your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCity('All');
                  setSelectedSpec('All');
                  setSelectedFacility('All');
                  setMaxFee(2500);
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-sm font-medium"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredHospitals.map((hospital) => (
                <article
                  key={hospital.id}
                  className="bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl overflow-hidden flex flex-col care-card-hover hover:border-[#0D9488]/60"
                >
                  <div className="aspect-[16/9] bg-[#E5EAF0] dark:bg-[#0B1D2A] overflow-hidden">
                    <img
                      src={hospital.imageUrl}
                      alt={hospital.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <div className="text-xs text-[#5B6B7F] dark:text-slate-300 flex flex-wrap items-center gap-2">
                      <span>{hospital.verificationStatus === 'verified' ? 'Verified demo listing' : 'Pending verification'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hospital.branches.length} {hospital.branches.length === 1 ? 'branch' : 'branches'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{hospital.availableDoctors} doctors</span>
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-[#102B42] dark:text-white">
                      {hospital.name}
                    </h3>
                    <p className="mt-1 text-sm text-[#5B6B7F] dark:text-slate-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#0D9488]" />
                      <span>{hospital.location}</span>
                    </p>
                    <p className="mt-3 text-xs text-[#5B6B7F] dark:text-slate-400">
                      {hospital.specializations.join(' · ')}
                    </p>
                    <div className="mt-auto pt-5 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-medium text-[#102B42] dark:text-white tabular-nums">
                        From {formatINR(hospital.minFee)}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedHospital(hospital)}
                          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-[#172B3A] dark:text-slate-200 hover:border-[#0D9488] transition-colors whitespace-nowrap"
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartBooking(hospital.id)}
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0D9488] text-white hover:bg-[#0F766E] transition-colors whitespace-nowrap"
                        >
                          Book Visit
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
            </>
          )}
        </section>

        {/* Find Specialists */}
        <section id="doctors" className="bg-white dark:bg-[#102B42] border-y border-[#E5EAF0] dark:border-[#1E3A52] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102B42] dark:text-white">
                Find Specialists
              </h2>
              <p className="mt-2 text-sm text-[#5B6B7F] dark:text-slate-300">
                Browse doctors and referral consultants across connected demonstration hospitals.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctors.map((doc) => {
                const hosp = hospitals.find((h) => h.id === doc.hospitalId);
                return (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-[#F5F8FB] dark:bg-[#0B1D2A] p-6 flex flex-col care-card-hover"
                  >
                    <div className="flex items-center gap-4">
                      {doc.imageUrl ? (
                        <img
                          src={doc.imageUrl}
                          alt={doc.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover object-top shrink-0 border border-[#E5EAF0] dark:border-[#1E3A52]"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#102B42] text-white flex items-center justify-center font-semibold text-base shrink-0">
                          {doc.name.split(' ').slice(1, 3).map((n) => n[0]).join('')}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#102B42] dark:text-white truncate">
                          {doc.name}
                        </h3>
                        <p className="text-xs text-[#0D9488] font-medium truncate">{doc.department}</p>
                        <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-0.5 tabular-nums">
                          {doc.experienceYears} yrs exp · {formatINR(doc.fee)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-[#5B6B7F] dark:text-slate-300 leading-relaxed">
                      {doc.bio}
                    </p>
                    <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-xs text-[#5B6B7F] dark:text-slate-400">
                      <span className="truncate">{hosp?.city}</span>
                      <button
                        type="button"
                        onClick={() => onStartBooking(doc.hospitalId, doc.id)}
                        className="font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
                      >
                        Book Slot
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bento Platform Services */}
        <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102B42] dark:text-white">
              Everything around the consultation, connected.
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#102B42] to-[#0B1D2A] text-white p-8 shadow-[0_18px_40px_-20px_rgba(16,43,66,0.5)]">
              <div className="pointer-events-none absolute -right-12 -bottom-12 w-56 h-56 rounded-full bg-[#0D9488]/20 blur-3xl" />
              <div className="relative">
                <span className="inline-flex w-11 h-11 rounded-xl bg-white/10 text-[#5EEAD4] items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </span>
                <h3 className="mt-5 text-2xl font-bold tracking-tight">
                  Smart Virtual Queue & Triage Engine
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-200 max-w-xl">
                  Separate tokens for Reception, Consultation, Laboratory, Blood Collection, Radiology, Pharmacy, Billing, and Discharge. Staff can call next, recall, pause, or transfer tokens while emergency triage always overrides ordinary queue order.
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] p-8 care-card-hover">
              <span className="inline-flex w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0D9488] items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-[#102B42] dark:text-white">
                Verifier-Gated Lab Reports
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">
                Abnormal values are flagged automatically against reference ranges. Unverified results can never be published to patients.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] p-8 care-card-hover">
              <span className="inline-flex w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 items-center justify-center">
                <Accessibility className="w-5 h-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-[#102B42] dark:text-white">
                Hospital Facilities Marketplace
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">
                Wheelchair assistance with attendant dispatch, dietary-tagged cafeteria ordering, parking passes, charging bays, and family guest rooms.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] p-8 care-card-hover">
              <span className="inline-flex w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 items-center justify-center">
                <Calendar className="w-5 h-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-[#102B42] dark:text-white">
                Family Care Management
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">
                Coordinate appointments and reports for parents, spouses, and children while keeping distinct MRN records for every individual.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] p-8 care-card-hover">
              <span className="inline-flex w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-[#102B42] dark:text-white">
                Tenant Isolation & Privacy
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">
                Designed around India&apos;s DPDP Act principles with strict hospital boundaries, isolated PII storage, audit logs, and role checks. Note: formal legal review is required before clinical deployment.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white dark:bg-[#102B42] border-y border-[#E5EAF0] dark:border-[#1E3A52] py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold tracking-tight text-[#102B42] dark:text-white mb-8">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#E5EAF0] dark:divide-[#1E3A52] border-y border-[#E5EAF0] dark:border-[#1E3A52]">
              {FAQS.map((item, idx) => (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={openFaq === idx}
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#102B42] dark:text-white">
                      {item.q}
                    </span>
                    {openFaq === idx ? (
                      <ChevronUp className="w-4 h-4 text-[#0D9488] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5B6B7F] shrink-0" />
                    )}
                  </button>
                  {openFaq === idx && (
                    <p className="pb-5 text-sm leading-relaxed text-[#5B6B7F] dark:text-slate-300">
                      {item.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#102B42] to-[#0B1D2A] text-white p-8 flex flex-col justify-between shadow-[0_18px_40px_-22px_rgba(16,43,66,0.45)]">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Connect your hospital or ask a question.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-200">
                  Hospital administrators can request multi-branch onboarding, or patients can reach the CareLink helpdesk directly.
                </p>
              </div>
              <div className="mt-10 pt-6 border-t border-white/15 space-y-2 text-sm text-slate-200">
                <p>Demo Support: support@carelink-demo.in</p>
                <p className="text-[#5EEAD4]">Hours: 24/7 digital desk · Emergency dial 108 / 112</p>
              </div>
            </div>
            <form
              onSubmit={(e) => void handleContactSubmit(e)}
              className="lg:col-span-7 bg-white dark:bg-[#102B42] border border-[#E3E9F0] dark:border-[#1E3A52] rounded-2xl p-6 sm:p-8 space-y-4 shadow-[0_8px_28px_-14px_rgba(16,43,66,0.08)]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm text-[#172B3A] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm text-[#172B3A] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-org" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                  Hospital or Organization (optional)
                </label>
                <input
                  id="contact-org"
                  type="text"
                  value={contactOrg}
                  onChange={(e) => setContactOrg(e.target.value)}
                  className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm text-[#172B3A] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-medium text-[#5B6B7F] dark:text-slate-300 mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm text-[#172B3A] dark:text-white"
                />
              </div>
              {contactError && <p className="text-xs text-red-600 dark:text-red-300">{contactError}</p>}
              {contactStatus === 'sent' && (
                <p className="text-xs text-[#0D9488] font-medium">
                  Thank you — your inquiry has been recorded by the CareLink onboarding team.
                </p>
              )}
              <button
                type="submit"
                disabled={contactStatus === 'submitting'}
                className="px-6 py-2.5 rounded-lg bg-[#102B42] dark:bg-[#0D9488] text-white text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                {contactStatus === 'submitting' ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5EAF0] dark:border-[#1E3A52] bg-white dark:bg-[#0B1D2A] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5B6B7F] dark:text-slate-400">
          <div className="flex items-center gap-2">
            <HospitalLogoMark className="w-5 h-5" />
            <span className="font-semibold text-[#102B42] dark:text-white">CareLink</span>
            <span aria-hidden="true">·</span>
            <span>Healthcare Without the Waiting.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span>Demo data shown · Not for emergency medical use</span>
            <button
              type="button"
              onClick={onOpenAuth}
              className="font-medium text-[#0D9488] hover:underline"
            >
              Portal Sign In
            </button>
          </div>
        </div>
      </footer>

      {/* Hospital Profile Modal */}
      {selectedHospital && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1D2A]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedHospital.name}
        >
          <div className="bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="aspect-[16/8] relative overflow-hidden">
              <img
                src={selectedHospital.imageUrl}
                alt={selectedHospital.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedHospital(null)}
                aria-label="Close hospital profile"
                className="absolute top-4 right-4 p-2 rounded-lg bg-[#0B1D2A]/75 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs text-[#0D9488] font-medium">
                  {selectedHospital.verificationStatus === 'verified' ? 'Verified Demo Listing' : 'Pending Verification'}
                </p>
                <h2 className="text-2xl font-bold text-[#102B42] dark:text-white mt-1">
                  {selectedHospital.name}
                </h2>
                <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mt-1">{selectedHospital.address}</p>
                <p className="text-xs text-[#5B6B7F] dark:text-slate-400 mt-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{selectedHospital.hours}</span>
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#102B42] dark:text-white mb-2">Branches</h3>
                <div className="space-y-2">
                  {selectedHospital.branches.map((b) => (
                    <div key={b.id} className="text-xs p-3 rounded-xl bg-[#F7F9FC] dark:bg-[#0B1D2A] border border-[#E5EAF0] dark:border-[#1E3A52]">
                      <p className="font-semibold text-[#102B42] dark:text-white">{b.name}</p>
                      <p className="text-[#5B6B7F] dark:text-slate-300 mt-0.5">{b.address} · {b.hours}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#102B42] dark:text-white mb-1.5">Facilities</h3>
                <p className="text-sm text-[#5B6B7F] dark:text-slate-300">{selectedHospital.facilities.join(' · ')}</p>
              </div>
              <div className="pt-4 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedHospital(null)}
                  className="px-4 py-2 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] text-sm font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedHospital.id;
                    setSelectedHospital(null);
                    onStartBooking(id);
                  }}
                  className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
                >
                  Book Appointment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
