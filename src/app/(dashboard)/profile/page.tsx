'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Phone,
  Mail,
  Shield,
  Bell,
  LogOut,
  CheckCircle2,
  Lock,
  Palette,
  Sparkles,
  Download,
  Smartphone,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { useCurrentUser } from '@/lib/use-current-user';
import { toast } from 'sonner';
import { fetchWithAuth } from '@/lib/api';

export default function ProfilePage() {
  const router = useRouter();
  const { user, theme } = useCurrentUser();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState((user as any)?.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [isAppInstalled, setIsAppInstalled] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://');
      setIsAppInstalled(standalone);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setEmail((user as any)?.email || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetchWithAuth('/api/v1/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update profile on server.');
      }

      const data = await res.json();
      const updatedUser = {
        ...user,
        ...(data.user || {}),
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      toast.success('Profile details updated and saved to database!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      toast.error('Please enter a valid 4-digit PIN.');
      return;
    }
    setSavingPin(true);
    try {
      const res = await fetchWithAuth('/api/v1/auth/pin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) throw new Error('Failed to save PIN');
      setPinInput('');
      toast.success('4-digit login PIN saved! You can now sign in with User ID + PIN.');
    } catch (err: any) {
      toast.error(err?.message || 'Could not save PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    toast.success('Signed out successfully.');
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-typhoon-sand pb-28 lg:pb-8">
      {/* 1. Standard Parabolic Header (Mobile only) */}
      <div className="lg:hidden">
        <Header
          role={user?.role || 'OPS_MANAGER'}
          initials={theme.tag}
          roleTitle="My Profile"
          subtitle={`${theme.roleName} · Typhoon Solar System`}
        />
      </div>

      <div className="max-w-xl mx-auto px-4 lg:px-0 mt-4 lg:mt-0 space-y-4">
        {/* Profile Details Form Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-typhoon-border">
            <div
              style={{
                backgroundColor: `color-mix(in srgb, ${theme.hex.accentBg} 18%, #ffffff)`,
                color: theme.hex.cardDarkBg,
              }}
              className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shrink-0"
            >
              {theme.tag}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-typhoon-navy truncate">{user?.fullName || 'User'}</h2>
              <p className="text-xs text-typhoon-muted truncate">
                {theme.roleName}
                {(user as any)?.employeeCode ? ` · ${(user as any).employeeCode}` : ''}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:outline-none focus:border-typhoon-gold font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:outline-none focus:border-typhoon-gold font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-typhoon-navy block mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-typhoon-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs text-typhoon-navy focus:outline-none focus:border-typhoon-gold font-medium"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  backgroundColor: theme.hex.accentBg,
                  color: theme.hex.accentTextColor,
                }}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-soft transition hover:opacity-95 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Bank-Grade 4-Digit Login PIN Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-soft space-y-3">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: `color-mix(in srgb, ${theme.hex.accentBg} 14%, #ffffff)`,
                color: theme.hex.cardDarkBg,
              }}
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            >
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-typhoon-navy">4-Digit Quick Login PIN</h3>
              <p className="text-[11px] text-typhoon-muted">
                Set a 4-digit bank-grade PIN for fast sign-in with your User ID
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePin} className="flex items-center gap-2.5">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4-digit PIN"
              className="flex-1 px-3.5 py-2.5 bg-typhoon-sand/40 border border-typhoon-border rounded-xl text-xs font-mono font-bold tracking-[0.35em] text-typhoon-navy focus:outline-none focus:border-typhoon-gold"
            />
            <button
              type="submit"
              disabled={savingPin}
              style={{
                backgroundColor: theme.hex.accentBg,
                color: theme.hex.accentTextColor,
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-bold shadow-soft hover:opacity-95 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {savingPin ? 'Saving...' : 'Save PIN'}
            </button>
          </form>
        </div>

        {/* Install App (PWA) Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-typhoon-border shadow-soft flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{
                backgroundColor: `color-mix(in srgb, ${theme.hex.accentBg} 14%, #ffffff)`,
                color: theme.hex.cardDarkBg,
              }}
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-typhoon-navy truncate">Install App</h3>
              <p className="text-[11px] text-typhoon-muted truncate">
                {isAppInstalled
                  ? 'Typhoon Solar is installed on this device'
                  : 'Add to home screen for faster access'}
              </p>
            </div>
          </div>

          {isAppInstalled ? (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Installed
            </span>
          ) : (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('open-pwa-install'))}
              style={{
                backgroundColor: theme.hex.accentBg,
                color: theme.hex.accentTextColor,
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold shadow-soft hover:opacity-95 active:scale-[0.98] transition shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
          )}
        </div>

        {/* Account Sign Out Action */}
        <div className="pt-2">
          <button
            onClick={handleLogout}
            className="w-full py-3.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center gap-2 border border-rose-200 transition cursor-pointer shadow-soft"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out of Typhoon Solar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
