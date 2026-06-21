/**
 * AI Assistant for the enquiry chat.
 *
 * Two modes:
 *   1. If OPENAI_API_KEY is configured → routes to a real LLM with the full
 *      business knowledge injected as system context.
 *   2. Otherwise → a fast built-in intent engine that answers using the live
 *      service catalogue + business facts.
 *
 * Either way, the assistant can detect when a question needs a human and
 * recommend escalation (with WhatsApp / call options).
 */
const db = require('../config/database');
const env = require('../config/env');
const { formatMoney, whatsappLink } = require('../utils/helpers');

/** Pull the catalogue once per process and cache briefly. */
let catalogueCache = null;
let catalogueCacheAt = 0;
async function getCatalogue() {
  if (catalogueCache && Date.now() - catalogueCacheAt < 60_000) return catalogueCache;
  const [rows] = await db.query('SELECT name, category, price, unit, is_course FROM services WHERE active = 1 ORDER BY category, display_order');
  catalogueCache = rows;
  catalogueCacheAt = Date.now();
  return rows;
}

const BUSINESS_FACTS = {
  name: env.appName,
  location: env.business.address,
  phone: env.business.phone,
  email: env.business.email,
  whatsapp: env.business.whatsapp,
  hours: 'Monday–Friday 08:00–17:00, Saturday 09:00–13:00, Sunday closed',
};

/** Build a compact knowledge string for the LLM and for matching. */
async function knowledgeText() {
  const services = await getCatalogue();
  const byCat = {};
  for (const s of services) (byCat[s.category] ||= []).push(`${s.name} — ${formatMoney(s.price)} ${s.unit}`);
  let txt = `${BUSINESS_FACTS.name} is a computer services business in ${BUSINESS_FACTS.location}.\n`;
  txt += `Contact: ${BUSINESS_FACTS.phone} (phone/WhatsApp), ${BUSINESS_FACTS.email}. Hours: ${BUSINESS_FACTS.hours}.\n`;
  txt += `Services & prices:\n`;
  for (const [cat, items] of Object.entries(byCat)) {
    txt += `• ${cat}: ${items.join('; ')}.\n`;
  }
  txt += `Courses issue a Certificate of Completion. Payments are via PayPal. Appointments get a unique 10-digit code. Customers register only to pay or to track an order.`;
  return txt;
}

// ── Built-in intent engine ──────────────────────────────────
function match(text, keywords) {
  const t = ` ${text.toLowerCase()} `;
  return keywords.some((k) => t.includes(k));
}

async function localAnswer(message) {
  const services = await getCatalogue();
  const m = message.toLowerCase().trim();

  // Greetings
  if (match(m, ['hello', 'hi ', 'hey', 'sawubona', 'molo', 'dumela', 'good morning', 'good afternoon', 'good evening']))
    return `Hi there! 👋 I'm the ${env.appName} assistant. I can help with our services and pricing, booking an appointment, courses & certificates, or payments. What do you need?`;

  if (match(m, ['thank', 'thanks', 'siyabonga', 'enkosi', 'thanks a lot']))
    return `You're welcome! 😊 Anything else I can help with?`;

  // Human / agent / speak to person
  if (match(m, ['human', 'agent', 'person', 'someone real', 'speak to', 'talk to', 'call you', 'whatsapp']))
    return handoff();

  // Hours
  if (match(m, ['hour', 'open', 'close', 'when can', 'what time']))
    return `Our hours: ${BUSINESS_FACTS.hours}. You can also book an appointment on the Appointments page. 🙂`;

  // Location / address / where
  if (match(m, ['where', 'location', 'address', 'find you', 'directions', 'based']))
    return `We're based at ${BUSINESS_FACTS.location}. Call/WhatsApp ${BUSINESS_FACTS.phone}.`;

  // Contact
  if (match(m, ['contact', 'email', 'phone', 'number', 'reach']))
    return `📞 Phone/WhatsApp: ${BUSINESS_FACTS.phone}\n✉️ Email: ${BUSINESS_FACTS.email}`;

  // Payment
  if (match(m, ['pay', 'payment', 'paypal', 'how do i pay', 'card', 'checkout']))
    return `We accept payment via PayPal (cards supported). To pay: pick a service on the Services page, click Order, then check out securely with PayPal. You'll receive a proof-of-purchase receipt by email and SMS. 🔒`;

  // Certificate / course
  if (match(m, ['certificate', 'certif', 'course', 'accredited', 'verify']))
    return courseAnswer(services);

  // Appointment / book
  if (match(m, ['appointment', 'book', 'booking', 'schedule', 'reserve', 'slot']))
    return `You can book an appointment on our Appointments page — just choose a date, time and service, and you'll receive a unique 10-digit booking code by email and SMS. 📅`;

  // Price of a specific service
  const priceMatch = services.find((s) =>
    m.includes(s.name.toLowerCase().split(' ')[0].toLowerCase()) && s.name.toLowerCase().split(' ')[0].length > 3
  );
  if (priceMatch) {
    return `The ${priceMatch.name} is ${formatMoney(priceMatch.price)} ${priceMatch.unit}. ${
      priceMatch.is_course ? 'This is a course and includes a Certificate of Completion. ' : ''
    }Would you like to order or book?`;
  }

  // Pricing in general
  if (match(m, ['price', 'cost', 'how much', 'fee', 'rates', 'charge', 'quote']))
    return priceList(services);

  // Services
  if (match(m, ['service', 'offer', 'do you', 'help with', 'what can']))
    return serviceList(services);

  // Repairs
  if (match(m, ['repair', 'fix', 'broken', 'laptop', 'desktop', 'pc ', 'computer not', 'slow']))
    return `We do computer & laptop repairs 🛠️ — diagnostics from ${formatMoney(150)}. We also install Windows 10 (${formatMoney(450)}) and Windows 11 (${formatMoney(650)}). Drop by or book an appointment for an inspection.`;

  // CV / typing / print
  if (match(m, ['cv', 'resume', 'typing', 'print', 'photocopy', 'copy', 'essay', 'assignment']))
    return `Typing & Printing: CV typing ${formatMoney(13)}, CV typing+printing ${formatMoney(19)}, CV revamp ${formatMoney(50)}, essay typing ${formatMoney(15)}/page, prints from ${formatMoney(3)}/page. Want to place an order?`;

  // Default
  return `I can tell you about our services & prices, courses & certificates, appointments, payments, hours or location. Could you ask a bit more specifically? Or tap "Talk to a human" below and we'll assist you directly. 🙂`;
}

