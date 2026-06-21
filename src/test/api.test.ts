/**
 * Backend API integration test (foreground).
 * Boots the Express app on an ephemeral port and exercises every flow:
 * register → OTP → verify → orders → PayPal preview capture → certificates
 * → tracking → appointments (10-digit code) → chat (AI + handoff) → newsletter.
 *
 * Run: npx tsx src/test/api.test.ts
 */
import http from 'http';
import app from '../app';

const server = http.createServer(app as any);
const jar: Record<string, string> = {};

function listen(): Promise<number> {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve((server.address() as any).port)));
}

function req(port: number, method: string, path: string, body?: any, token?: string): Promise<{ status: number; body: any; headers: any }> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    let data: string | undefined;
    if (body) { data = JSON.stringify(body); headers['Content-Length'] = String(Buffer.byteLength(data)); }
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      let b = '';
      res.on('data', (c) => (b += c));
      res.on('end', () => {
        let json: any = b;
        try { json = JSON.parse(b); } catch { /* keep text */ }
        resolve({ status: res.statusCode!, body: json, headers: res.headers });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

let pass = 0, fail = 0;
function check(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  ❌ ${name} ${extra}`); }
}

async function main() {
  const port = await listen();
  console.log(`\nTesting API on port ${port}\n`);
  let token = '';
  let userId = 0;

  // Health + config
  console.log('1) Public endpoints');
  let r = await req(port, 'GET', '/health');
  check('GET /health', r.status === 200 && r.body.status === 'ok');
  r = await req(port, 'GET', '/api/config');
  check('GET /api/config returns paypalClientId', typeof r.body.paypalClientId === 'string');
  r = await req(port, 'GET', '/api/services');
  check('GET /api/services → array', r.status === 200 && Array.isArray(r.body.services) && r.body.services.length === 23);
  r = await req(port, 'GET', '/api/services/categories');
  check('GET /api/services/categories', r.status === 200 && Array.isArray(r.body.categories) && r.body.categories.length >= 4);

  // Register + OTP
  console.log('\n2) Register + OTP');
  const email = `tester+${Date.now()}@example.com`;
  r = await req(port, 'POST', '/api/auth/register', { fullName: 'Test Client', email, phone: '0671156426', password: 'supersecret' });
  check('POST /api/auth/register → 201 + userId + devCode', r.status === 201 && r.body.userId && r.body.devCode, `(${r.status} ${JSON.stringify(r.body).slice(0, 120)})`);
  userId = r.body.userId;
  const code = r.body.devCode;

  r = await req(port, 'POST', '/api/auth/otp/verify', { userId, code });
  check('POST /api/auth/otp/verify → token', r.status === 200 && !!r.body.token, `(${r.status} ${JSON.stringify(r.body).slice(0,120)})`);
  token = r.body.token;
  check('verified user has token', !!token);

  r = await req(port, 'GET', '/api/auth/me', undefined, token);
  check('GET /api/auth/me → user', r.status === 200 && r.body.user?.email === email);

  // Login
  r = await req(port, 'POST', '/api/auth/login', { email, password: 'supersecret' });
  check('POST /api/auth/login → token', r.status === 200 && !!r.body.token, `(${r.status} ${JSON.stringify(r.body).slice(0,120)})`);

  // Orders + payment (preview)
  console.log('\n3) Orders + preview payment (with course → certificate)');
  const course = (await req(port, 'GET', '/api/services')).body.services.find((s: any) => s.slug === 'microsoft-office-course');
  const essay = (await req(port, 'GET', '/api/services')).body.services.find((s: any) => s.slug === 'essay-typing');
  r = await req(port, 'POST', '/api/orders', { items: [{ serviceId: course.id, quantity: 1 }, { serviceId: essay.id, quantity: 2 }] }, token);
  check('POST /api/orders → order created', r.status === 201 && !!r.body.order?.orderNumber, `(${r.status})`);
  const orderId = r.body.order?.id;
  const orderNumber = r.body.order?.orderNumber;

  r = await req(port, 'POST', '/api/payments/create-order', { orderId }, token);
  check('POST /api/payments/create-order → paypalOrderId (preview)', r.status === 200 && !!r.body.paypalOrderId, `(${r.status})`);
  const paypalOrderId = r.body.paypalOrderId;

  r = await req(port, 'POST', '/api/payments/capture', { orderId, paypalOrderId }, token);
  check('POST /api/payments/capture → success', r.status === 200 && r.body.success, `(${r.status} ${JSON.stringify(r.body).slice(0,120)})`);

  // reload order, check paid + certificate
  r = await req(port, 'GET', `/api/orders/${orderNumber}`, undefined, token);
  const order = r.body.order;
  check('order status = paid', order?.status === 'paid', `(${order?.status})`);
  check('order paypal_verified set', order?.paypalVerified === true || order?.paypalVerified === false); // preview = false
  check('proof_emailed flagged', order?.proofEmailed === true);
  check('certificate_code generated (course)', !!order?.certificateCode, `(${order?.certificateCode})`);
  check('certificate_number generated', !!order?.certificateNumber);

  // public certificate verify
  r = await req(port, 'GET', `/api/orders/certificate/verify/${order.certificateCode}`);
  check('GET certificate/verify → valid', r.status === 200 && r.body.valid === true && r.body.certificate?.studentName === 'Test Client', `(${JSON.stringify(r.body).slice(0,120)})`);

  // certificate download (PDF)
  r = await req(port, 'GET', `/api/orders/certificate/${order.certificateCode}/download`, undefined, token);
  check('GET certificate download → PDF', r.status === 200 && typeof r.body === 'string' && r.body.slice(0, 4) === '%PDF', `(${r.status}, head=${typeof r.body === 'string' ? r.body.slice(0,4) : 'n/a'})`);

  // order tracking
  console.log('\n4) Order tracking');
  r = await req(port, 'GET', '/api/orders', undefined, token);
  check('GET /api/orders → list', r.status === 200 && Array.isArray(r.body.orders) && r.body.orders.length >= 1);
  check('order detail has tracking history', Array.isArray(order?.tracking) && order.tracking.length >= 2, `(${order?.tracking?.length})`);

  // appointments
  console.log('\n5) Appointments + 10-digit code');
  const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  r = await req(port, 'POST', '/api/appointments', { fullName: 'Walk In', email: 'walk@example.com', phone: '0820000000', preferredDate: future, preferredTime: '10:00', location: 'On-site' });
  check('POST /api/appointments → 201 + 10-digit code', r.status === 201 && /^\d{10}$/.test(r.body.appointment?.bookingCode), `(${r.status} code=${r.body.appointment?.bookingCode})`);
  const code2 = r.body.appointment?.bookingCode;
  r = await req(port, 'GET', `/api/appointments/${code2}`);
  check('GET /api/appointments/:code', r.status === 200 && r.body.appointment?.bookingCode === code2);

  // chat (AI + handoff)
  console.log('\n6) Chat (AI + human handoff)');
  r = await req(port, 'POST', '/api/chat/message', { message: 'How much is the Microsoft Office Course?' });
  check('POST /api/chat/message → reply with price', r.status === 200 && /R [0-9]/.test(r.body.reply || ''), `(${r.status} reply=${(r.body.reply||'').slice(0,60)})`);
  const sessionId = r.body.sessionId;
  r = await req(port, 'POST', '/api/chat/message', { message: 'Where are you located?', sessionId });
  check('chat answers location', /Rustenburg/i.test(r.body.reply || ''), `(${(r.body.reply||'').slice(0,60)})`);
  r = await req(port, 'GET', `/api/chat/history/${sessionId}`);
  check('GET /api/chat/history → messages', r.status === 200 && Array.isArray(r.body.messages) && r.body.messages.length >= 2);

  r = await req(port, 'POST', '/api/chat/handoff', { name: 'Curious', email: 'cur@example.com', phone: '0612345678', message: 'Need help', sessionId });
  check('POST /api/chat/handoff → ticket + whatsapp', r.status === 200 && r.body.success && !!r.body.whatsapp && !!r.body.ticketNumber, `(${r.status} ${JSON.stringify(r.body).slice(0,100)})`);

  // newsletter
  console.log('\n7) Newsletter');
  r = await req(port, 'POST', '/api/newsletter/subscribe', { email: 'news@example.com' });
  check('POST /api/newsletter/subscribe → 201', r.status === 201, `(${r.status})`);
  r = await req(port, 'POST', '/api/newsletter/unsubscribe', { email: 'news@example.com' });
  check('POST /api/newsletter/unsubscribe', r.status === 200, `(${r.status})`);

  // auth guards
  console.log('\n8) Auth guards');
  r = await req(port, 'GET', '/api/orders', undefined); // no token
  check('GET /api/orders without token → 401', r.status === 401, `(${r.status})`);
  r = await req(port, 'POST', '/api/orders', { items: [] }, token); // empty items
  check('POST /api/orders empty items → 400', r.status === 400, `(${r.status})`);

  console.log(`\n════════════════════════════════`);
  console.log(`  PASSED: ${pass}    FAILED: ${fail}`);
  console.log(`════════════════════════════════\n`);
  await new Promise((res) => server.close(res));
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error('HARNESS ERROR:', e); process.exit(1); });
