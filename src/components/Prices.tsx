import { useEffect, useState } from 'react';
import { servicesApi } from '../api/services';
import { formatMoney } from '../utils/validators';
import type { Service } from '../types';
import Loader from './common/Loader';

export default function Prices() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    servicesApi.list().then((res) => {
      setServices(res.data.services);
      setLoading(false);
    });
  }, []);

  if (loading) return <Loader />;

  // Group by category
  const grouped: Record<string, Service[]> = {};
  services.forEach((s) => {
    const cat = s.category || 'Other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(s);
  });

  return (
    <div className="max-w-4xl mx-auto px-5 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-extrabold text-navy">Price List</h1>
        <p className="text-slate-500 mt-2">Our standard rates – contact us for custom quotes.</p>
      </div>

      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="mb-8">
          <h2 className="text-xl font-bold text-navy mb-4 border-b border-slate-200 pb-2">{category}</h2>
          <div className="grid gap-3">
            {items.map((s) => (
              <div key={s.id} className="flex justify-between items-center p-4 bg-white rounded-xl border border-slate-200 hover:shadow-md transition">
                <div>
                  <div className="font-semibold text-navy">{s.name}</div>
                  {s.isCourse && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">🎓 Certificate</span>}
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-brand">{formatMoney(s.price)}</div>
                  <div className="text-xs text-slate-400">{s.unit}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="bg-slate-50 rounded-xl p-6 text-center mt-6">
        <p className="text-slate-600 text-sm">
          Prices subject to change. For custom projects or bulk orders, 
          <a href="/contact" className="text-brand font-semibold ml-1">contact us</a>.
        </p>
      </div>
    </div>
  );
}