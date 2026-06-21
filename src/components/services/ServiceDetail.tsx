import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { servicesApi } from '../../api/services';
import { formatMoney } from '../../utils/validators';
import type { Service } from '../../types';
import Loader from '../common/Loader';

export default function ServiceDetail() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<Service | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!idOrSlug) return;
    servicesApi.get(idOrSlug).then((res) => { setService(res.data.service); setLoading(false); }).catch(() => setLoading(false));
  }, [idOrSlug]);

  if (loading) return <Loader />;
  if (!service) return <div className="max-w-3xl mx-auto px-5 py-16 text-center text-slate-500">Service not found.</div>;

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem('kgs_cart') || '[]');
    const existing = cart.find((i: any) => i.serviceId === service.id);
    if (existing) existing.quantity += qty;
    else cart.push({ serviceId: service.id, name: service.name, price: service.price, unit: service.unit, isCourse: service.isCourse, quantity: qty });
    localStorage.setItem('kgs_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    navigate('/checkout');
  };

  return (
    <div className="max-w-3xl mx-auto px-5 py-12">
      <div className="card p-8">
        {service.isCourse && <span className="inline-block bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full mb-3">🎓 Includes certificate</span>}
        <h1 className="text-2xl font-bold text-navy">{service.name}</h1>
        <p className="text-slate-600 mt-3">{service.description}</p>
        <p className="text-3xl font-extrabold text-brand mt-6">{formatMoney(service.price)} <span className="text-sm text-slate-400 font-medium">{service.unit}</span></p>
        <div className="flex items-center gap-3 mt-6">
          <label className="label mb-0">Qty</label>
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} className="input w-24 text-center" />
          <button onClick={addToCart} className="btn-primary flex-1">Add to order</button>
        </div>
      </div>
    </div>
  );
}