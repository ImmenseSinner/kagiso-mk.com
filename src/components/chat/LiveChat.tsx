import { useEffect, useRef, useState } from 'react';
import { useChat } from '../../hooks/useChat';
import { chatApi } from '../../api/chat';


const suggestions = [
  'What services do you offer?',
  'How much do you charge?',
  'Tell me about your courses and certificates',
  'How do I book an appointment?',
  'How do I pay?',
];

export default function LiveChat() {
  const { messages, loading, send } = useChat();
 
  const [input, setInput] = useState('');
  const [showHandoff, setShowHandoff] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, loading]);

  const submit = (msg: string) => {
    if (!msg.trim()) return;
    send(msg);
    setInput('');
  }

  return (
    <div className="max-w-3xl mx-auto px-5 py-12">
      <div className="flex flex-col h-[70vh] min-h-[460px] card overflow-hidden">
        <div className="bg-gradient-to-br from-navy to-brand text-white p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 grid place-items-center text-xl">🤖</div>
          <div className="flex-1"><b>KG's Assistant</b><div className="text-xs text-white/85 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> Online · answers instantly</div></div>
          <button onClick={() => setShowHandoff((s) => !s)} className="bg-white/15 hover:bg-white/25 text-white text-sm font-semibold px-3 py-1.5 rounded-lg">👤 Talk to a human</button>
        </div>

        <div ref={bodyRef} className="flex-1 overflow-y-auto p-5 bg-slate-50 space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={`max-w-[78%] p-3 rounded-2xl text-sm whitespace-pre-wrap ${m.sender === 'customer' ? 'bg-brand text-white self-end ml-auto rounded-br-sm' : 'bg-white border border-slate-200 rounded-bl-sm'}`}>
              {m.message}
            </div>
          ))}
          {loading && <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-bl-sm text-sm text-slate-400 max-w-[78%]">Assistant is typing…</div>}
        </div>

        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {suggestions.map((s) => <button key={s} onClick={() => submit(s)} className="bg-brand-light text-navy text-xs font-medium px-3 py-1.5 rounded-full hover:bg-blue-100">{s}</button>)}
        </div>

        <div className="flex gap-2.5 p-3.5 border-t border-slate-200">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit(input)} className="input flex-1" placeholder="Type your message…" />
          <button onClick={() => submit(input)} className="btn-primary">Send</button>
        </div>
      </div>

      {showHandoff && <HandoffPanel onClose={() => setShowHandoff(false)} sessionId={undefined} />}
    </div>
  );
}

function HandoffPanel({ onClose, sessionId }: { onClose: () => void; sessionId?: string }) {
  
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await chatApi.handoff({ ...form, sessionId });
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not submit.');
    }
  };

  return (
    <div className="card p-8 mt-5 max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-bold text-lg text-navy">Talk to a human 👋</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
      </div>
      {result ? (
        <div className="text-center">
          <div className="bg-green-50 text-green-800 border border-green-200 rounded-xl p-4 mb-4 text-sm"><strong>Request received!</strong> Ticket <b>{result.ticketNumber}</b>.</div>
          <div className="flex gap-2 justify-center flex-wrap">
            <a href={result.whatsapp} target="_blank" rel="noopener" className="btn-teal">💬 WhatsApp</a>
            <a href={`tel:+${result.phone}`} className="btn-outline">📞 Call +{result.phone}</a>
            <a href={`mailto:${result.email}`} className="btn-outline">✉️ Email</a>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl p-3 text-sm">{error}</div>}
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label">Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
            <div><label className="label">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" /></div>
          </div>
          <div><label className="label">Email *</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" /></div>
          <div><label className="label">How can we help?</label><textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" /></div>
          <button type="submit" className="btn-primary w-full">Submit request</button>
        </form>
      )}
    </div>
  );
}
