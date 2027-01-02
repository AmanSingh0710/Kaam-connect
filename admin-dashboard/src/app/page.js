'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  BriefcaseBusiness,
  ShieldCheck,
  UserCheck,
  CalendarDays,
  CheckCircle,
  XCircle,
  IndianRupee,
  RefreshCw,
  ArrowUpRight,
  Clock,
  AlertCircle,
  LayoutDashboard,
  Sparkles,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import adminApi from '../lib/api';

const STAT_CARDS = [
  {
    key: 'totalCustomers',
    label: 'Total Customers',
    tag: 'Customers',
    icon: Users,
    color: 'blue',
    href: '/users',
  },
  {
    key: 'totalLabourers',
    label: 'Total Workers',
    tag: 'Workforce',
    icon: BriefcaseBusiness,
    color: 'violet',
    href: '/users',
  },
  {
    key: 'pendingVerifications',
    label: 'Pending KYC',
    tag: 'Action Needed',
    icon: ShieldCheck,
    color: 'amber',
    href: '/verifications',
  },
  {
    key: 'approvedLabourers',
    label: 'Approved Workers',
    tag: 'Verified',
    icon: UserCheck,
    color: 'emerald',
    href: '/users',
  },
  {
    key: 'totalBookings',
    label: 'Total Bookings',
    tag: 'All Orders',
    icon: CalendarDays,
    color: 'indigo',
    href: '/bookings',
  },
  {
    key: 'completedBookings',
    label: 'Completed Bookings',
    tag: 'Fulfilled',
    icon: CheckCircle,
    color: 'green',
    href: '/bookings',
  },
  {
    key: 'cancelledBookings',
    label: 'Cancelled Bookings',
    tag: 'Dropped',
    icon: XCircle,
    color: 'rose',
    href: '/bookings',
  },
  {
    key: 'totalCommissionCollectedInr',
    label: 'Commission Collected',
    tag: '₹10 Ledger',
    icon: IndianRupee,
    color: 'cyan',
    href: '/commissions',
    currency: true,
  },
];

