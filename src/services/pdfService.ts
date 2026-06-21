/**
 * PDF service — generates a professional, verifiable Certificate of Completion.
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { env } from '../config/env';

export interface CertificateData {
  studentName: string;
  courseName: string;
  certificateNumber: string;
  verificationCode: string;
  issuedAt?: Date;
}

export async function buildCertificatePdf(data: CertificateData): Promise<Uint8Array> {
  const { studentName, courseName, certificateNumber, verificationCode, issuedAt } = data;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const italic = await doc.embedFont(StandardFonts.TimesRomanItalic);

  const page = doc.addPage([841.89, 595.28]); // A4 landscape
  const { width, height } = page.getSize();

  const NAVY = rgb(0.04, 0.16, 0.55);
  const GOLD = rgb(0.8, 0.6, 0.1);
  const DARK = rgb(0.15, 0.17, 0.21);
  const GREY = rgb(0.4, 0.43, 0.48);

  // Borders
  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: NAVY, borderWidth: 3 });
  page.drawRectangle({ x: 34, y: 34, width: width - 68, height: height - 68, borderColor: GOLD, borderWidth: 1 });

  const title = env.appName.toUpperCase();
  page.drawText(title, { x: width / 2 - bold.widthOfTextAtSize(title, 26) / 2, y: height - 90, size: 26, font: bold, color: NAVY });

  // Seal
  const sealX = width / 2, sealY = height - 150;
  page.drawCircle({ x: sealX, y: sealY, size: 26, borderColor: GOLD, borderWidth: 2 });
  page.drawText('KG', { x: sealX - bold.widthOfTextAtSize('KG', 16) / 2, y: sealY - 6, size: 16, font: bold, color: GOLD });

  const heading = 'CERTIFICATE OF COMPLETION';
  page.drawText(heading, { x: width / 2 - bold.widthOfTextAtSize(heading, 20) / 2, y: height - 200, size: 20, font: bold, color: DARK });

  const sub = 'This is proudly presented to';
  page.drawText(sub, { x: width / 2 - italic.widthOfTextAtSize(sub, 13) / 2, y: height - 235, size: 13, font: italic, color: GREY });

  // Student name (auto-shrink)
  let nameSize = 34;
  while (bold.widthOfTextAtSize(studentName, nameSize) > width - 200 && nameSize > 16) nameSize -= 1;
  page.drawText(studentName, { x: width / 2 - bold.widthOfTextAtSize(studentName, nameSize) / 2, y: height - 285, size: nameSize, font: bold, color: NAVY });
  const underlineWidth = Math.min(420, bold.widthOfTextAtSize(studentName, nameSize) + 40);
  page.drawRectangle({ x: width / 2 - underlineWidth / 2, y: height - 295, width: underlineWidth, height: 2, color: GOLD });

  const desc = 'for successfully completing the course in';
  page.drawText(desc, { x: width / 2 - font.widthOfTextAtSize(desc, 13) / 2, y: height - 320, size: 13, font, color: GREY });

  let courseSize = 20;
  while (bold.widthOfTextAtSize(courseName, courseSize) > width - 220 && courseSize > 12) courseSize -= 1;
  page.drawText(courseName, { x: width / 2 - bold.widthOfTextAtSize(courseName, courseSize) / 2, y: height - 350, size: courseSize, font: bold, color: DARK });

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' });
  page.drawText('_______________________', { x: 90, y: 110, size: 12, font, color: DARK });
  page.drawText('K. G. — Director', { x: 110, y: 92, size: 11, font, color: GREY });
  page.drawText('_______________________', { x: width - 220, y: 110, size: 12, font, color: DARK });
  page.drawText(`Date: ${dateStr}`, { x: width - 205, y: 92, size: 11, font, color: GREY });

  page.drawText(`Certificate No: ${certificateNumber}`, { x: 90, y: 60, size: 10, font, color: GREY });
  page.drawText(`Verify code: ${verificationCode}`, { x: width - 250, y: 60, size: 10, font, color: GREY });

  // QR code linking to public verification
  const verifyUrl = `${env.clientUrl}/verify/${verificationCode}`;
  const qrPng = await QRCode.toBuffer(verifyUrl, { margin: 0, width: 240 });
  const qrImg = await doc.embedPng(qrPng);
  page.drawImage(qrImg, { x: width / 2 - 30, y: 45, width: 60, height: 60 });
  const scanText = 'Scan to verify';
  page.drawText(scanText, { x: width / 2 - font.widthOfTextAtSize(scanText, 8) / 2, y: 36, size: 8, font, color: GREY });

  return doc.save();
}
