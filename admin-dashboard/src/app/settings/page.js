'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Sidebar from '../../components/Sidebar';
import adminApi from '../../lib/api';
import {
  UserRound,
  Camera,
  Save,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Settings,
} from 'lucide-react';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ||'https://kaam-connect-pn7j.onrender.com/api').replace(/\/api\/?$/, '');

export default function SettingsPage() {
  // Admin profile
  const [admin, setAdmin] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Profile image
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState('');

  // Commission settings
  const [commissionAmountInr, setCommissionAmountInr] = useState('10');
  const [commissionPayer, setCommissionPayer] = useState('customer');

  // UI states
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [commissionLoading, setCommissionLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [commissionMessage, setCommissionMessage] = useState('');
  const [commissionError, setCommissionError] = useState('');

  async function loadAdmin() {
    try {
      const saved = localStorage.getItem('adminData');
      if (saved) {
        const data = JSON.parse(saved);
        setAdmin(data);
        setName(data.name || '');
        setEmail(data.email || '');
      }

      const res = await adminApi.get('/auth/me');
      const user = res.data.user;
      setAdmin(user);
      setName(user.name || '');
      setEmail(user.email || '');
      localStorage.setItem('adminData', JSON.stringify(user));
    } catch (err) {
      console.error('Admin profile loading failed:', err);
    }
  }

  async function loadCommissionSettings() {
    try {
      const res = await adminApi.get('/admin/settings');
      const settings = res.data.settings || res.data;

      if (settings.commissionAmountInr !== undefined) {
        setCommissionAmountInr(String(settings.commissionAmountInr));
      }
      if (settings.commissionPayer) {
        setCommissionPayer(settings.commissionPayer);
      }
    } catch (err) {
      console.error('Commission settings loading failed:', err);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadAdmin();
      void loadCommissionSettings();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function updateLocalAdmin(user) {
    setAdmin(user);
    localStorage.setItem('adminData', JSON.stringify(user));
    window.dispatchEvent(new Event('adminProfileUpdated'));
  }

  async function saveProfile(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (name.trim().length < 2 || name.trim().length > 100) {
      setError('Name must be between 2 and 100 characters.');
      return;
    }

    if (!email.trim()) {
      setError('Email is required.');
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        setError('Current password is required.');
        return;
      }
      if (newPassword.length < 8) {
        setError('New password must be at least 8 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New password and confirm password do not match.');
        return;
      }
    }

    try {
      setLoading(true);

      const payload = {
        name: name.trim(),
        email: email.trim(),
      };

      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await adminApi.patch('/auth/me', payload);
      updateLocalAdmin(res.data.user);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Profile update failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG and WEBP images are allowed.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be less than 2 MB.');
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setError('');
    setMessage('');
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function uploadPhoto() {
    if (!selectedFile) {
      setError('Please select a photo first.');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setMessage('');

      const formData = new FormData();
      formData.append('profileImage', selectedFile);

      const res = await adminApi.patch('/auth/me/profile-image', formData);
      updateLocalAdmin(res.data.user);

      setSelectedFile(null);
      if (preview) URL.revokeObjectURL(preview);
      setPreview('');
      setMessage('Profile photo updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function saveCommission(e) {
    e.preventDefault();
    setCommissionError('');
    setCommissionMessage('');

    const amount = Number(commissionAmountInr);
    if (!Number.isFinite(amount) || amount < 0) {
      setCommissionError('Enter a valid commission amount.');
      return;
    }

    try {
      setCommissionLoading(true);

      await adminApi.put('/admin/settings', {
        commissionAmountInr: amount,
        commissionPayer,
      });

      setCommissionMessage('Platform commission settings saved.');
    } catch (err) {
      setCommissionError(
        err.response?.data?.message || 'Unable to save commission settings.'
      );
    } finally {
      setCommissionLoading(false);
    }
  }

  const imageUrl = preview
    ? preview
    : admin?.profileImage
      ? admin.profileImage.startsWith('http')
        ? admin.profileImage
        : `${API_BASE_URL}${admin.profileImage}`
      : '';

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl mx-auto">
          {/* Page Header */}
          <div className="mb-8">
            <p className="text-sm font-semibold text-indigo-600 mb-2">
              ADMIN CONTROL CENTER
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Settings
            </h1>
            <p className="text-slate-500 mt-2">
              Manage your admin account and platform configuration.
            </p>
          </div>

          {/* ADMIN PROFILE */}
          <section className="bg-white border border-slate-200 rounded-2xl shadow-sm mb-7 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <UserRound size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Admin Profile</h2>
                <p className="text-xs text-slate-500">
                  Manage your personal information.
                </p>
              </div>
            </div>

            <div className="p-6">
              {message && (
                <div className="mb-5 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm flex items-center gap-2">
                  <CheckCircle2 size={18} />
                  {message}
                </div>
              )}

              {error && (
                <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle size={18} />
                  {error}
                </div>
              )}

              {/* Photo */}
              <div className="flex flex-col sm:flex-row items-center gap-5 mb-8">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-indigo-50 border-4 border-white shadow-md flex items-center justify-center">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt="Admin"
                      width={96}
                      height={96}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserRound size={40} className="text-indigo-500" />
                  )}
                </div>

                <div className="text-center sm:text-left">
                  <h3 className="font-bold text-slate-800">Profile Picture</h3>
                  <p className="text-sm text-slate-500 my-2">
                    JPG, PNG or WEBP. Maximum 2 MB.
                  </p>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    <label className="cursor-pointer px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
                      <span className="flex items-center gap-2">
                        <Camera size={16} />
                        Choose Photo
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                    </label>

                    {selectedFile && (
                      <button
                        type="button"
                        onClick={uploadPhoto}
                        disabled={uploading}
                        className="px-4 py-2 rounded-lg border border-indigo-200 text-indigo-700 text-sm font-semibold hover:bg-indigo-50 disabled:opacity-60"
                      >
                        {uploading ? 'Uploading...' : 'Upload Photo'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Name and Email */}
              <form onSubmit={saveProfile}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserRound
                        className="absolute left-3 top-3.5 text-slate-400"
                        size={18}
                      />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        placeholder="Enter your name"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="absolute left-3 top-3.5 text-slate-400"
                        size={18}
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        placeholder="Enter email"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                  <ShieldCheck className="text-indigo-600" size={22} />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Account Role
                    </p>
                    <p className="text-xs text-slate-500 uppercase">
                      {admin?.role || 'Admin'}
                    </p>
                  </div>
                </div>

                {/* Password */}
                <div className="mt-8 pt-7 border-t border-slate-100">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <LockKeyhole size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Change Password
                      </h3>
                      <p className="text-xs text-slate-500">
                        Leave blank if you do not want to change it.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          autoComplete="current-password"
                          className="w-full rounded-xl border border-slate-200 py-3 px-4 pr-12 text-sm outline-none focus:border-indigo-500"
                          placeholder="Current password"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword(!showCurrentPassword)
                          }
                          className="absolute right-3 top-3.5 text-slate-400"
                        >
                          {showCurrentPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          minLength={8}
                          autoComplete="new-password"
                          className="w-full rounded-xl border border-slate-200 py-3 px-4 pr-12 text-sm outline-none focus:border-indigo-500"
                          placeholder="New password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-3.5 text-slate-400"
                        >
                          {showNewPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-slate-200 py-3 px-4 text-sm outline-none focus:border-indigo-500"
                        placeholder="Confirm new password"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Save size={18} />
                    )}
                    {loading ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* PLATFORM COMMISSION */}
          <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                <IndianRupee size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Platform Commission Settings
                </h2>
                <p className="text-xs text-slate-500">
                  Configure commission charged per confirmed booking.
                </p>
              </div>
            </div>

            <form onSubmit={saveCommission} className="p-6 space-y-5">
              {commissionMessage && (
                <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm flex items-center gap-2">
                  <CheckCircle2 size={18} />
                  {commissionMessage}
                </div>
              )}

              {commissionError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle size={18} />
                  {commissionError}
                </div>
              )}

              <div className="max-w-md">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Commission per Confirmed Booking (₹)
                </label>
                <div className="relative">
                  <IndianRupee
                    className="absolute left-3 top-3.5 text-slate-400"
                    size={18}
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={commissionAmountInr}
                    onChange={(e) => setCommissionAmountInr(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div className="max-w-md">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Commission Payer
                </label>
                <select
                  value={commissionPayer}
                  onChange={(e) => setCommissionPayer(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white"
                >
                  <option value="labour">Labourer Wallet</option>
                  <option value="customer">Customer Service Fee</option>
                </select>
              </div>

              <div className="pt-5 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={commissionLoading}
                  className="flex items-center gap-2 px-6 py-3 bg-[#155EEF] text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60"
                >
                  {commissionLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Settings size={18} />
                  )}
                  {commissionLoading ? 'Saving...' : 'Save Platform Settings'}
                </button>
              </div>
            </form>
          </section>

          <p className="text-xs text-slate-400 text-center mt-8">
            KaamConnect Admin Panel © 2026
          </p>
        </div>
      </main>
    </div>
  );
}