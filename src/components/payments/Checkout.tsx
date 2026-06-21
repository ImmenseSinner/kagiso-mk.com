import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import { formatMoney } from '../../utils/validators';

interface CartItem {
  serviceId: number;
  name: string;
  price: number;
  unit: string;
  isCourse: boolean;
  quantity: number;
}

export default function Checkout() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setCart(JSON.parse(localStorage.getItem('kgs_cart') || '[]'));
  }, []);

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.name || !customer.email) {
      setMsg('Please enter your name and email.');
      return;
    }
    setSubmitting(true);
    setMsg('Creating your order…');
    
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16 text-center">
        <div className="text-6xl">🛒</div>
        <h2 className="text-xl font-bold mt-4">Your order is empty</h2>
        <button onClick={() => navigate('/services')} className="btn-primary mt-4">Browse services</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 py-12 grid lg:grid-cols-[1.3fr_0.7fr] gap-7 items-start">
      {/* Order summary */}
      <div className="card p-6">
        <h2 className="font-bold text-lg text-navy mb-4">Order summary</h2>
        <div className="space-y-3">
          {cart.map((i) => (
            <div key={i.serviceId} className="flex justify-between border-b border-slate-100 pb-3">
              <div>
                <strong>{i.name}</strong>
                {i.quantity > 1 ? ` × ${i.quantity}` : ''}
                <br />
                <span className="text-xs text-slate-400">{formatMoney(i.price)} {i.unit}</span>
              </div>
              <span>{formatMoney(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>
        <hr className="my-4 border-slate-200" />
        <div className="flex justify-between">
          <span className="text-slate-500">Total due</span>
          <span className="text-2xl font-extrabold text-brand">{formatMoney(total)}</span>
        </div>
      </div>

      {/* Checkout form with bank details */}
      <div className="card p-6">
        <h2 className="font-bold text-lg text-navy mb-3">Complete your order</h2>
        <p className="text-sm text-slate-500 mb-4">
          Please transfer the amount above to our bank account. Use your order number as reference.
        </p>

        {/* Bank details – edit these to your own */}
        <div className="bg-slate-50 rounded-xl p-4 text-sm mb-4">
          <p className="font-semibold">Bank: Standard Bank</p>
          <p>Account holder: KG's Computer Services</p>
          <p>Account number: 1234567890</p>
          <p>Branch code: 051001</p>
          <p>Reference: <span className="font-mono">KGS-{Date.now().toString().slice(-6)}</span></p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="label">Your full name *</label>
            <input
              required
              value={customer.name}
              onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              className="input"
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label className="label">Email address *</label>
            <input
              type="email"
              required
              value={customer.email}
              onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
              className="input"
              placeholder="you@example.com"
            />
            <p className="text-xs text-slate-400 mt-1">We'll send proof of purchase and your certificate here.</p>
          </div>
          <div>
            <label className="label">Phone number</label>
            <input
              value={customer.phone}
              onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
              className="input"
              placeholder="067 115 6426"
            />
          </div>
          {msg && <div className="bg-slate-50 rounded-xl p-3 text-sm">{msg}</div>}
          <button type="submit" disabled={submitting} className="btn-primary btn-lg w-full">
            {submitting ? 'Placing order…' : 'Place order'}
          </button>
        </form>
        <button onClick={() => navigate('/cart')} className="btn-outline w-full mt-3">← Edit order</button>
      </div>
    </div>
  );
}