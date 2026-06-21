/**
 * Email service (Nodemailer).
 *
 * Sends transactional email: OTP verification codes, payment receipts (proof
 * of purchase), appointment confirmations, and course-completion
 * certificates (as PDF attachments).
 *
 * Graceful degradation: if SMTP is not configured, the rendered email is
 * logged to the console so the flow still works during development.
 */
const nodemailer = require('nodemailer');
const env = require('../config/env');
const log = require('../utils/logger');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.enabled) return null;

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  return transporter;
}

/**
 * Low-level send. Accepts standard mail options.
 * Returns { success, messageId, preview } .
 */
async function sendMail({ to, subject, html, text, attachments = [] }) {
  const t = getTransporter();

  // No SMTP configured → log the email so flows still complete.
  if (!t) {
    log.warn('Email not sent (SMTP not configured). Logged message below.', {
      to,
      subject,
      text: (text || '').slice(0, 300),
    });
    return { success: true, messageId: 'dev-no-smtp', dev: true };
  }

  try {
    const info = await t.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
      text,
      attachments,
    });
    log.info('Email sent', { to, subject, messageId: info.messageId });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    log.error('Email send failed', { to, subject, error: err.message });
    return { success: false, error: err.message };
  }
}

// ── Templated emails ────────────────────────────────────────

