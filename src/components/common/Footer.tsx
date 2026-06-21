import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-navy text-white/80 mt-12">
      <div className="max-w-7xl mx-auto px-5 py-12 grid gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5 font-extrabold text-white text-lg mb-3">
            <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand to-teal text-white grid place-items-center font-extrabold text-sm">KG</span>
            KG's Computer Services
          </div>
          <p className="text-sm max-w-xs">From typing and research to tutoring and repairs — expert help with all your computer tasks in Rustenburg and online.</p>
          <div className="flex gap-2.5 mt-4">
            <a href="https://facebook.com/people/KGs-Computer-Services/100077538502891/" target="_blank" rel="noopener" className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center hover:bg-white/20">f</a>
            <a href="https://x.com/dominic_ylm" target="_blank" rel="noopener" className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center hover:bg-white/20">𝕏</a>
            <a href="https://wa.me/27671156426" target="_blank" rel="noopener" className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center hover:bg-white/20">✆</a>
          </div>
        </div>
        <div>
          <h4 className="text-white mb-3.5 font-semibold">Services</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/services" className="hover:text-white">Typing & Printing</Link></li>
            <li><Link to="/services" className="hover:text-white">Online Tasks</Link></li>
            <li><Link to="/services" className="hover:text-white">Tutoring & Courses</Link></li>
            <li><Link to="/services" className="hover:text-white">Repairs & Software</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white mb-3.5 font-semibold">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/prices" className="hover:text-white">Price List</Link></li>
            <li><Link to="/appointment" className="hover:text-white">Book Appointment</Link></li>
            <li><Link to="/enquiry" className="hover:text-white">Ask the Assistant</Link></li>
            <li><Link to="/track" className="hover:text-white">Track Order</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white mb-3.5 font-semibold">Contact</h4>
          <ul className="space-y-2 text-sm">
            <li>📍 Ext 3, Phatsima, Rustenburg, 0351</li>
            <li>📞 +27 67 115 6426</li>
            <li>✉️ kgscomputerservices@gmail.com</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 px-5 max-w-7xl mx-auto flex flex-wrap justify-between gap-3 text-xs">
        <span>© {new Date().getFullYear()} KG's Computer Services. All rights reserved.</span>
        <span>Secured payments by PayPal · 🔒 SSL</span>
      </div>
    </footer>
  );
}
