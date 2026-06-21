/**
 * AI assistant for the enquiry chat.
 * - If OPENAI_API_KEY is set → routes to an LLM with business knowledge injected.
 * - Otherwise → a fast built-in intent engine using the live catalogue.
 */
import { env } from '../config/env';
import { Service } from '../models';

let cache: any[] | null = null;
let cacheAt = 0;

async function getCatalogue() {
  if (cache && Date.now() - cacheAt < 60_000) return cache;
  const rows = await Service.findAll({ where: { active: true }, order: [['category', 'ASC'], ['displayOrder', 'ASC']], raw: true });
  cache = rows;
  cacheAt = Date.now();
  return rows;
}

function money(n: number) {
  return env.paypal.currency === 'ZAR' ? `R ${Number(n).toFixed(2)}` : `${env.paypal.currency} ${Number(n).toFixed(2)}`;
}

function match(text: string, keywords: string[]) {
  const t = ` ${text.toLowerCase()} `;
  return keywords.some((k) => t.includes(k));
}

async function knowledgeText(): Promise<string> {
  const services = await getCatalogue();
  const byCat: Record<string, string[]> = {};
  for (const s of services) (byCat[s.category] ||= []).push(`${s.name} — ${money(s.price)} ${s.unit}`);
  let txt = `${env.appName} is a computer-services business in ${env.business.address}.\n`;
  txt += `Contact: ${env.business.phone} (phone/WhatsApp), ${env.business.email}. Hours: Mon–Fri 08:00–17:00, Sat 09:00–13:00.\n`;
  txt += `Services & prices:\n`;
  for (const [cat, items] of Object.entries(byCat)) txt += `• ${cat}: ${items.join('; ')}.\n`;
  txt += `Courses issue a Certificate of Completion. Payments via PayPal. Appointments get a 10-digit code.`;
  return txt;
}

function handoff(): string {
  return `You can reach a human helper directly:\n• WhatsApp: ${env.business.whatsapp}\n• Call: ${env.business.phone}\n• Email: ${env.business.email}\nOr tap "Talk to a human" to log a support ticket.`;
}

async function localAnswer(message: string): Promise<string> {
  const services = await getCatalogue();
  const m = message.toLowerCase().trim();

  if (match(m, ['hello', 'hi', 'hey', 'sawubona', 'molo', 'dumela', 'good morning', 'good afternoon']))
    return `Hi there! 👋 I'm the ${env.appName} assistant. I can help with services, pricing, courses & certificates, appointments or payments. What do you need?`;

  if (match(m, ['thank', 'siyabonga', 'enkosi'])) return `You're welcome! 😊 Anything else?`;

  if (match(m, ['human', 'agent', 'person', 'speak to', 'talk to', 'whatsapp', 'call you'])) return handoff();

  if (match(m, ['hour', 'open', 'close', 'what time']))
    return `Our hours: Mon–Fri 08:00–17:00, Sat 09:00–13:00. Book an appointment on the Appointments page. 🙂`;

  if (match(m, ['where', 'location', 'address', 'find you', 'directions']))
    return `We're at ${env.business.address}. Call/WhatsApp ${env.business.phone}.`;

  if (match(m, ['contact', 'email', 'phone', 'number', 'reach']))
    return `📞 Phone/WhatsApp: ${env.business.phone}\n✉️ Email: ${env.business.email}`;

  if (match(m, ['pay', 'payment', 'paypal', 'card', 'checkout', 'how do i pay']))
    return `We accept payment via PayPal (cards supported). Pick a service, click Order, then check out securely. You'll receive a proof-of-purchase receipt by email and SMS. 🔒`;

  if (match(m, ['certificate', 'course', 'accredited', 'verify'])) {
    const courses = services.filter((s: any) => s.isCourse);
    const list = courses.map((c: any) => `• ${c.name} — ${money(c.price)} ${c.unit}`).join('\n');
    return `🎓 Courses (each includes a Certificate of Completion):\n${list}\nAfter completing a course you'll receive a verifiable certificate by email.`;
  }

  if (match(m, ['appointment', 'book', 'booking', 'schedule', 'reserve']))
    return `Book an appointment on our Appointments page — choose a date, time and service, and you'll get a unique 10-digit booking code by email and SMS. 📅`;

  if (match(m, ['repair', 'fix', 'broken', 'laptop', 'desktop', 'pc', 'slow']))
    return `We do computer & laptop repairs 🛠️ — diagnostics from ${money(150)}, Windows 10 (${money(450)}) and Windows 11 (${money(650)}). Book an appointment for an inspection.`;

  if (match(m, ['cv', 'resume', 'typing', 'print', 'photocopy', 'copy', 'essay']))
    return `Typing & Printing: CV typing ${money(13)}, CV+printing ${money(19)}, CV revamp ${money(50)}, essay typing ${money(15)}/page, prints from ${money(3)}/page.`;

  if (match(m, ['price', 'cost', 'how much', 'fee', 'charge', 'rates'])) {
    const byCat: Record<string, string[]> = {};
    for (const s of services) (byCat[s.category] ||= []).push(`${s.name}: ${money(s.price)} ${s.unit}`);
    let out = 'Here are our prices:\n';
    for (const [cat, items] of Object.entries(byCat)) out += `${cat}\n${items.map((i) => '• ' + i).join('\n')}\n`;
    return out.trim();
  }

  if (match(m, ['service', 'offer', 'do you', 'help with', 'what can']))
    return `We offer: ${[...new Set(services.map((s: any) => s.category))].join(', ')}. What are you interested in?`;

  return `I can help with services, prices, courses & certificates, appointments, payments, hours or location. Could you be more specific? Or tap "Talk to a human" below. 🙂`;
}

/** OpenAI Chat Completions via native fetch. */
async function llmRespond(message: string): Promise<string> {
  const system = `You are the friendly assistant for ${env.appName}, a computer-services business in ${env.business.address}. Answer using ONLY the facts below. Be concise and warm. If a question needs a person, suggest WhatsApp ${env.business.whatsapp}, phone ${env.business.phone} or email ${env.business.email}. Never invent prices.\n\n${await knowledgeText()}`;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.openai.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: env.openai.model, temperature: 0.4, messages: [{ role: 'system', content: system }, { role: 'user', content: message }] }),
  });
  if (!res.ok) throw new Error(`LLM error ${res.status}`);
  const data: any = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || localAnswer(message);
}

/** Main entry. */
export async function respond(message: string): Promise<{ reply: string; escalate: boolean }> {
  try {
    if (env.openai.enabled) {
      const reply = await llmRespond(message);
      const escalate = /(human|agent|speak to (?:a )?(?:person|human)|talk to (?:a )?(?:person|human|someone))/i.test(message);
      return { reply, escalate };
    }
    const reply = await localAnswer(message);
    return { reply, escalate: false };
  } catch {
    const reply = await localAnswer(message);
    return { reply, escalate: false };
  }
}
