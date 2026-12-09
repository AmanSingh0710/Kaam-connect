'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import adminApi from '../../lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await adminApi.post('/auth/admin/login', { email, password, });

      if (res.data.success) {
        // Save admin token
        localStorage.setItem('kc_admin_token', res.data.token);
        // Save admin profile details
        localStorage.setItem('adminData', JSON.stringify(res.data.admin));
        // Redirect to dashboard
        router.push('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-[#155EEF] mb-2">
          KaamConnect Admin
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          Sign in with your administrator credentials.
        </p>

        {error && (
          <div className="text-sm text-red-600 mb-4 bg-red-50 p-3 rounded-lg">
            {error}
          </div>
        )}

        <input
          type="email"
          required
          placeholder="Admin Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2.5 mb-3"
        />

        <div className="relative mb-5">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Admin Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 pr-12"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#155EEF] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}