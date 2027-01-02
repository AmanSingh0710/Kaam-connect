'use client';

import { useCallback, useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

function isStaleProcessing(request, now) {
  if (!request.processingStartedAt) return true;
  const startedAt = new Date(request.processingStartedAt).getTime();
  return !Number.isFinite(startedAt) || now - startedAt > 15 * 60 * 1000;
}

export default function DeletionRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState('');
  const [now, setNow] = useState(0);

  const loadRequests = useCallback(async () => {
    setError('');
    try {
      const response = await adminApi.get('/admin/account-deletions');
      setRequests(response.data.requests || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load deletion requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadRequests();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadRequests]);

  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    updateTime();
    const intervalId = window.setInterval(updateTime, 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  async function reviewRequest(request, action) {
    const note = action === 'rejected'
      ? window.prompt('Reason for rejecting this request:')
      : '';
    if (action === 'rejected' && note === null) return;

    setProcessingId(request._id);
    try {
      await adminApi.post(`/admin/account-deletions/${request._id}/review`, {
        action,
        note: note || '',
      });
      await loadRequests();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update deletion request.');
    } finally {
      setProcessingId('');
    }
  }

  async function processRequest(request) {
    if (!window.confirm(
      'Anonymize this account, remove profile and identity files, and retain booking and financial history?'
    )) return;

    setProcessingId(request._id);
    try {
      await adminApi.post(`/admin/account-deletions/${request._id}/process`);
      await loadRequests();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to process deletion request.');
    } finally {
      setProcessingId('');
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="min-w-0 flex-1 p-6 pt-20 lg:p-8">
        <h1 className="mb-2 text-2xl font-bold text-slate-900">Account Deletion Requests</h1>
        <p className="mb-6 max-w-3xl text-sm text-slate-600">
          Processing anonymizes personal account/profile data and removes profile images and identity documents.
          Booking, payment, wallet, transaction, consent, and audit history are retained. Active bookings,
          pending payments, open disputes, and non-zero wallet balances block processing.
        </p>

        {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {loading ? (
            <p className="p-8 text-center text-slate-500">Loading requests...</p>
          ) : requests.length === 0 ? (
            <p className="p-8 text-center text-slate-500">No active deletion requests.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-4">Account</th>
                    <th className="p-4">Reason</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Requested</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request._id} className="border-b last:border-0">
                      <td className="p-4">
                        <div className="font-semibold">{request.userId?.name || 'Unavailable account'}</div>
                        <div className="text-xs text-slate-500">
                          {request.userId?.phone || 'No phone'} · {request.role}
                        </div>
                      </td>
                      <td className="max-w-xs p-4 text-slate-600">{request.reason || 'No reason provided'}</td>
                      <td className="p-4 capitalize">{request.status.replaceAll('_', ' ')}</td>
                      <td className="p-4 text-slate-600">
                        {new Date(request.requestedAt).toLocaleString()}
                      </td>
                      <td className="space-x-2 p-4 text-right">
                        {request.status === 'pending' && (
                          <>
                            <button
                              className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                              disabled={processingId === request._id}
                              onClick={() => reviewRequest(request, 'under_review')}
                            >
                              Review
                            </button>
                            <button
                              className="rounded border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                              disabled={processingId === request._id}
                              onClick={() => reviewRequest(request, 'rejected')}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {['pending', 'under_review'].includes(request.status) && (
                          <button
                            className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                            disabled={processingId === request._id}
                            onClick={() => processRequest(request)}
                          >
                            {processingId === request._id ? 'Processing...' : 'Process'}
                          </button>
                        )}
                        {request.status === 'processing' &&
                          isStaleProcessing(request, now) && (
                          <button
                            className="rounded border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800"
                            disabled={processingId === request._id}
                            onClick={() => processRequest(request)}
                          >
                            Retry stale processing
                          </button>
                        )}
                        {request.status === 'processing' &&
                          now > 0 &&
                          !isStaleProcessing(request, now) && (
                          <span className="text-xs text-amber-700">Processing</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
