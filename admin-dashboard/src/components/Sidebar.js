'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {lib} from '../lib/api';
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  Calendar,
  IndianRupee,
  Settings,
  AlertTriangle,
  Grid,
  ChevronRight,
  Menu,
  X,
  UserRound,
} from 'lucide-react';

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/verifications', label: 'ID Verifications', icon: ShieldCheck },
  { href: '/users', label: 'Customers & Workers', icon: Users },
  { href: '/bookings', label: 'Bookings', icon: Calendar },
  { href: '/commissions', label: 'Commissions', icon: IndianRupee },
  { href: '/categories', label: 'Categories', icon: Grid },
  { href: '/disputes', label: 'Disputes', icon: AlertTriangle },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [admin, setAdmin] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const loadAdmin = () => {
      const savedAdmin = localStorage.getItem('adminData');
      if (savedAdmin) {
        try {
          setAdmin(JSON.parse(savedAdmin));
        } catch (error) {
          console.error('Admin data error:', error);
        }
      } else {
        setAdmin(null);
      }
    };

    loadAdmin();
    window.addEventListener('storage', loadAdmin);
    window.addEventListener('adminProfileUpdated', loadAdmin);
    return () => window.removeEventListener('storage', loadAdmin);
    window.removeEventListener('adminProfileUpdated', loadAdmin);
  }, []);

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 bg-white/95 backdrop-blur border border-slate-200/80 p-2.5 rounded-xl shadow-sm text-slate-700 hover:bg-slate-50 transition"
        aria-label="Toggle navigation"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 w-72 h-screen bg-white border-r border-slate-200/80 flex flex-col shadow-[1px_0_12px_rgba(15,23,42,0.02)] transition-transform duration-300 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Admin Profile / Brand */}
        <div className="min-h-20 px-5 py-4 flex items-center border-b border-slate-100">
          {admin ? (
            <div className="flex items-center gap-3 w-full min-w-0">
              {admin.profileImage ? (
                <img
                  src={admin.profileImage ? admin.profileImage : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${admin.profileImage}`}
                  alt="Admin Profile"
                  className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                  <UserRound size={24} className="text-indigo-600" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="font-bold text-slate-800 text-sm truncate">
                  {admin.name || 'Admin'}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {admin.email || 'Administrator'}
                </p>
                <span className="text-[10px] font-semibold text-indigo-600">
                  ADMINISTRATOR
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-600/20">
                <span className="text-white font-bold text-lg">K</span>
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">KaamConnect</h2>
                <p className="text-xs text-slate-500">Admin Panel</p>
              </div>
            </div>
          )}
        </div>

        {/* Section Label */}
        <div className="px-4 pt-6 pb-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-slate-400 px-3">
            Main Menu
          </p>
        </div>

        {/* Navigation */}
        <nav className="px-3 space-y-1 flex-1 overflow-y-auto pb-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  active
                    ? 'bg-indigo-50/90 text-indigo-700 shadow-[inset_3px_0_0_#4F46E5]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-indigo-100/80 text-indigo-600'
                        : 'bg-slate-100/70 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                    }`}
                  >
                    <Icon size={17} strokeWidth={active ? 2.4 : 2} />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {active && (
                  <ChevronRight size={16} className="text-indigo-600 shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Status Card */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/40">
          <div className="bg-gradient-to-br from-indigo-50/90 to-blue-50/70 border border-indigo-100/80 rounded-2xl p-3.5">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-6 h-6 rounded-lg bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
                <ShieldCheck size={15} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Admin Access
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Your platform management panel is protected.
            </p>
          </div>
          <p className="text-[10px] font-medium text-center text-slate-400 mt-3.5">
            KaamConnect © 2026
          </p>
        </div>
      </aside>
    </>
  );
}