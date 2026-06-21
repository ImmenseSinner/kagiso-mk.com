import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import type { CertificateInfo } from '../../types';
import Loader from '../common/Loader';

export default function VerifyCertificate() {
  const { code } = useParams();
  const [info, setInfo] = useState<CertificateInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code) return;
    ordersApi.verifyCertificate(code).then((res) => setInfo(res.data)).finally(() => setLoading(false));
  }, [code]);

  if (loading) return <Loader />;
  if (!info) return null;

  if (!info.valid) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16 text-center">
        <div className="text-6xl">🔍</div>
        <h1 className="text-2xl font-bold mt-3">Certificate not found</h1>
        <p className="text-slate-500 mt-2">{info.message}</p>
      </div>
    );
  }

  const c = info.certificate!;
  return (
    <div className="max-w-xl mx-auto px-5 py-12">
      <div className="bg-gradient-to-br from-navy to-purple-600 text-white p-8 rounded-t-2xl text-center">
        <h1 className="text-2xl font-bold">✔ Valid certificate</h1>
        <p>This certificate is authentic and verified.</p>
      </div>
      <div className="card p-8 rounded-t-none text-center">
        <div className="text-6xl">🎓</div>
        <h2 className="text-xl font-bold mt-2">{c.courseName}</h2>
        <p className="text-slate-500 mt-1">Awarded to <strong>{c.studentName}</strong></p>
        <hr className="my-5 border-slate-200" />
        <div className="text-left text-sm space-y-1.5 max-w-sm mx-auto">
          <div className="flex justify-between"><span className="text-slate-500">Certificate number</span><span className="font-semibold">{c.certificateNumber}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Issued on</span><span>{new Date(c.issuedAt).toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="text-green-700 font-bold">✔ Verified</span></div>
        </div>
      </div>
    </div>
  );
}