/** 6-digit OTP verification email for registration/login. */
async function sendOtpEmail({ to, name, code }) {
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;background:#f7f9fc;border-radius:12px;overflow:hidden;border:1px solid #e3e8ef">
    <div style="background:#0b5fff;color:#fff;padding:24px 28px;">
      <h2 style="margin:0;font-size:20px">${escapeHtml(env.appName)}</h2>
      <p style="margin:4px 0 0;opacity:.9">Email verification</p>
    </div>
    <div style="padding:28px;">
      <p style="font-size:16px;color:#1f2937">Hi ${escapeHtml(name || 'there')},</p>
      <p style="color:#374151">Use the code below to verify your email address. It expires in 10 minutes.</p>
      <div style="text-align:center;margin:24px 0;">
        <span style="display:inline-block;font-size:34px;letter-spacing:8px;font-weight:700;background:#eaf1ff;color:#0b5fff;padding:16px 28px;border-radius:10px;">${escapeHtml(code)}</span>
      </div>
      <p style="color:#6b7280;font-size:13px">If you didn't create an account with us, you can safely ignore this email.</p>
    </div>
    <div style="padding:16px 28px;background:#eef2f7;color:#6b7280;font-size:12px;text-align:center">
      ${escapeHtml(env.business.address)} &nbsp;·&nbsp; ${escapeHtml(env.business.email)}
    </div>
  </div>`;
  return sendMail({
    to,
    subject: `Your verification code: ${code}`,
    html,
    text: `Hi ${name || 'there'}, your ${env.appName} verification code is ${code}. It expires in 10 minutes.`,
  });
}

/** Proof-of-purchase / payment receipt email. */
async function sendReceiptEmail({ to, name, order, items, verificationUrl }) {
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eef0f4">${escapeHtml(i.name)}${i.quantity > 1 ? ` × ${i.quantity}` : ''}</td>
         <td style="padding:8px;border-bottom:1px solid #eef0f4;text-align:right">${escapeHtml(i.lineTotalText || i.line_total)}</td></tr>`
    )
    .join('');

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:auto;background:#ffffff;border:1px solid #e3e8ef;border-radius:12px;overflow:hidden">
    <div style="background:#0f9d58;color:#fff;padding:24px 28px;">
      <h2 style="margin:0;font-size:20px">Payment received ✓</h2>
      <p style="margin:4px 0 0;opacity:.9">Thank you for your purchase, ${escapeHtml(name || 'customer')}.</p>
    </div>
    <div style="padding:28px;">
      <p style="color:#1f2937">This is your <strong>proof of purchase</strong>. Please keep it for your records.</p>
      <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:14px;color:#1f2937">
        <tr><td style="padding:6px 0;color:#6b7280">Order number</td><td style="padding:6px 0;text-align:right;font-weight:600">${escapeHtml(order.order_number)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Date</td><td style="padding:6px 0;text-align:right">${escapeHtml(new Date(order.paid_at || order.created_at).toLocaleString())}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Payment method</td><td style="padding:6px 0;text-align:right">PayPal (${escapeHtml(order.currency)})</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Verified</td><td style="padding:6px 0;text-align:right">✔ Yes (PayPal API)</td></tr>
      </table>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:14px;color:#1f2937">
        <thead><tr style="background:#f3f6fb"><td style="padding:8px;font-weight:600">Item</td><td style="padding:8px;text-align:right;font-weight:600">Amount</td></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><td style="padding:12px 8px;font-weight:700">Total</td><td style="padding:12px 8px;text-align:right;font-weight:700">${escapeHtml(order.totalText || order.total)}</td></tr></tfoot>
      </table>
      <p style="margin-top:20px"><a href="${escapeHtml(verificationUrl)}" style="display:inline-block;background:#0b5fff;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px">Track your order</a></p>
    </div>
    <div style="padding:16px 28px;background:#eef2f7;color:#6b7280;font-size:12px;text-align:center">
      ${escapeHtml(env.appName)} · ${escapeHtml(env.business.address)}
    </div>
  </div>`;
  return sendMail({
    to,
    subject: `Receipt for order ${order.order_number} — ${env.appName}`,
    html,
    text: `Payment received. Order ${order.order_number}. Total ${order.totalText || order.total}. Track at ${verificationUrl}`,
  });
}

/** Course-completion certificate email with PDF attachment. */
async function sendCertificateEmail({ to, name, certificate, pdfBytes }) {
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:auto;border:1px solid #e3e8ef;border-radius:12px;overflow:hidden">
    <div style="background:#7b2ff7;color:#fff;padding:24px 28px;">
      <h2 style="margin:0;font-size:20px">Congratulations, ${escapeHtml(name)}! 🎓</h2>
      <p style="margin:4px 0 0;opacity:.9">You've completed your course.</p>
    </div>
    <div style="padding:28px;">
      <p style="color:#1f2937">Attached is your <strong>Certificate of Completion</strong> for <strong>${escapeHtml(certificate.course_name)}</strong>.</p>
      <p style="color:#374151">Certificate number: <strong>${escapeHtml(certificate.certificate_number)}</strong></p>
      <p style="color:#374151">You can verify its authenticity anytime using the code below.</p>
      <div style="text-align:center;margin:20px 0;">
        <span style="display:inline-block;font-family:monospace;font-size:18px;background:#f3ecff;color:#7b2ff7;padding:12px 20px;border-radius:8px;letter-spacing:2px">${escapeHtml(certificate.verification_code)}</span>
      </div>
    </div>
  </div>`;
  return sendMail({
    to,
    subject: `Your certificate — ${certificate.course_name}`,
    html,
    text: `Hi ${name}, your certificate for ${certificate.course_name} is attached. Certificate no: ${certificate.certificate_number}. Verification code: ${certificate.verification_code}`,
    attachments: [
      {
        filename: `certificate-${certificate.certificate_number}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: 'application/pdf',
      },
    ],
  });
}

/** Appointment confirmation email with the 10-digit booking code. */
async function sendAppointmentEmail({ to, name, appointment }) {
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;border:1px solid #e3e8ef;border-radius:12px;overflow:hidden">
    <div style="background:#0b5fff;color:#fff;padding:24px 28px;">
      <h2 style="margin:0;font-size:20px">Appointment requested</h2>
      <p style="margin:4px 0 0;opacity:.9">${escapeHtml(env.appName)}</p>
    </div>
    <div style="padding:28px;">
      <p style="color:#1f2937">Hi ${escapeHtml(name)}, we've received your appointment request.</p>
      <table style="font-size:14px;color:#1f2937">
        <tr><td style="padding:6px 0;color:#6b7280">Service</td><td style="padding:6px 0;font-weight:600">${escapeHtml(appointment.service_name || 'General')}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Date</td><td style="padding:6px 0">${escapeHtml(appointment.preferred_date)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Time</td><td style="padding:6px 0">${escapeHtml(appointment.preferred_time)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Location</td><td style="padding:6px 0">${escapeHtml(appointment.location)}</td></tr>
      </table>
      <p style="color:#1f2937;margin-top:18px">Your unique booking code:</p>
      <div style="text-align:center;margin:12px 0;">
        <span style="display:inline-block;font-size:30px;letter-spacing:6px;font-weight:700;background:#eaf1ff;color:#0b5fff;padding:14px 26px;border-radius:10px">${escapeHtml(appointment.booking_code)}</span>
      </div>
      <p style="color:#6b7280;font-size:13px">Keep this code — quote it when you arrive or to reschedule.</p>
    </div>
  </div>`;
  return sendMail({
    to,
    subject: `Appointment booked — code ${appointment.booking_code}`,
    html,
    text: `Hi ${name}, your appointment for ${appointment.service_name} on ${appointment.preferred_date} at ${appointment.preferred_time} is requested. Your booking code is ${appointment.booking_code}.`,
  });
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = {
  sendMail,
  sendOtpEmail,
  sendReceiptEmail,
  sendCertificateEmail,
  sendAppointmentEmail,
  isConfigured: () => env.smtp.enabled,
};