function priceList(services) {
  const byCat = {};
  for (const s of services) (byCat[s.category] ||= []).push(`• ${s.name}: ${formatMoney(s.price)} ${s.unit}`);
  let out = 'Here are our prices:\n';
  for (const [cat, items] of Object.entries(byCat)) out += `${cat}\n${items.join('\n')}\n`;
  return out.trim();
}

function serviceList(services) {
  const cats = [...new Set(services.map((s) => s.category))];
  return `We offer: ${cats.join(', ')}. You can see everything with prices on our Services page. What are you interested in?`;
}

function courseAnswer(services) {
  const courses = services.filter((s) => s.is_course);
  const list = courses.map((c) => `• ${c.name} — ${formatMoney(c.price)} ${c.unit}`).join('\n');
  return `🎓 We offer these courses (each includes a Certificate of Completion):\n${list}\nAfter completing a course you'll receive a verifiable certificate by email. Want to enrol?`;
}

function handoff() {
  const wa = whatsappLink(env.business.whatsapp, "Hi KG's Computer Services, I'd like to speak to someone.");
  return `No problem! You can reach a human helper directly:\n• WhatsApp: ${env.business.whatsapp} — [chat now](${wa})\n• Call: ${env.business.phone}\n• Email: ${env.business.email}\nOr I can log a support ticket for you — just tap "Talk to a human" to create one.`;
}

/** Main entry — returns { reply, escalate, intent }. */
async function respond(message) {
  try {
    if (env.openai.enabled) {
      const reply = await llmRespond(message);
      const escalate = /(human|agent|speak to (?:a )?(?:person|human)|talk to (?:a )?(?:person|human|someone))/i.test(message);
      return { reply, escalate };
    }
    const reply = await localAnswer(message);
    const escalate = /talk to a human|human|agent/i.test(message) || /I can'?t|not sure/i.test(reply);
    return { reply, escalate: false };
  } catch (err) {
    // Fallback to local engine if the LLM errors.
    const reply = await localAnswer(message);
    return { reply, escalate: false };
  }
}

/** OpenAI Chat Completions via native fetch. */
async function llmRespond(message) {
  const system = `You are the friendly virtual assistant for ${env.appName}, a computer-services business in ${BUSINESS_FACTS.location}. Answer customer questions using ONLY the facts below. Be concise, warm and helpful. If a question is outside this scope or needs a person, suggest contacting a human via WhatsApp ${BUSINESS_FACTS.whatsapp}, phone ${BUSINESS_FACTS.phone} or email ${BUSINESS_FACTS.email}. Never invent prices not listed.\n\n${await knowledgeText()}`;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openai.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.openai.model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: message },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM error ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || localAnswer(message);
}

module.exports = { respond, knowledgeText, getCatalogue, handoff };
