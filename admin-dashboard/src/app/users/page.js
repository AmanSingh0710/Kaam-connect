'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');

  async function load() {
    const res = await adminApi.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} }).catch(() => ({ data: { users: [] } }));
    setUsers(res.data.users || []);
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void adminApi
        .get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} })
        .then((res) => setUsers(res.data.users || []))
        .catch(() => setUsers([]));
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [roleFilter]);

  async function toggleSuspend(u) {
    await adminApi.patch(`/admin/users/${u._id}/suspend`, { isSuspended: !u.isSuspended });
    load();
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Customers & Labourers</h1>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 bg-white text-sm">
            <option value="">All Roles</option>
            <option value="customer">Customers</option>
            <option value="labour">Labourers</option>
          </select>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Role</th>
                <th className="p-4 text-right">Wallet</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-slate-100">
                  <td className="p-4 font-medium">{u.name}</td>
                  <td className="p-4 font-mono text-xs">{u.phone}</td>
                  <td className="p-4 capitalize">{u.role}</td>
                  <td className="p-4 text-right font-mono">₹{u.walletBalance ?? 0}</td>
                  <td className="p-4 text-right">
                    <button onClick={() => toggleSuspend(u)} className={`px-3 py-1 rounded text-xs font-semibold ${u.isSuspended ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                      {u.isSuspended ? 'Restore' : 'Suspend'}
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
