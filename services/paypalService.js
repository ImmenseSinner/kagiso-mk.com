/**
 * PayPal integration (Orders v2 REST API).
 *
 * Uses native fetch (Node 18+) — no SDK version lock-in.
 * Endpoints:
 *   - createOrder : create a PayPal order for our cart
 *   - captureOrder: capture funds (also VERIFIES the payment is legitimate)
 *   - getOrder    : re-fetch an order's status for verification
 *
 * The "API to check legitimacy" requirement is satisfied by captureOrder +
 * getOrder: we confirm status === COMPLETED and that the captured amount
 * matches what we expect before marking an order paid.
 */
const env = require('../config/env');
const log = require('../utils/logger');

const BASE = () => env.paypal.apiBase;

let cachedToken = null; // { token, expiresAt }

/** OAuth2 client-credentials access token (cached until expiry). */
async function getAccessToken() {
  if (!env.paypal.enabled) {
    throw new Error('PayPal credentials are not configured.');
  }
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token;
  }
  const auth = Buffer.from(`${env.paypal.clientId}:${env.paypal.clientSecret}`).toString('base64');
  const res = await fetch(`${BASE()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`PayPal auth failed (${res.status}): ${detail}`);
  }
  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return cachedToken.token;
}

async function authHeaders() {
  return {
    Authorization: `Bearer ${await getAccessToken()}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Create a PayPal order.
 * @param {Array} items  [{name, unit_amount, quantity, description}]
 * @param {Object} total {value, currency_code}
 * @returns PayPal order object (with id + approve link)
 */
async function createOrder(items, total) {
  const currency = env.paypal.currency;
  const body = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        description: `${env.appName} — services`,
        amount: {
          currency_code: currency,
          value: Number(total.value).toFixed(2),
          breakdown: {
            item_total: {
              currency_code: currency,
              value: Number(total.value).toFixed(2),
            },
          },
        },
        items: items.map((i) => ({
          name: String(i.name).slice(0, 127),
          quantity: String(i.quantity),
          unit_amount: {
            currency_code: currency,
            value: Number(i.unit_amount).toFixed(2),
          },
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

  const res = await fetch(`${BASE()}/v2/checkout/orders`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    log.error('PayPal createOrder failed', data);
    throw new Error(data.message || 'PayPal could not create the order.');
  }
  return data;
}

/**
 * Capture payment for an approved PayPal order.
 * This is the primary legitimacy check: a successful capture with status
 * COMPLETED means real funds were authorised.
 */
async function captureOrder(paypalOrderId) {
  const res = await fetch(`${BASE()}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: 'POST',
    headers: await authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    log.error('PayPal capture failed', data);
    throw new Error(data.message || 'PayPal capture failed.');
  }
  return data;
}

/**
 * Re-fetch an order to independently verify its status (legitimacy check).
 */
async function getOrder(paypalOrderId) {
  const res = await fetch(`${BASE()}/v2/checkout/orders/${paypalOrderId}`, {
    headers: await authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    log.error('PayPal getOrder failed', data);
    throw new Error(data.message || 'PayPal could not fetch the order.');
  }
  return data;
}

/**
 * Verify a captured payment is legitimate:
 *  - status COMPLETED
 *  - gross amount matches expected total
 * Returns { verified, captureId, amount }.
 */
function inspectCapture(captureResult, expectedTotal) {
  const unit = captureResult.purchase_units?.[0]?.payments?.captures?.[0];
  if (!unit) return { verified: false, reason: 'No capture unit found' };
  if (unit.status !== 'COMPLETED') {
    return { verified: false, reason: `Capture status ${unit.status}` };
  }
  const paid = Number(unit.amount?.value);
  if (expectedTotal != null && Math.abs(paid - Number(expectedTotal)) > 0.01) {
    return { verified: false, reason: `Amount mismatch (paid ${paid}, expected ${expectedTotal})` };
  }
  return {
    verified: true,
    captureId: unit.id,
    amount: paid,
    currency: unit.amount?.currency_code,
  };
}

module.exports = {
  createOrder,
  captureOrder,
  getOrder,
  inspectCapture,
  isConfigured: () => env.paypal.enabled,
};
