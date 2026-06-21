import { useState } from 'react';
import { Link } from 'react-router-dom';

const links = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/prices', label: 'Prices' },
  { to: '/enquiry', label: 'Enquiry' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 font-extrabold text-navy text-lg">
          <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand to-teal text-white grid place-items-center font-extrabold text-sm">KG</span>
          <span className="hidden sm:inline">KG's Computer Services</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="px-3.5 py-2 rounded-lg font-medium text-slate-700 hover:bg-brand-light text-sm">
              {l.label}
            </Link>
          ))}
          <Link to="/track" className="px-3.5 py-2 rounded-lg font-medium text-slate-700 hover:bg-brand-light text-sm">
            Track Order
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button className="lg:hidden p-2" onClick={() => setOpen(!open)} aria-label="Menu">
            <div className="space-y-1.5">
              <span className="block w-6 h-0.5 bg-navy rounded" />
              <span className="block w-6 h-0.5 bg-navy rounded" />
              <span className="block w-6 h-0.5 bg-navy rounded" />
            </div>
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-slate-200 bg-white px-5 py-3 flex flex-col gap-1">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-brand-light">
              {l.label}
            </Link>
          ))}
          <Link to="/track" onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-brand-light">
            Track Order
          </Link>
        </nav>
      )}
    </header>
  );
}