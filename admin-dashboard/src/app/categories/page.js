'use client';
import { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [nameHi, setNameHi] = useState('');

  async function load() {
    const res = await adminApi.get('/admin/categories').catch(() => ({ data: { categories: [] } }));
    setCategories(res.data.categories || []);
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  async function addCategory(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await adminApi.post('/admin/categories', {
      name: name.trim(),
      nameHi: nameHi.trim() || name.trim(),
      slug: name.trim().toLowerCase().replace(/\s+/g, '-'),
    });
    setName('');
    setNameHi('');
    load();
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">Labour Categories</h1>
        <form onSubmit={addCategory} className="flex gap-3 mb-6">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category Name (EN)" className="border border-slate-200 rounded-lg px-3 py-2 bg-white text-sm" />
          <input value={nameHi} onChange={(e) => setNameHi(e.target.value)} placeholder="Hindi Name (HI)" className="border border-slate-200 rounded-lg px-3 py-2 bg-white text-sm" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white rounded-lg text-sm font-semibold">Add Category</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.map((c) => (
            <div key={c._id} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="font-bold">{c.name}</div>
              <div className="text-xs text-slate-500 mt-1">{c.nameHi} · ₹{c.suggestedHourlyRate}/hr</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
