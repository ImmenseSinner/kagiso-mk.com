import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import { appointmentsApi as apptApi } from '../../api/appointments';
import { formatMoney } from '../../utils/validators';
import type { Order, Appointment } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../common/Loader';

export default function OrderHistory() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([ordersApi.list(), apptApi.list()])
      .then(([o, a]) => { setOrders(o.data.orders); setAppointments(a.data.appointments); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  const certs = orders.filter((o) => o.certificateCode);

  return (
    <div className="max-w-5xl mx-auto px-5 py-12">
      <div className="bg-gradient-to-br from-navy to-brand text-white p-8 rounded-t-2xl">
        <h1 className="text-2xl font-bold">My account</h1>
        <p className="text-white/80 mt-1">Welcome back, {user?.fullName}!</p>
      </div>
      <div className="card p-8 rounded-t-none">
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Stat icon="📦" value={orders.length} label="Orders" />
          <Stat icon="📅" value={appointments.length} label="Appointments" />
          <Stat icon="🎓" value={certs.length} label="Certificates" />
        </div>

        <h2 className="font-bold text-lg text-navy mb-3">Orders</h2>
        {orders.length === 0 ? (
          <p className="text-slate-400 text-sm mb-6">No orders yet. <Link to="/services" className="text-brand font-semibold">Browse services</Link></p>
        ) : (
          <div className="overflow-x-auto mb-8">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-navy text-left"><th className="p-3 rounded-l-lg">Order</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th><th className="p-3 rounded-r-lg"></th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="p-3 font-semibold">{o.orderNumber}</td>
                    <td className="p-3">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="p-3 capitalize">{o.status}</td>
                    <td className="p-3 text-right">{formatMoney(o.total)}</td>
                    <td className="p-3 text-right"><Link to={`/track/${o.orderNumber}`} className="text-brand font-semibold">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {certs.length > 0 && (
          <>
            <h2 className="font-bold text-lg text-navy mb-3">Certificates</h2>
            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              {certs.map((c) => (
                <div key={c.id} className="border border-purple-200 rounded-2xl p-5">
                  <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">🎓 Certificate</span>
                  <h3 className="font-semibold mt-2">{c.items.find((i) => i.isCourse)?.name}</h3>
                  <div className="text-xs text-slate-500 mt-1">No: {c.certificateNumber} · Code: <code>{c.certificateCode}</code></div>
                  <div className="flex gap-2 mt-3">
                    <Link to={`/verify/${c.certificateCode}`} target="_blank" className="btn-outline btn-sm">Verify</Link>
                    <a href={ordersApi.downloadCertificateUrl(c.certificateCode!)} className="btn-primary btn-sm">📄 Download PDF</a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <h2 className="font-bold text-lg text-navy mb-3">Appointments</h2>
        {appointments.length === 0 ? (
          <p className="text-slate-400 text-sm">No appointments yet. <Link to="/appointment" className="text-brand font-semibold">Book one</Link></p>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 text-navy text-left"><th className="p-3 rounded-l-lg">Code</th><th className="p-3">Service</th><th className="p-3">Date</th><th className="p-3 rounded-r-lg">Status</th></tr></thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="p-3 font-mono">{a.bookingCode}</td>
                  <td className="p-3">{a.serviceName || 'General'}</td>
                  <td className="p-3">{new Date(a.preferredDate).toLocaleDateString()} {a.preferredTime}</td>
                  <td className="p-3 capitalize">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div className="card p-5 text-center">
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-extrabold text-navy">{value}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}
