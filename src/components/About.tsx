export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-5 py-12 grid lg:grid-cols-[1.3fr_0.7fr] gap-8 items-start">
      <div>
        <p className="uppercase tracking-widest text-xs font-bold text-brand mb-2">Who we are</p>
        <h1 className="text-3xl font-extrabold text-navy">About KG's Computer Services</h1>
        <p className="text-slate-600 mt-4">From typing and research to tutoring, <strong>KG's Computer Services</strong> offers professional assistance with resume creation, online applications, registrations and more. We create attractive résumés, help with computer repairs, and run courses that come with verifiable certificates of completion.</p>
        <p className="text-slate-600 mt-3">Located in Ext 3, Phatsima, Rustenburg, we serve our local community and clients online — with secure PayPal payments, email & SMS proof of purchase, and full order tracking.</p>
        <div className="flex gap-3 mt-6">
          <a href="/services" className="btn-primary">Browse services</a>
          <a href="/contact" className="btn-outline">Get in touch</a>
        </div>
      </div>
      <div className="card p-6">
        <h3 className="font-bold text-navy mb-3">Why choose us</h3>
        <ul className="space-y-3 text-sm">
          {['Verified, secure PayPal payments', 'Proof of purchase by email & SMS', 'Course certificates you can verify', 'Real-time order tracking', 'Friendly AI + human support', 'Convenient appointment booking'].map((x) => (
            <li key={x}>✅ {x}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
