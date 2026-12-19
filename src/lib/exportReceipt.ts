import type { Appointment, FamilyMember, Invoice } from '../types/carelink';
import { buildCsvContent, formatINR } from './carelinkLogic';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openPrintDocument(title: string, bodyHtml: string): void {
  const win = window.open('', '_blank', 'width=760,height=640');
  if (!win) return;
  win.document.open();
  win.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #102B42; margin: 0; padding: 32px; background: #fff; }
    .card { max-width: 640px; margin: 0 auto; border: 1px solid #d7e0ea; border-radius: 16px; padding: 28px; }
    .brand { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #e5eaf0; padding-bottom: 14px; margin-bottom: 20px; }
    .brand h1 { font-size: 20px; margin: 0; color: #102B42; }
    .badge { font-size: 11px; font-weight: 700; color: #0D9488; text-transform: uppercase; letter-spacing: 0.06em; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
    .label { font-size: 11px; color: #5B6B7F; margin: 0 0 2px; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-size: 14px; font-weight: 600; margin: 0; }
    .token { font-family: ui-monospace, monospace; font-size: 28px; font-weight: 700; color: #0D9488; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { padding: 10px 8px; border-bottom: 1px solid #e5eaf0; font-size: 13px; text-align: left; }
    .right { text-align: right; font-family: ui-monospace, monospace; }
    .total { font-size: 16px; font-weight: 700; color: #102B42; }
    .foot { margin-top: 24px; font-size: 11px; color: #5B6B7F; text-align: center; }
    @media print { .no-print { display: none; } body { padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">${bodyHtml}
    <p class="foot">CareLink Demonstration Receipt · Not for emergency medical use</p>
    <div class="no-print" style="text-align:center;margin-top:16px;">
      <button onclick="window.print()" style="background:#0D9488;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:600;cursor:pointer;">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`);
  win.document.close();
}

export function printAppointmentReceipt(appointment: Appointment, hospitalName: string): void {
  openPrintDocument(
    `CareLink Appointment — ${appointment.tokenNumber}`,
    `
      <div class="brand">
        <h1>CareLink Appointment Pass</h1>
        <span class="badge">${escapeHtml(appointment.status.replace('_', ' '))}</span>
      </div>
      <div style="text-align:center;margin-bottom:20px;">
        <p class="label">Queue Token</p>
        <p class="token">${escapeHtml(appointment.tokenNumber)}</p>
        <p class="label">Verification ID: ${escapeHtml(appointment.id.toUpperCase())}</p>
      </div>
      <div class="grid">
        <div><p class="label">Hospital</p><p class="val">${escapeHtml(hospitalName)}</p></div>
        <div><p class="label">Department</p><p class="val">${escapeHtml(appointment.department)}</p></div>
        <div><p class="label">Patient</p><p class="val">${escapeHtml(appointment.patientName)} (${escapeHtml(appointment.patientMrn)})</p></div>
        <div><p class="label">Doctor</p><p class="val">${escapeHtml(appointment.doctorName)}</p></div>
        <div><p class="label">Date & Slot</p><p class="val">${escapeHtml(appointment.date)} · ${escapeHtml(appointment.slot)}</p></div>
        <div><p class="label">Consultation Fee</p><p class="val">${escapeHtml(formatINR(appointment.fee))} (${escapeHtml(appointment.paymentStatus.replace(/_/g, ' '))})</p></div>
      </div>
      <div><p class="label">Reason for Visit</p><p class="val" style="font-weight:400;">${escapeHtml(appointment.reason)}</p></div>
    `
  );
}

export function printInvoiceReceipt(invoice: Invoice, hospitalName: string): void {
  openPrintDocument(
    `CareLink Invoice — ${invoice.id}`,
    `
      <div class="brand">
        <h1>CareLink Tax Invoice</h1>
        <span class="badge">${escapeHtml(invoice.status.replace('_', ' '))}</span>
      </div>
      <div class="grid">
        <div><p class="label">Invoice ID</p><p class="val" style="font-family:monospace;">${escapeHtml(invoice.id)}</p></div>
        <div><p class="label">Issued Date</p><p class="val">${escapeHtml(invoice.issuedAt)}</p></div>
        <div><p class="label">Hospital</p><p class="val">${escapeHtml(hospitalName)}</p></div>
        <div><p class="label">Patient</p><p class="val">${escapeHtml(invoice.patientName)}</p></div>
      </div>
      <table>
        <thead>
          <tr><th>Description</th><th>Category</th><th class="right">Amount</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(invoice.description)}</td>
            <td>${escapeHtml(invoice.category)}</td>
            <td class="right">${escapeHtml(formatINR(invoice.subtotal))}</td>
          </tr>
          <tr>
            <td colspan="2">GST / Healthcare Tax</td>
            <td class="right">${escapeHtml(formatINR(invoice.tax))}</td>
          </tr>
          <tr class="total">
            <td colspan="2">Total</td>
            <td class="right">${escapeHtml(formatINR(invoice.total))}</td>
          </tr>
        </tbody>
      </table>
      ${
        invoice.paymentMethod
          ? `<p style="margin-top:14px;font-size:12px;color:#5B6B7F;">Payment Method: ${escapeHtml(invoice.paymentMethod)} · Mode: ${escapeHtml(invoice.verificationMode || 'demo_test_mode')}</p>`
          : ''
      }
    `
  );
}

export function printPatientIdCard(member: FamilyMember, hospitalName: string): void {
  openPrintDocument(
    `CareLink Patient ID — ${member.mrn}`,
    `
      <div class="brand">
        <h1>CareLink Digital Patient ID</h1>
        <span class="badge">${escapeHtml(member.relationship)}</span>
      </div>
      <div style="padding:18px;border-radius:12px;background:#102B42;color:#fff;margin-bottom:18px;">
        <p style="font-size:11px;letter-spacing:0.08em;color:#5EEAD4;margin:0 0 6px;text-transform:uppercase;">${escapeHtml(hospitalName)}</p>
        <p style="font-size:22px;font-weight:700;margin:0;">${escapeHtml(member.name)}</p>
        <p style="font-family:monospace;font-size:14px;color:#e2e8f0;margin:6px 0 0;">MRN: ${escapeHtml(member.mrn)}</p>
      </div>
      <div class="grid">
        <div><p class="label">Date of Birth</p><p class="val">${escapeHtml(member.dob)}</p></div>
        <div><p class="label">Gender</p><p class="val" style="text-transform:capitalize;">${escapeHtml(member.gender)}</p></div>
        <div><p class="label">Blood Group</p><p class="val">${escapeHtml(member.bloodGroup)}</p></div>
        <div><p class="label">Allergies</p><p class="val">${escapeHtml(member.allergies)}</p></div>
      </div>
    `
  );
}

export function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]): void {
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
