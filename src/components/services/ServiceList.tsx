import { useEffect, useState } from 'react';
import { servicesApi } from '../../api/services';
import { formatMoney } from '../../utils/validators';
import type { Service } from '../../types';
import Loader from '../common/Loader';

export default function ServiceList({ compact = false }: { compact?: boolean }) {
  const [grouped, setGrouped] = useState<Record<string, Service[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    servicesApi.list().then((res) => {
      setGrouped(res.data.grouped);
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

  if (loading) return <Loader />;

  return (
    <div className="max-w-7xl mx-auto px-5 py-12">
      {Object.entries(grouped).map(([category, services]) => (
        <div key={category} className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-1.5 h-7 rounded bg-gradient-to-b from-brand to-teal" />
            <h2 className="text-xl font-bold text-navy">{category}</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div key={s.id} className="card p-6 flex flex-col">
                {s.isCourse && <span className="inline-block bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full mb-2.5 w-fit">🎓 Certificate</span>}
                <h3 className="font-semibold text-base text-navy">{s.name}</h3>
                {!compact && <p className="text-slate-500 text-sm mt-1 flex-1">{s.description}</p>}
                <div className="flex items-center justify-between mt-4 pt-4">
                  <span className="text-lg font-extrabold text-navy">{formatMoney(s.price)} <span className="text-xs text-slate-400 font-medium">{s.unit}</span></span>
                  <button onClick={() => addToCart(s)} className="btn-primary btn-sm">+ Add to order</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}