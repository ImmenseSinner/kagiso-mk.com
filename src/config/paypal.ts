/**
 * PayPal API config + base URL helper.
 * Uses native fetch (Node 18+) to call the PayPal Orders v2 REST API.
 */
import { env } from './env';

export function apiBase(): string {
  return env.paypal.mode === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

export const paypalConfigured = env.paypal.enabled;

let cachedToken: { token: string; expiresAt: number } | null = null;

/** OAuth2 access token (cached until expiry). */
export async function getAccessToken(): Promise<string> {
  if (!env.paypal.enabled) throw new Error('PayPal credentials are not configured.');
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) return cachedToken.token;

  const auth = Buffer.from(`${env.paypal.clientId}:${env.paypal.clientSecret}`).toString('base64');
  const res = await fetch(`${apiBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return cachedToken.token;
}

export async function authHeaders(): Promise<Record<string, string>> {
  return {
    Authorization: `Bearer ${await getAccessToken()}`,
    'Content-Type': 'application/json',
  };
}

export default { apiBase, getAccessToken, authHeaders, paypalConfigured };
