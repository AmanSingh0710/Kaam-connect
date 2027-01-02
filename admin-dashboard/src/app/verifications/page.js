'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function VerificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState({});
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'success') { setToast({ message, type }); setTimeout(() => setToast(null), 3500); }

  async function load() {
    try { const res = await adminApi.get('/admin/verifications'); setItems(res.data.verifications || []); }
    catch (error) { showToast(error.response?.data?.message || 'Failed to load verifications', 'error'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void adminApi
        .get('/admin/verifications')
        .then((res) => setItems(res.data.verifications || []))
        .catch((error) => showToast(error.response?.data?.message || 'Failed to load verifications', 'error'))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  async function decide(id, decision) {
    if (processing[id]) return;
    setProcessing(prev => ({ ...prev, [id]: true }));
    try {
      const res = await adminApi.post(`/admin/verifications/${id}/review`, { decision, rejectionReason: decision === 'rejected' ? 'Document unclear' : '' });
      if (res.data.success) {
        setItems(prev => prev.filter(item => item._id !== id));
        showToast(decision === 'approved' ? 'Worker identity verification approved successfully!' : 'Worker identity verification rejected successfully!', 'success');
      } else { showToast('Unable to update verification.', 'error'); }
    } catch (error) { showToast(error.response?.data?.message || 'Verification review failed. Please try again.', 'error'); }
    finally { setProcessing(prev => ({ ...prev, [id]: false })); }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        {toast && <div role="alert" className={`fixed top-5 right-5 z-50 px-5 py-4 rounded-lg shadow-lg text-white font-medium ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>{toast.type === 'success' ? '✓ ' : '✕ '}{toast.message}</div>}
        <h1 className="text-2xl font-bold mb-6">Identity Document Review (18+ KYC)</h1>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left">
              <tr><th className="p-4">Worker</th><th className="p-4">Doc Type</th><th className="p-4">Masked Last 4</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-500">Loading verifications...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-500">No pending identity verifications found.</td></tr>
              ) : (
                items.map(v => (
                  <tr key={v._id} className="border-b border-slate-100">
                    <td className="p-4 font-medium">{v.labourId?.name || 'Unknown'} ({v.labourId?.phone || 'N/A'})</td>
                    <td className="p-4">{v.documentType}</td>
                    <td className="p-4 font-mono">XXXX-{v.maskedIdLast4}</td>
                    <td className="p-4 font-semibold">{v.verificationStatus}</td>
                    <td className="p-4 text-right space-x-2">
                      <button disabled={!!processing[v._id]} onClick={() => decide(v._id, 'approved')} className="px-3 py-1.5 bg-green-600 text-white rounded-md text-xs disabled:opacity-50">{processing[v._id] ? 'Processing...' : 'Approve'}</button>
                      <button disabled={!!processing[v._id]} onClick={() => decide(v._id, 'rejected')} className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs disabled:opacity-50">Reject</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
