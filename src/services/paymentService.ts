/**
 * PayPal payment service — Orders v2 REST API via native fetch.
 * createOrder → captureOrder (this is the legitimacy check) → inspectCapture.
 */
import { env } from '../config/env';
import { apiBase, authHeaders, paypalConfigured } from '../config/paypal';
import { logger } from '../utils/logger';

export interface PayPalItem {
  name: string;
  unitAmount: number;
  quantity: number;
}

interface PayPalOrderResponse {
  id: string;
  status: string;
  links: Array<{ href: string; rel: string }>;
}

/** Create a PayPal order for our cart. */
export async function createOrder(items: PayPalItem[], total: number): Promise<PayPalOrderResponse> {
  const currency = env.paypal.currency;
  const body = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        description: `${env.appName} — services`,
        amount: {
          currency_code: currency,
          value: total.toFixed(2),
          breakdown: { item_total: { currency_code: currency, value: total.toFixed(2) } },
        },
        items: items.map((i) => ({
          name: String(i.name).slice(0, 127),
          quantity: String(i.quantity),
          unit_amount: { currency_code: currency, value: Number(i.unitAmount).toFixed(2) },
          category: 'DIGITAL_GOODS',
        })),
      },
    ],
    application_context: {
      brand_name: env.appName,
      user_action: 'PAY_NOW',
      shipping_preference: 'NO_SHIPPING',
    },
  };

  const res = await fetch(`${apiBase()}/v2/checkout/orders`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });
  const data: any = await res.json();
  if (!res.ok) {
    logger.error('PayPal createOrder failed', data);
    throw new Error(data.message || 'PayPal could not create the order.');
  }
  return data as PayPalOrderResponse;
}

/** Capture an approved order (the primary legitimacy check). */
export async function captureOrder(paypalOrderId: string): Promise<any> {
  const res = await fetch(`${apiBase()}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: 'POST',
    headers: await authHeaders(),
  });
  const data: any = await res.json();
  if (!res.ok) {
    logger.error('PayPal capture failed', data);
    throw new Error(data.message || 'PayPal capture failed.');
  }
  return data;
}

/** Inspect a capture result to confirm the payment is legitimate. */
export function inspectCapture(captureResult: any, expectedTotal?: number) {
  const unit = captureResult?.purchase_units?.[0]?.payments?.captures?.[0];
  if (!unit) return { verified: false, reason: 'No capture unit found' };
  if (unit.status !== 'COMPLETED') return { verified: false, reason: `Capture status ${unit.status}` };
  const paid = Number(unit.amount?.value);
  if (expectedTotal != null && Math.abs(paid - Number(expectedTotal)) > 0.01) {
    return { verified: false, reason: `Amount mismatch (paid ${paid}, expected ${expectedTotal})` };
  }
  return { verified: true, captureId: unit.id as string, amount: paid, currency: unit.amount?.currency_code };
}

export const isPaymentConfigured = paypalConfigured;
