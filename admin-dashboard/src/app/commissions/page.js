'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function CommissionsPage() {
  const [txs, setTxs] = useState([]);

  useEffect(() => {
    adminApi.get('/admin/transactions?type=booking_commission').then((res) => setTxs(res.data.transactions || [])).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">₹10 Commission Ledger</h1>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left">
              <tr>
                <th className="p-4">Reference</th>
                <th className="p-4">User</th>
                <th className="p-4">Description</th>
                <th className="p-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t._id} className="border-b border-slate-100">
                  <td className="p-4 font-mono text-xs">{t.referenceId}</td>
                  <td className="p-4">{t.userId?.name}</td>
                  <td className="p-4">{t.description}</td>
                  <td className="p-4 text-right font-mono font-bold">₹{Math.abs(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
