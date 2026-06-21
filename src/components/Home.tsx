import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { servicesApi } from '../api/services';
import { formatMoney } from '../utils/validators';
import type { Service } from '../types';
import Loader from './common/Loader';

export default function Home() {
  const [featured, setFeatured] = useState<Service[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    servicesApi.list().then((res) => {
      const all = res.data.services;
      setFeatured(all.filter((s) => s.isCourse || s.displayOrder <= 6).slice(0, 7));
      setCategories(res.data.grouped ? Object.keys(res.data.grouped) : []);
      setLoading(false);
    });
  }, []);

  const addToCart = (s: Service) => {
    const cart = JSON.parse(localStorage.getItem('kgs_cart') || '[]');
    const existing = cart.find((i: any) => i.serviceId === s.id);
    if (existing) existing.quantity += 1;
    else cart.push({ serviceId: s.id, name: s.name, price: s.price, unit: s.unit, isCourse: s.isCourse, quantity: 1 });
    localStorage.setItem('kgs_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(`Added "${s.name}" to your order.`);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden text-white bg-[radial-gradient(1200px_500px_at_80%_-10%,rgba(0,179,164,.35),transparent),radial-gradient(900px_500px_at_-10%_110%,rgba(123,47,247,.3),transparent),linear-gradient(135deg,#0a2540,#0b3a8c,#0a2540)]">
        <div className="max-w-7xl mx-auto px-5 py-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div>
            <p className="uppercase tracking-widest text-xs font-bold text-teal-300 mb-2">Rustenburg · Online & On-site</p>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Your one-stop shop for computer services</h1>
            <p className="text-lg text-white/85 mt-4">From typing and research to tutoring, CVs and computer repairs — <strong className="text-white">KG's Computer Services</strong> offers expert help. Pay securely online, track your order, and get certified.</p>
            <div className="flex gap-3 mt-6 flex-wrap">
              <Link to="/services" className="btn-primary btn-lg">Explore Services</Link>
              <Link to="/appointment" className="btn-ghost btn-lg">Book Appointment</Link>
            </div>
            <div className="flex gap-8 mt-9 flex-wrap">
              {[['23+', 'Services offered'], ['5★', 'Trusted locally'], ['Secure', 'PayPal checkout']].map(([a, b]) => (
                <div key={b}><div className="text-2xl font-extrabold">{a}</div><div className="text-white/75 text-sm">{b}</div></div>
              ))}
            </div>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-3xl p-6 backdrop-blur">
            <ul className="grid gap-4">
              {[['📄', 'Typing & Printing', 'CVs, essays, photocopies & prints'], ['🎓', 'Courses & Certificates', 'Maths, Office, System Development'], ['🛠️', 'Computer Repairs', 'Windows installs, diagnostics'], ['🏢', 'Registrations', 'Company, tax, B-BBEE & applications']].map(([icon, title, desc]) => (
                <li key={title} className="flex gap-3 items-center text-white">
                  <span className="w-10 h-10 rounded-xl bg-white/15 grid place-items-center text-xl">{icon}</span>
                  <div><strong>{title}</strong><br /><span className="text-white/80 text-sm">{desc}</span></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="max-w-7xl mx-auto px-5 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="uppercase tracking-widest text-xs font-bold text-brand mb-2">What we offer</p>
          <h2 className="text-3xl font-extrabold text-navy">Popular services</h2>
          <p className="text-slate-500 mt-2">Browse, pick what you need, and check out securely with PayPal — you'll receive a proof of purchase by email and SMS.</p>
        </div>
        {loading ? <Loader /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => (
              <div key={s.id} className="card p-6 flex flex-col">
                {s.isCourse && <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full w-fit mb-2">🎓 Certificate</span>}
                <h3 className="font-semibold text-navy">{s.name}</h3>
                <p className="text-slate-500 text-sm mt-1 flex-1">{s.description}</p>
                <div className="flex items-center justify-between mt-4 pt-4">
                  <span className="text-lg font-extrabold text-navy">{formatMoney(s.price)} <span className="text-xs text-slate-400 font-medium">{s.unit}</span></span>
                  <button onClick={() => addToCart(s)} className="btn-primary btn-sm">+ Order</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="text-center mt-8"><Link to="/services" className="btn-outline">View all services →</Link></div>
      </section>

      {/* How it works */}
      <section className="bg-brand-light py-16">
        <div className="max-w-7xl mx-auto px-5">
          <div className="text-center mb-9"><p className="uppercase tracking-widest text-xs font-bold text-brand mb-2">Simple process</p><h2 className="text-3xl font-extrabold text-navy">How it works</h2></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[['1. Browse & choose', 'Pick the service you need — no account needed to look around.'], ['2. Register or log in', 'Quick email + OTP verification when you pay or track an order.'], ['3. Pay securely', 'Checkout with PayPal. We verify every payment via the PayPal API.'], ['4. Get proof & track', 'Receive a receipt by email & SMS, and track progress to completion.']].map(([title, desc]) => (
              <div key={title} className="card p-6"><h4 className="font-bold text-navy">{title}</h4><p className="text-sm text-slate-500 mt-1">{desc}</p></div>
            ))}
          </div>
        </div>
      </section>

      {!loading && categories.length > 0 && (
        <div className="max-w-7xl mx-auto px-5 py-10 flex flex-wrap gap-2 justify-center">
          {categories.map((c) => <Link key={c} to="/services" className="bg-brand-light text-brand-dark px-3 py-1.5 rounded-full text-xs font-semibold">{c}</Link>)}
        </div>
      )}
    </>
  );
}
