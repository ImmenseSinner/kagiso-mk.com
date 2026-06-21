/**
 * Certificate service.
 *
 * Generates a professional, verifiable PDF "Certificate of Completion" for a
 * course, and persists a certificate record in the database.
 *
 * Authenticity ("must use API to check legitimacy"): every certificate has a
 * unique verification_code and is verifiable via the public /verify endpoint
 * and the QR code printed on the PDF.
 */
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const QRCode = require('qrcode');
const db = require('../config/database');
const env = require('../config/env');
const { randomToken } = require('../utils/helpers');

/** Build the certificate PDF bytes. */
async function buildCertificatePdf({ studentName, courseName, certificateNumber, verificationCode, issuedAt }) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const italic = await doc.embedFont(StandardFonts.TimesRomanItalic);

  // A4 landscape
  const page = doc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();

  const NAVY = rgb(0.04, 0.16, 0.55);
  const GOLD = rgb(0.80, 0.60, 0.10);
  const DARK = rgb(0.15, 0.17, 0.21);
  const GREY = rgb(0.4, 0.43, 0.48);

  // Outer border
  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: NAVY, borderWidth: 3 });
  // Inner gold border
  page.drawRectangle({ x: 34, y: 34, width: width - 68, height: height - 68, borderColor: GOLD, borderWidth: 1 });

  // Header
  page.drawText(env.appName.toUpperCase(), {
    x: width / 2 - bold.widthOfTextAtSize(env.appName.toUpperCase(), 26) / 2,
    y: height - 90,
    size: 26,
    font: bold,
    color: NAVY,
  });

  // Seal / monogram circle
  const sealX = width / 2;
  const sealY = height - 150;
  page.drawCircle({ x: sealX, y: sealY, size: 26, borderColor: GOLD, borderWidth: 2 });
  page.drawText('KG', {
    x: sealX - bold.widthOfTextAtSize('KG', 16) / 2,
    y: sealY - 6,
    size: 16,
    font: bold,
    color: GOLD,
  });

  page.drawText('CERTIFICATE OF COMPLETION', {
    x: width / 2 - bold.widthOfTextAtSize('CERTIFICATE OF COMPLETION', 20) / 2,
    y: height - 200,
    size: 20,
    font: bold,
    color: DARK,
  });

  page.drawText('This is proudly presented to', {
    x: width / 2 - italic.widthOfTextAtSize('This is proudly presented to', 13) / 2,
    y: height - 235,
    size: 13,
    font: italic,
    color: GREY,
  });

  // Student name (auto-shrink)
  let nameSize = 34;
  let nameText = studentName;
  while (bold.widthOfTextAtSize(nameText, nameSize) > width - 200 && nameSize > 16) nameSize -= 1;
  page.drawText(nameText, {
    x: width / 2 - bold.widthOfTextAtSize(nameText, nameSize) / 2,
    y: height - 285,
    size: nameSize,
    font: bold,
    color: NAVY,
  });

  // Gold underline
  const underlineWidth = Math.min(420, bold.widthOfTextAtSize(nameText, nameSize) + 40);
  page.drawRectangle({
    x: width / 2 - underlineWidth / 2,
    y: height - 295,
    width: underlineWidth,
    height: 2,
    color: GOLD,
  });

  const desc = `for successfully completing the course in`;
  page.drawText(desc, {
    x: width / 2 - font.widthOfTextAtSize(desc, 13) / 2,
    y: height - 320,
    size: 13,
    font,
    color: GREY,
  });

  // Course name (auto-shrink)
  let courseSize = 20;
  while (bold.widthOfTextAtSize(courseName, courseSize) > width - 220 && courseSize > 12) courseSize -= 1;
  page.drawText(courseName, {
    x: width / 2 - bold.widthOfTextAtSize(courseName, courseSize) / 2,
    y: height - 350,
    size: courseSize,
    font: bold,
    color: DARK,
  });

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString('en-ZA', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  // Left: signature
  page.drawText('_______________________', { x: 90, y: 110, size: 12, font, color: DARK });
  page.drawText('K. G. — Director', { x: 110, y: 92, size: 11, font, color: GREY });

  // Right: date
  page.drawText('_______________________', { x: width - 220, y: 110, size: 12, font, color: DARK });
  page.drawText(`Date: ${dateStr}`, { x: width - 205, y: 92, size: 11, font, color: GREY });

  // Certificate number + verification code
  page.drawText(`Certificate No: ${certificateNumber}`, {
    x: 90, y: 60, size: 10, font, color: GREY,
  });
  page.drawText(`Verify code: ${verificationCode}`, {
    x: width - 250, y: 60, size: 10, font, color: GREY,
  });

  // QR code for verification (bottom centre)
  const verifyUrl = `${env.baseUrl}/verify/${verificationCode}`;
  const qrPng = await QRCode.toBuffer(verifyUrl, { margin: 0, width: 240 });
  const qrImg = await doc.embedPng(qrPng);
  page.drawImage(qrImg, { x: width / 2 - 30, y: 45, width: 60, height: 60 });
  page.drawText('Scan to verify', {
    x: width / 2 - font.widthOfTextAtSize('Scan to verify', 8) / 2,
    y: 36, size: 8, font, color: GREY,
  });

  return doc.save();
}

/** Build the certificate number like KGS-CERT-YYYY-XXXXXX */
function buildCertificateNumber() {
  const y = new Date().getUTCFullYear();
  const rnd = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `KGS-CERT-${y}-${rnd}`;
}

/**
 * Issue (and persist) a certificate for an order item that is a course.
 * Returns an array of created certificate records (without pdf bytes).
 */
async function issueCertificatesForOrder(order) {
  const [items] = await db.query(
    `SELECT oi.*, s.is_course
     FROM order_items oi
     LEFT JOIN services s ON s.id = oi.service_id
     WHERE oi.order_id = ?`,
    [order.id]
  );

  const issued = [];
  for (const item of items) {
    if (!item.is_course) continue;
    const certNumber = buildCertificateNumber();
    const code = randomToken(8);
    await db.query(
      `INSERT INTO certificates (certificate_number, order_id, user_id, student_name, course_name, verification_code)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [certNumber, order.id, order.user_id, order.customer_name, item.name, code]
    );
    issued.push({
      certificate_number: certNumber,
      order_id: order.id,
      user_id: order.user_id,
      student_name: order.customer_name,
      course_name: item.name,
      verification_code: code,
    });
  }
  return issued;
}

/**
 * Look up a certificate by verification code (public verification).
 */
async function findByVerificationCode(code) {
  const [rows] = await db.query('SELECT * FROM certificates WHERE verification_code = ?', [code]);
  return rows[0] || null;
}

module.exports = {
  buildCertificatePdf,
  issueCertificatesForOrder,
  findByVerificationCode,
  buildCertificateNumber,
};
