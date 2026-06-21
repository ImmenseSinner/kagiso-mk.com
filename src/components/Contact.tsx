import { Link } from 'react-router-dom';

export default function Contact() {
  return (
    <div className="max-w-5xl mx-auto px-5 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-extrabold text-navy">Contact Us</h1>
        <p className="text-slate-500 mt-2">Learn more about a product or service — we're here to help.</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-5">
        <div className="card p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand grid place-items-center text-2xl mx-auto mb-3">📍</div>
          <h3 className="font-bold text-navy">Visit us</h3>
          <p className="text-slate-500 text-sm mt-1">Ext 3, Phatsima, Rustenburg, 0351, South Africa</p>
        </div>
        <div className="card p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand grid place-items-center text-2xl mx-auto mb-3">📞</div>
          <h3 className="font-bold text-navy">Call / WhatsApp</h3>
          <p className="mt-1"><a href="tel:+27671156426" className="text-brand">+27 67 115 6426</a></p>
          <a href="https://wa.me/27671156426" target="_blank" rel="noopener" className="btn-teal btn-sm mt-2">Chat on WhatsApp</a>
        </div>
        <div className="card p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand grid place-items-center text-2xl mx-auto mb-3">✉️</div>
          <h3 className="font-bold text-navy">Email</h3>
          <p className="mt-1"><a href="mailto:kgscomputerservices@gmail.com" className="text-brand break-all">kgscomputerservices@gmail.com</a></p>
        </div>
      </div>
      <div className="text-center mt-10">
        <h2 className="text-2xl font-bold text-navy">Need answers fast?</h2>
        <p className="text-slate-500 mt-2">Our AI assistant answers questions about services, pricing, courses and more — 24/7.</p>
        <Link to="/enquiry" className="btn-primary btn-lg mt-4">💬 Open live chat</Link>
      </div>
    </div>
  );
}
