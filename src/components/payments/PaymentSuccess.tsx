import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import { formatMoney } from '../../utils/validators';
import type { Order } from '../../types';
import Loader from '../common/Loader';

export default function PaymentSuccess() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    ordersApi.get(orderNumber).then((res) => { setOrder(res.data.order); setLoading(false); }).catch(() => setLoading(false));
  }, [orderNumber]);

  if (loading) return <Loader />;
  if (!order) return <div className="text-center py-16 text-slate-500">Order not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-5 py-12">
      <div className="bg-gradient-to-br from-navy to-green-600 text-white p-8 rounded-t-2xl">
        <h1 className="text-3xl font-bold">🎉 Payment successful</h1>
        <p className="text-white/85 mt-1">Thank you! Your payment was received and verified.</p>
      </div>
      <div className="card p-8 rounded-t-none grid md:grid-cols-2 gap-6">
        <div>
          <h2 className="font-bold text-lg text-navy">Receipt — {order.orderNumber}</h2>
          <div className="mt-3 text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="capitalize font-semibold">{order.status}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">PayPal verified</span><span>{order.paypalVerified ? '✔ Yes' : '—'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Date</span><span>{new Date(order.paidAt || order.createdAt).toLocaleString()}</span></div>
          </div>
          <hr className="my-3 border-slate-200" />
          {order.items.map((i, idx) => (
            <div key={idx} className="flex justify-between text-sm py-1">
              <span>{i.name}{i.quantity > 1 ? ` × ${i.quantity}` : ''}</span>
              <span>{formatMoney(i.lineTotal)}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold mt-2"><span>Total</span><span className="text-brand">{formatMoney(order.total)}</span></div>
        </div>
        <div>
          <div className="bg-green-50 text-green-800 border border-green-200 rounded-xl p-4 text-sm">
            <strong>Proof of purchase sent!</strong> We emailed your receipt{order.proofEmailed ? '' : ' (queued)'}.
            Keep order number <strong>{order.orderNumber}</strong> for your records.
          </div>
          {order.certificateCode && (
            <div className="card border-purple-200 p-4 mt-4">
              <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">🎓 Certificate</span>
              <h3 className="font-bold mt-2">Your certificate is on its way</h3>
              <p className="text-sm text-slate-500">A verifiable Certificate of Completion has been emailed to you.</p>
            </div>
          )}
          <button onClick={() => navigate(`/track/${order.orderNumber}`)} className="btn-primary btn-lg w-full mt-4">📦 Track this order</button>
        </div>
      </div>
    </div>
  );
}
