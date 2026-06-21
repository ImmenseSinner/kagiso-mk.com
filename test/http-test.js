/**
 * Foreground integration test harness.
 * Boots the exported Express app on an ephemeral port, exercises the major
 * flows (register → OTP → login → cart → checkout → capture → certificates →
 * tracking → appointment → enquiry → verify), and prints results.
 *
 * Run: node test/http-test.js
 */
const http = require('http');
const assert = require('assert');

const app = require('../server');
const db = require('../config/database');

const server = http.createServer(app);
const cookieJar = {};

function listen() {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function request(port, method, path, body, followRedirect = true) {
  return new Promise((resolve, reject) => {
    const headers = { Host: 'localhost' };
    let data = null;
    if (body) {
      if (typeof body === 'object' && !(body instanceof URLSearchParams)) {
        data = JSON.stringify(body);
        headers['Content-Type'] = 'application/json';
      } else {
        data = body.toString();
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
      headers['Content-Length'] = Buffer.byteLength(data);
    }
    const cookies = Object.keys(cookieJar).map((k) => `${k}=${cookieJar[k]}`).join('; ');
    if (cookies) headers.Cookie = cookies;

    const req = http.request(
      { host: '127.0.0.1', port, method, path, headers },
      (res) => {
        let chunks = '';
        res.on('data', (c) => (chunks += c));
        res.on('end', () => {
          // capture set-cookie
          (res.headers['set-cookie'] || []).forEach((c) => {
            const m = c.match(/^([^=]+)=([^;]*)/);
            if (m) cookieJar[m[1]] = m[2];
          });
          resolve({ status: res.statusCode, headers: res.headers, body: chunks });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const enc = (o) => new URLSearchParams(o).toString();
let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  ❌ ${name} ${extra}`); }
}

async function main() {
  const port = await listen();
  const base = (p) => `http://127.0.0.1:${port}${p}`;
  console.log(`\nTesting on port ${port}\n`);

  // ── Public pages ────────────────────────────────────────
  console.log('1) Public pages');
  for (const p of ['/', '/services', '/prices', '/about', '/contact', '/appointment', '/enquiry', '/register', '/login']) {
    const r = await request(port, 'GET', p);
    check(`GET ${p} → 200`, r.status === 200, `(got ${r.status})`);
  }
  const home = await request(port, 'GET', '/');
  check('home renders brand', home.body.includes("KG's Computer Services"));
  check('home renders a featured service', /Computer Tutor|CV Typing/.test(home.body));
  const prices = await request(port, 'GET', '/prices');
  check('prices shows ZAR amounts', /R [0-9]+\.[0-9]{2}/.test(prices.body));

  // Dashboard requires auth → redirect
  const dash = await request(port, 'GET', '/dashboard');
  check('GET /dashboard (no auth) → 302', dash.status === 302, `(got ${dash.status})`);

  // ── Register + OTP ──────────────────────────────────────
  console.log('\n2) Register with OTP');
  const email = `tester+${Date.now()}@example.com`;
  let r = await request(port, 'POST', '/register', enc({
    full_name: 'Test Client', email, phone: '0671156426', password: 'supersecret', confirm: 'supersecret'
  }));
  check('register → redirect to verify', r.status === 302 && (r.headers.location || '').includes('verify-otp'), `(loc ${r.headers.location})`);
  check('session cookie set', !!cookieJar['kgs_sid']);

  r = await request(port, 'GET', '/verify-otp');
  check('verify-otp page loads', r.status === 200 && r.body.includes('Verify your email'));

  // In dev, the OTP is flashed; but cookieJar captured only kgs_sid. We can
  // read the code from the DB directly to simulate the user reading email.
  const [u] = await db.query('SELECT otp_code FROM users WHERE email = ?', [email]);
  // otp stored as sha256 hash in DB — so we can't reverse. Instead, rely on dev
  // flash. Let's grab it via a follow-up GET to verify-otp after redirect (flash
  // is in the session, but our cookie jar keeps the session). The flash message
  // appears on the page we already fetched? It got consumed. Let's re-request
  // register flow capturing the flashed dev code from the verify page.

  // Simpler: directly look up won't work (hashed). So we test verifyOtp by
  // issuing a fresh OTP through /resend-otp and reading the [DEV] flash from the
  // verify-otp GET response.
  r = await request(port, 'POST', '/resend-otp', enc({ email }));
  r = await request(port, 'GET', '/verify-otp');
  const codeMatch = r.body.match(/\[DEV\] Your verification code is:\s*(\d{6})/);
  let otp = codeMatch ? codeMatch[1] : null;
  check('dev OTP generated & visible', !!otp, '(no code found in verify page)');

  if (otp) {
    r = await request(port, 'POST', '/verify-otp', enc({ code: otp }));
    check('verify OTP → redirect to dashboard', r.status === 302 && (r.headers.location || '').includes('dashboard'), `(loc ${r.headers.location})`);
    // confirm logged in
    r = await request(port, 'GET', '/dashboard');
    check('dashboard now accessible', r.status === 200 && r.body.includes('My account'));
    // wrong otp path (issue another, then guess wrong)
  }

  // ── Enquiry AI chat ────────────────────────────────────
  console.log('\n3) Enquiry AI chat');
  r = await request(port, 'POST', '/enquiry/api/enquiry/chat', { message: 'How much is the Microsoft Office Course?' });
  let j; try { j = JSON.parse(r.body); } catch { j = null; }
  check('chat returns 200 JSON', r.status === 200 && j !== null);
  check('chat reply mentions a price', !!j && /R [0-9]/.test(j.reply), `(reply: ${(j && j.reply || '').slice(0, 80)})`);
  check('chat returns ticketNumber', !!j && !!j.ticketNumber);

  r = await request(port, 'POST', '/enquiry/api/enquiry/chat', { message: 'Where are you located?' });
  try { j = JSON.parse(r.body); } catch { j = null; }
  check('chat answers location', !!j && /Rustenburg/i.test(j.reply), `(reply: ${(j && j.reply || '').slice(0, 80)})`);

  // Human handoff
  r = await request(port, 'POST', '/enquiry/api/enquiry/handoff', { name: 'Curious', email: 'cur@example.com', phone: '0612345678', message: 'Need help' });
  try { j = JSON.parse(r.body); } catch { j = null; }
  check('handoff returns success + whatsapp', !!j && j.success && !!j.whatsapp, `(body: ${r.body.slice(0,120)})`);

  // ── Appointment (10-digit code) ────────────────────────
  console.log('\n4) Appointment + unique 10-digit code');
  const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  r = await request(port, 'POST', '/appointment', enc({
    full_name: 'Walk In', email: 'walk@example.com', phone: '0820000000',
    service_id: '', preferred_date: future, preferred_time: '10:00', location: 'On-site (Rustenburg)', notes: ''
  }));
  check('appointment → redirect to confirmation', r.status === 302 && (r.headers.location || '').includes('confirmation'), `(loc ${r.headers.location})`);
  const codeFromUrl = (r.headers.location || '').match(/code=(\d{10})/);
  check('appointment code is 10 digits', !!codeFromUrl, `(${codeFromUrl})`);
  if (codeFromUrl) {
    r = await request(port, 'GET', `/appointment/confirmation?code=${codeFromUrl[1]}`);
    check('confirmation page shows code', r.status === 200 && r.body.includes(codeFromUrl[1]));
  }

  // ── Cart + checkout + preview capture + certificates ──
  console.log('\n5) Cart, checkout & preview payment (with course → certificate)');
  // resolve service ids dynamically (don't hardcode)
  const [svc] = await db.query(
    "SELECT id, slug FROM services WHERE slug IN ('microsoft-office-course','essay-typing')"
  );
  const courseService = svc.find((s) => s.slug === 'microsoft-office-course');
  const essayService = svc.find((s) => s.slug === 'essay-typing');
  // add two services incl. a course
  await request(port, 'POST', '/cart/add', enc({ serviceId: courseService.id, qty: 1 }));
  await request(port, 'POST', '/cart/add', enc({ serviceId: essayService.id, qty: 2 }));
  const cart = await request(port, 'GET', '/cart');
  check('cart shows items', cart.body.includes('Microsoft Office Course'));

  r = await request(port, 'GET', '/checkout');
  check('checkout page loads', r.status === 200 && r.body.includes('paypal-button-container'));

  // create-order (preview)
  r = await request(port, 'POST', '/api/payment/create-order', {});
  let pj; try { pj = JSON.parse(r.body); } catch { pj = null; }
  check('create-order returns id + dbOrderId', !!pj && !!pj.id && !!pj.dbOrderId, `(${r.body.slice(0,120)})`);

  if (pj) {
    // capture (preview)
    r = await request(port, 'POST', '/api/payment/capture', { orderId: pj.id, dbOrderId: pj.dbOrderId });
    let cj; try { cj = JSON.parse(r.body); } catch { cj = null; }
    check('capture returns success + redirect', !!cj && cj.success && /payment\/success/.test(cj.redirectUrl || ''), `(${r.body.slice(0,150)})`);

    if (cj) {
      const orderNum = (cj.redirectUrl.match(/order=([A-Z0-9-]+)/) || [])[1];
      // success page
      r = await request(port, 'GET', `/payment/success?order=${orderNum}`);
      check('payment success page loads', r.status === 200 && r.body.includes('Payment successful'));

      // order should be marked paid in DB
      const [orders] = await db.query('SELECT status, paypal_verified, proof_emailed FROM orders WHERE order_number = ?', [orderNum]);
      check('order status = paid', orders[0] && orders[0].status === 'paid', `(${JSON.stringify(orders[0])})`);
      check('proof_emailed flagged', orders[0] && !!orders[0].proof_emailed);

      // certificate issued for the course
      const [certs] = await db.query('SELECT * FROM certificates WHERE order_id = (SELECT id FROM orders WHERE order_number = ?)', [orderNum]);
      check('certificate issued for course', certs.length === 1, `(count ${certs.length})`);

      if (certs.length) {
        // verify endpoint (public)
        r = await request(port, 'GET', `/verify/${certs[0].verification_code}`);
        check('public certificate verify works', r.status === 200 && r.body.includes('Valid certificate') && r.body.includes(certs[0].student_name));
      }

      // tracking
      r = await request(port, 'GET', '/track');
      check('tracking page lists the order', r.status === 200 && r.body.includes(orderNum));
      r = await request(port, 'GET', `/track?order=${orderNum}`);
      check('tracking shows timeline', r.status === 200 && r.body.includes('Order progress'));
    }
  }

  // ── Certificate PDF generation ─────────────────────────
  console.log('\n6) Certificate PDF generation');
  const certificateService = require('../services/certificateService');
  const pdfBytes = await certificateService.buildCertificatePdf({
    studentName: 'Jane Doe', courseName: 'Microsoft Office Course',
    certificateNumber: 'KGS-CERT-TEST-123456', verificationCode: 'abcd1234abcd1234', issuedAt: new Date()
  });
  const pdfHead = Buffer.from(pdfBytes).slice(0, 4).toString('latin1');
  check('PDF generated (starts with %PDF)', pdfHead === '%PDF', `(head: ${pdfHead})`);

  // ── Summary ─────────────────────────────────────────────
  console.log(`\n════════════════════════════════════════`);
  console.log(`  PASSED: ${pass}    FAILED: ${fail}`);
  console.log(`════════════════════════════════════════\n`);

  await new Promise((res) => server.close(res));
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error('TEST HARNESS ERROR:', e); process.exit(1); });