const COLOR_STYLES = {
  blue: {
    badge: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100',
    pill: 'bg-blue-50/80 text-blue-700',
    hoverBorder: 'hover:border-blue-200',
    iconHover: 'group-hover:text-blue-600',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-600 ring-1 ring-violet-100',
    pill: 'bg-violet-50/80 text-violet-700',
    hoverBorder: 'hover:border-violet-200',
    iconHover: 'group-hover:text-violet-600',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100',
    pill: 'bg-amber-50/80 text-amber-700',
    hoverBorder: 'hover:border-amber-200',
    iconHover: 'group-hover:text-amber-600',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
    pill: 'bg-emerald-50/80 text-emerald-700',
    hoverBorder: 'hover:border-emerald-200',
    iconHover: 'group-hover:text-emerald-600',
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100',
    pill: 'bg-indigo-50/80 text-indigo-700',
    hoverBorder: 'hover:border-indigo-200',
    iconHover: 'group-hover:text-indigo-600',
  },
  green: {
    badge: 'bg-green-50 text-green-600 ring-1 ring-green-100',
    pill: 'bg-green-50/80 text-green-700',
    hoverBorder: 'hover:border-green-200',
    iconHover: 'group-hover:text-green-600',
  },
  rose: {
    badge: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100',
    pill: 'bg-rose-50/80 text-rose-700',
    hoverBorder: 'hover:border-rose-200',
    iconHover: 'group-hover:text-rose-600',
  },
  cyan: {
    badge: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100',
    pill: 'bg-cyan-50/80 text-cyan-700',
    hoverBorder: 'hover:border-cyan-200',
    iconHover: 'group-hover:text-cyan-600',
  },
};

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const res = await adminApi.get('/admin/stats');

      setStats(res.data.stats);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load dashboard statistics. Please check your connection.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchStats();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchStats]);

  return (
    <div className="flex min-h-screen bg-[#F4F6FA] text-slate-900">
      <Sidebar />
      

      <main className="flex-1 min-w-0 p-5 pt-20 lg:pt-8 lg:px-9 lg:pb-8">
        <div className="max-w-7xl mx-auto">
          {/* Top Bar / Header */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 mb-7 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-100/80 px-3 py-1.5 rounded-full mb-3">
                  <LayoutDashboard size={13} className="text-indigo-600" />
                  <span>Dashboard</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-indigo-600 font-semibold">Overview</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  Platform Overview
                </h1>

                <p className="text-sm text-slate-500 mt-1.5">
                  Monitor your KaamConnect platform performance, KYC queue, and commission ledger.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {lastUpdated && (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 rounded-xl">
                    <Clock size={14} className="text-indigo-500" />
                    <span>Updated {lastUpdated.toLocaleTimeString()}</span>
                  </div>
                )}

                <button
                  onClick={fetchStats}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 transition-all shadow-sm shadow-indigo-600/25"
                >
                  <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                  <span>{loading ? 'Refreshing...' : 'Refresh Data'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-3 p-4 mb-6 rounded-2xl bg-rose-50/90 border border-rose-200 text-rose-700 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle size={18} />
              </div>
              <p className="text-sm font-medium">{error}</p>
              <button
                onClick={fetchStats}
                className="ml-auto px-3.5 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
              >
                Retry
              </button>
            </div>
          )}

          {/* KPI Statistics Grid */}
          <section aria-label="Key Metrics">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-800 tracking-tight">
                Key Metrics
              </h2>
              <span className="text-xs font-medium text-slate-400">
                Live platform totals
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {STAT_CARDS.map((card) => {
                const Icon = card.icon;
                const value = stats?.[card.key] ?? 0;
                const styles = COLOR_STYLES[card.color];

                return (
                  <Link
                    key={card.key}
                    href={card.href}
                    className={`group bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${styles.hoverBorder} hover:shadow-[0_12px_24px_-8px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${styles.badge}`}
                      >
                        <Icon size={22} strokeWidth={2.1} />
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${styles.pill}`}
                        >
                          {card.tag}
                        </span>
                        <span className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:border-indigo-200 group-hover:text-indigo-600 transition-colors">
                          <ArrowUpRight size={15} />
                        </span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {card.label}
                      </p>

                      <div className="text-3xl font-extrabold text-slate-900 mt-1.5 tabular-nums tracking-tight">
                        {loading && !stats ? (
                          <span className="block w-24 h-8 rounded-lg bg-slate-100 animate-pulse" />
                        ) : card.currency ? (
                          `₹${Number(value).toLocaleString('en-IN')}`
                        ) : (
                          Number(value).toLocaleString('en-IN')
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Quick Management Actions */}
          <section className="mt-9" aria-label="Quick Management">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-800 tracking-tight">
                  Quick Management
                </h2>
                <Sparkles size={15} className="text-indigo-500" />
              </div>
              <span className="text-xs font-medium text-slate-400">
                Shortcuts to core modules
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <QuickAction
                title="Verify Workers"
                description="Review pending identity documents"
                href="/verifications"
                icon={ShieldCheck}
                accent="bg-amber-50 text-amber-600 ring-1 ring-amber-100"
              />

              <QuickAction
                title="Manage Users"
                description="View customers and workers"
                href="/users"
                icon={Users}
                accent="bg-blue-50 text-blue-600 ring-1 ring-blue-100"
              />

              <QuickAction
                title="Manage Bookings"
                description="Monitor platform bookings"
                href="/bookings"
                icon={CalendarDays}
                accent="bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
              />

              <QuickAction
                title="View Commissions"
                description="Track platform earnings"
                href="/commissions"
                icon={IndianRupee}
                accent="bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
              />
            </div>
          </section>

          {/* Footer */}
          <footer className="mt-12 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>© 2026 KaamConnect. All rights reserved.</span>
            <span>Admin Management Portal</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function QuickAction({ title, description, href, icon: Icon, accent }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-200 hover:shadow-[0_10px_20px_-8px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all duration-200"
    >
      <div
        className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${accent}`}
      >
        <Icon size={21} strokeWidth={2.1} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">
            {title}
          </h3>
          <ArrowUpRight
            size={15}
            className="text-slate-300 group-hover:text-indigo-600 shrink-0 transition-colors"
          />
        </div>
        <p className="text-xs text-slate-500 mt-1 line-clamp-1">
          {description}
        </p>
      </div>
    </Link>
  );
}