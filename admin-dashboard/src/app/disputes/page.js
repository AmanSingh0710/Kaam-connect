'use client';
import { useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function DisputesPage() {
  const [disputeId, setDisputeId] = useState('');
  const [notes, setNotes] = useState('');
  const [refund, setRefund] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  async function resolve(e) {
    e.preventDefault();
    if (!disputeId.trim()) return;
    await adminApi.post(`/admin/disputes/${disputeId.trim()}/resolve`, {
      status: 'resolved',
      resolutionNotes: notes,
      refundCommission: refund,
    });
    setStatusMsg('Dispute resolved.');
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">Complaints & Commission Disputes</h1>
        <form onSubmit={resolve} className="max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <input value={disputeId} onChange={(e) => setDisputeId(e.target.value)} placeholder="Dispute / Complaint ID" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Resolution notes" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm h-24" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} />
            Refund ₹10 platform commission to payer wallet
          </label>
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white rounded-lg text-sm font-semibold">Resolve Dispute</button>
          {statusMsg ? <p className="text-sm text-green-600">{statusMsg}</p> : null}
        </form>
      </main>
    </div>
  );
}
