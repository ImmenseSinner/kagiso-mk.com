import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import { formatMoney } from '../../utils/validators';
import type { Order, OrderStatus } from '../../types';
import Loader from '../common/Loader';

const FLOW: OrderStatus[] = ['pending', 'paid', 'processing', 'completed'];
const LABELS: Record<string, { label: string; desc: string }> = {
  pending: { label: 'Order placed', desc: 'We received your order.' },
  paid: { label: 'Payment confirmed', desc: 'Payment verified.' },
  processing: { label: 'In progress', desc: 'We are working on your request.' },
  completed: { label: 'Completed', desc: 'Your order is ready / delivered.' },
};

export default function OrderTracking() {
  const { orderNumber } = useParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [active, setActive] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersApi.list().then((res) => {
      setOrders(res.data.orders);
      const target = orderNumber ? res.data.orders.find((o) => o.orderNumber === orderNumber) : res.data.orders[0];
      if (target) loadDetail(target.orderNumber);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber]);

  const loadDetail = async (num: string) => {
    const res = await ordersApi.get(num);
    setActive(res.data.order);
  };

  if (loading) return <Loader />;
  if (!orders.length)
    return (
      <div className="text-center py-16 px-5">
        <div className="text-6xl">📦</div>
        <h2 className="text-xl font-bold mt-3">No orders to track</h2>
        <Link to="/services" className="btn-primary mt-4 inline-flex">Browse services</Link>
      </div>
    );

  const idx = active ? FLOW.indexOf(active.status) : -1;

  return (
    <div className="max-w-5xl mx-auto px-5 py-12 grid lg:grid-cols-[1.3fr_0.7fr] gap-7">
      <div className="card p-6">
        <h2 className="font-bold text-lg text-navy mb-4">Your orders</h2>
        <div className="space-y-2">
          {orders.map((o) => (
            <button key={o.id} onClick={() => loadDetail(o.orderNumber)}
              className={`w-full text-left p-3 rounded-xl border ${active?.orderNumber === o.orderNumber ? 'bg-brand-light border-brand' : 'border-slate-200'}`}>
              <div className="flex justify-between"><strong>{o.orderNumber}</strong><StatusBadge status={o.status} /></div>
              <div className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString()} · {formatMoney(o.total)}</div>
            </button>
          ))}
        </div>
        {active && (
          <div className="mt-5">
            <h3 className="font-semibold text-navy mb-2">Items</h3>
            {active.items.map((i, idx2) => (
              <div key={idx2} className="flex justify-between text-sm py-1"><span>{i.name}{i.quantity > 1 ? ` × ${i.quantity}` : ''}</span><span>{formatMoney(i.lineTotal)}</span></div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-6">
        {active ? (
          <>
            <StatusBadge status={active.status} />
            <h3 className="font-bold text-navy mt-2 mb-4">Order progress</h3>
            <ol className="relative border-l-2 border-slate-200 ml-2 space-y-5">
              {FLOW.map((st, i) => {
                const done = i <= idx;
                const isActiveStep = i === idx;
                return (
                  <li key={st} className="ml-5">
                    <span className={`absolute -left-[9px] w-4 h-4 rounded-full border-2 ${done ? 'bg-green-500 border-green-500' : 'bg-white border-slate-300'} ${isActiveStep ? 'ring-4 ring-brand/20' : ''}`} />
                    <div className={`font-semibold ${done ? 'text-navy' : 'text-slate-400'}`}>{LABELS[st].label}</div>
                    <div className="text-xs text-slate-400">{LABELS[st].desc}</div>
                  </li>
                );
              })}
            </ol>
          </>
        ) : <p className="text-slate-400">Select an order to track it.</p>}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const colors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700', paid: 'bg-green-100 text-green-700',
    processing: 'bg-blue-100 text-blue-700', completed: 'bg-teal-100 text-teal-700',
    cancelled: 'bg-red-100 text-red-700', refunded: 'bg-red-100 text-red-700',
  };
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${colors[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}