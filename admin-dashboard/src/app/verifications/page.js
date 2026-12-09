'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function VerificationsPage() {
  const [items, setItems] = useState([]);

  async function load() {
    const res = await adminApi.get('/admin/verifications').catch(() => ({ data: { verifications: [] } }));
    setItems(res.data.verifications || []);
  }

  useEffect(() => { load(); }, []);

  async function decide(id, decision) {
    await adminApi.post(`/admin/verifications/${id}/review`, {
      decision,
      rejectionReason: decision === 'rejected' ? 'Document unclear' : '',
    });
    load();
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">Identity Document Review (18+ KYC)</h1>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left">
              <tr>
                <th className="p-4">Worker</th>
                <th className="p-4">Doc Type</th>
                <th className="p-4">Masked Last 4</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v._id} className="border-b border-slate-100">
                  <td className="p-4 font-medium">{v.labourId?.name} ({v.labourId?.phone})</td>
                  <td className="p-4">{v.documentType}</td>
                  <td className="p-4 font-mono">XXXX-{v.maskedIdLast4}</td>
                  <td className="p-4 font-semibold">{v.verificationStatus}</td>
                  <td className="p-4 text-right space-x-2">
                    <button onClick={() => decide(v._id, 'approved')} className="px-3 py-1.5 bg-green-600 text-white rounded-md text-xs">
                      Approve
                    </button>
                    <button onClick={() => decide(v._id, 'rejected')} className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs">
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
