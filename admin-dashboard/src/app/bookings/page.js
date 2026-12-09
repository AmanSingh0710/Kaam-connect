'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    adminApi.get('/admin/bookings').then((res) => setBookings(res.data.bookings || [])).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">All Bookings</h1>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left">
              <tr>
                <th className="p-4">Category</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Worker</th>
                <th className="p-4">Status</th>
                <th className="p-4">Commission</th>
                <th className="p-4 text-right">Charge</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id} className="border-b border-slate-100">
                  <td className="p-4 font-medium">{b.category}</td>
                  <td className="p-4">{b.customerId?.name}</td>
                  <td className="p-4">{b.labourId?.name}</td>
                  <td className="p-4 font-semibold">{b.bookingStatus}</td>
                  <td className="p-4">{b.commissionStatus}</td>
                  <td className="p-4 text-right font-mono">₹{b.estimatedTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
