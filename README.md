# CareLink

**Healthcare Without the Waiting.**

CareLink is a multi-hospital management and patient experience SaaS prototype connecting patients, families, doctors, consultants, nurses, laboratory technicians, lab report verifiers, receptionists, billing teams, facility managers, hospital admins, and platform super admins.

## Included Portals

1. **Public Website** — Hospital & doctor discovery, live Google Maps city finder (optional API key), FAQs, and onboarding/contact inquiry form.
2. **Patient Portal** — Appointment booking (with conflict & doctor-blocked-slot checks), rescheduling, cancellation, printable appointment passes, live virtual queue tracker, approved-only lab reports, consultation history, multi-method test billing & printable GST invoices, hospital facilities marketplace (wheelchair, cafeteria, parking, guest accommodation, charging), family member profiles with printable Digital Patient ID cards, notifications, native-language switcher, and support tickets.
3. **Doctor & Consultant Portals** — Queue `Call Next`, consultations & prescriptions (auto-creating lab orders and referrals), approved lab report viewing, specialist referral workflow, and blocked-slot management synced to patient booking.
4. **Staff & Lab Portals** — Walk-in queue registration, token transfer & delay notes, nursing tasks & vitals recording, offline billing & refunds, facility fulfillment, laboratory sample processing, and verifier-gated report approval (`403` enforced server-side for unauthorized roles).
5. **Hospital Admin Portal** — Tenant-isolated overview & charts, branch and doctor onboarding, search filters, and CSV exports (appointments, invoices, audit logs).
6. **Platform Super Admin Portal** — Multi-hospital tenant registration, verification/suspension/reactivation, support ticket management, and security safeguards.

## Run Locally

**Prerequisites:** Node.js 20+ (tested on Node 24)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional Environment Variables

Copy `.env.example` to `.env` to enable live external integrations:

- `GEMINI_API_KEY` — Enables live responses in the CareLink AI navigation assistant (`/api/assistant`).
- `RAZORPAY_TEST_SECRET` — Enables HMAC-SHA256 signed test payment verification on `/api/payments/verify-test`.
- `VITE_GOOGLE_MAPS_API_KEY` — Enables live Google Maps city hospital search.

## Verification

```bash
# Type check
npm run lint

# Unit tests
npx tsx --test src/lib/carelinkLogic.test.ts src/lib/mapsHelpers.test.ts src/i18n/patientTranslations.test.ts

# Production build
npm run build
```

## Important Note

Demo mode uses seeded hospitals and local JSON file persistence (`data/carelink-state.json`). Payments run in clearly labeled demo test mode when `RAZORPAY_TEST_SECRET` is omitted. Before any real clinical deployment, migrate to PostgreSQL with row-level security, enforce server-verified auth tokens on all API routes, configure production secrets/storage, and complete formal DPDP Act legal and clinical compliance reviews.
