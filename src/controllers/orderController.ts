import { Request, Response } from 'express';
import { Order, Service } from '../models';
import { email } from '../services/emailService';
import { generateCertificatePDF } from '../services/pdfService';
import { sendCertificateEmail } from '../services/emailService';

/** Create a guest order (no login required) */
export const createOrder = async (req: Request, res: Response) => {
  try {
    const { items, customerName, customerEmail, customerPhone } = req.body;

    // Validate
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No items in order.' });
    }
    if (!customerName || !customerEmail) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }

    // Fetch services and calculate total
    const serviceIds = items.map((i: any) => i.serviceId);
    const services = await Service.findAll({ where: { id: serviceIds } });
    if (services.length !== items.length) {
      return res.status(400).json({ error: 'One or more services not found.' });
    }

    let total = 0;
    const orderItems = items.map((i: any) => {
      const service = services.find((s) => s.id === i.serviceId)!;
      const lineTotal = service.price * i.quantity;
      total += lineTotal;
      return {
        serviceId: service.id,
        name: service.name,
        unitPrice: service.price,
        quantity: i.quantity,
        lineTotal,
        isCourse: service.isCourse,
      };
    });

    // Generate unique order number
    const orderNumber = 'KGS-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();

    // Create order
    const order = await Order.create({
      orderNumber,
      customerName,
      customerEmail,
      customerPhone: customerPhone || null,
      total,
      status: 'pending',
      paymentStatus: 'pending',
      items: orderItems,
    });

    // Send confirmation email
    await email.sendOrderSubmittedEmail({
      to: customerEmail,
      name: customerName,
      orderNumber: order.orderNumber,
    });

    // If any item is a course, generate and send certificate
    const courseItems = orderItems.filter((i: any) => i.isCourse);
    for (const item of courseItems) {
      try {
        const pdfBuffer = await generateCertificatePDF(
          customerName,
          item.name,
          orderNumber
        );
        await email.sendCertificateEmail(customerEmail, pdfBuffer);
      } catch (certErr) {
        console.error('Certificate generation error:', certErr);
      }
    }

    res.status(201).json({ order });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order.' });
  }
};

/** Get all orders (public – by email or all) */
export const listOrders = async (req: Request, res: Response) => {
  try {
    const { email } = req.query;
    const where: any = {};
    if (email) where.customerEmail = email;
    
    const orders = await Order.findAll({
      where,
      order: [['createdAt', 'DESC']]
    });
    res.json({ orders });
  } catch (error) {
    console.error('List orders error:', error);
    res.status(500).json({ error: 'Could not fetch orders.' });
  }
};

/** Get a single order by order number */
export const getOrderByNumber = async (req: Request, res: Response) => {
  try {
    const { orderNumber } = req.params;
    const order = await Order.findOne({ where: { orderNumber } });
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    res.json({ order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Could not fetch order.' });
  }
};