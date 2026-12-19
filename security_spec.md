# CareLink Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Identity & Privilege Integrity**: Users cannot self-assign `super_admin`, `hospital_admin`, `doctor`, `lab_verifier`, or other elevated roles during signup or profile updates.
2. **PII Isolation**: Private user data (`email`, `phone`, `dob`, `address`, `emergencyContact`) lives exclusively in `/users/{userId}/private/{docId}` and is readable/writable only by `userId == request.auth.uid` or verified Platform Super Admin (`meghraj272004@gmail.com` with `email_verified == true`).
3. **Lab Report Safety Gate**: No client can create a `labOrders` document directly with `status: 'approved'` — only an authorized verifier or admin can transition a `pending_verification` report to `approved`.
4. **Multi-Tenant Isolation**: Hospital staff queries and updates enforce `hospitalId` matching and prevent cross-hospital reads/writes.
5. **Strict Timestamps & Schema**: All document creations/updates enforce server `request.time`, strict `hasAll`/`hasOnly` keys, string length caps, and `isValidId()`.
6. **Terminal State Locking**: Completed or cancelled appointments/queue tokens cannot be arbitrarily overwritten by non-admins.

## 2. The "Dirty Dozen" Attack Payloads
1. Self-assigning `role: "super_admin"` on `/users/{uid}` creation.
2. Injecting shadow field `isVerified: true` into `/appointments/{id}`.
3. Creating `/labOrders/{id}` directly with `status: "approved"`.
4. Reading another patient's `/users/{otherUid}/private/info`.
5. Spoofing `patientUid` to another user on `/appointments/{id}` create.
6. Injecting a 2KB junk string as `{appointmentId}` document ID.
7. Submitting client-forged `createdAt` timestamp instead of `request.time`.
8. Unauthenticated `list` query on `/appointments`.
9. Email-spoofed admin access where `email_verified == false`.
10. Updating a `completed` appointment back to `confirmed` as a patient.
11. Injecting oversized 5000-character `reason` field on appointment booking.
12. Deleting another user's `/facilityBookings/{id}` document.
