/**
 * Appointment controller — create (unique 10-digit code), confirm, list.
 * Open to everyone; login not required for booking.
 */
import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { Appointment, AppointmentStatus, Service } from '../models';
import { AuthedRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { generateUniqueBookingCode, isValidEmail } from '../utils/generateCode';
import { sendAppointmentEmail } from '../services/emailService';
import { sendAppointmentSms } from '../services/smsService';
import { logger } from '../utils/logger';

const createSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().refine(isValidEmail, 'Valid email required'),
  phone: z.string().min(9),
  serviceId: z.number().int().positive().optional().nullable(),
  preferredDate: z.string(), // YYYY-MM-DD
  preferredTime: z.string(),
  location: z.string().default('On-site or Online'),
  notes: z.string().optional(),
});

export const validateCreateAppointment = validate(createSchema);

/** Create an appointment + send a 10-digit code by email/SMS. */
export async function createAppointment(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const body = req.body;
    const today = new Date().toISOString().slice(0, 10);
    if (body.preferredDate < today) {
      return res.status(400).json({ error: 'Please choose a date in the future.' });
    }

    let serviceName: string | null = 'General enquiry';
    if (body.serviceId) {
      const svc = await Service.findByPk(body.serviceId);
      if (svc) serviceName = svc.name;
    }

    const bookingCode = await generateUniqueBookingCode(async (code) => {
      const found = await Appointment.findOne({ where: { bookingCode: code } });
      return !!found;
    });

    const appt = await Appointment.create({
      bookingCode,
      userId: req.user?.id || null,
      fullName: body.fullName.trim(),
      email: body.email.toLowerCase().trim(),
      phone: body.phone,
      serviceId: body.serviceId || null,
      serviceName,
      preferredDate: body.preferredDate,
      preferredTime: body.preferredTime,
      location: body.location,
      notes: body.notes || null,
      status: AppointmentStatus.REQUESTED,
    });

    // Send confirmations (failures are non-blocking)
    try {
      await sendAppointmentEmail({
        to: appt.email,
        name: appt.fullName,
        appt: { bookingCode, serviceName, preferredDate: appt.preferredDate, preferredTime: appt.preferredTime, location: appt.location },
      });
    } catch (e: any) {
      logger.error('Appointment email failed', { error: e.message });
    }
    try {
      await sendAppointmentSms(appt.phone, bookingCode, appt.preferredDate, appt.preferredTime);
    } catch (e: any) {
      logger.error('Appointment SMS failed', { error: e.message });
    }

    res.status(201).json({
      message: 'Appointment requested. A 10-digit code was sent to your email.',
      appointment: appt,
    });
  } catch (err) {
    next(err);
  }
}

/** Fetch an appointment by its 10-digit code. */
export async function getAppointment(req: any, res: Response, next: NextFunction) {
  try {
    const appt = await Appointment.findOne({ where: { bookingCode: req.params.code } });
    if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
    res.json({ appointment: appt });
  } catch (err) {
    next(err);
  }
}

/** List the current user's appointments. */
export async function listAppointments(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const appointments = await Appointment.findAll({
      where: { userId: req.user!.id },
      order: [['createdAt', 'DESC']],
    });
    res.json({ appointments });
  } catch (err) {
    next(err);
  }
}
