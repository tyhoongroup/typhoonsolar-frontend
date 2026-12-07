'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { BackendStatusBadge } from '@/components/BackendStatusBadge';
import { getRoleTheme } from '@/lib/role-theme';

interface SavedProfile {
  fullName: string;
  phone: string;
  role: string;
  lastLoginText: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedRole, setSavedRole] = useState<string>('OPS_MANAGER');

  useEffect(() => {
    const existingToken = localStorage.getItem('accessToken');
    const existingUser = localStorage.getItem('user');
    if (existingToken && existingUser && existingToken !== 'null') {
      router.push('/dashboard');
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const queryRole = params.get('role');
    if (queryRole) {
      setSavedRole(queryRole);
    }

    const stored = localStorage.getItem('typhoon_saved_profile');
    if (stored) {
      try {
        const parsed: SavedProfile = JSON.parse(stored);
        if (parsed.phone) setPhone(parsed.phone);
        if (!queryRole && parsed.role) setSavedRole(parsed.role);
      } catch {
        localStorage.removeItem('typhoon_saved_profile');
      }
    }
  }, [router]);

  const executeLogin = async (loginPhone: string, loginPass: string) => {
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone, password: loginPass }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        throw new Error('Backend server returned a non-JSON response. Please ensure API is reachable.');
      }

      if (!res.ok) {
        throw new Error(data.message || 'Invalid credentials');
      }

      localStorage.setItem('accessToken', data.data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.data.user));

      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
      const newSaved: SavedProfile = {
        fullName: data.data.user.fullName || 'Typhoon Team Member',
        phone: loginPhone,
        role: data.data.user.role,
        lastLoginText: `today, ${timeStr}`,
      };
      localStorage.setItem('typhoon_saved_profile', JSON.stringify(newSaved));
      document.cookie = `typhoon_role=${data.data.user.role}; path=/; max-age=31536000`;

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    executeLogin(phone, password);
  };

  const activeTheme = getRoleTheme(savedRole);
  const heroBg = activeTheme.hex.cardDarkGradient || activeTheme.hex.navGradient || activeTheme.hex.cardDarkBg || '#0B192C';
  const accentColor = activeTheme.hex.accentBg || '#F5A623';
  const accentTextColor = activeTheme.hex.accentTextColor || '#0B192C';

  return (
    <div className="min-h-screen bg-typhoon-sand flex flex-col justify-center">
      {/* ======================================================== */}
      {/* 1. DESKTOP VIEW (Screens >= 1024px)                     */}
      {/* ======================================================== */}
      <div className="hidden lg:flex min-h-screen">
        {/* Left 55% Showcase Hero */}
        <div
          style={{ background: heroBg }}
          className="w-[55%] text-white p-16 flex flex-col justify-between relative overflow-hidden shadow-2xl transition-colors duration-300"
        >
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full border border-white/5 pointer-events-none" />
          <div className="absolute -top-12 -left-12 w-[520px] h-[520px] rounded-full border border-white/5 pointer-events-none" />
          <div className="absolute -bottom-36 -right-36 w-[600px] h-[600px] rounded-full border border-white/5 pointer-events-none" />

          {/* Top Brand Logo */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="bg-white/95 px-3.5 py-2 rounded-2xl shadow-md">
              <img
                src="/images/typhoon-logo.png"
                alt="Typhoon Solar"
                className="h-9 w-auto object-contain"
              />
            </div>
            <BackendStatusBadge />
          </div>

          {/* Center Pitch */}
          <div className="relative z-10 max-w-lg my-auto py-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-medium mb-6 backdrop-blur-md border border-white/10">
              <span style={{ backgroundColor: accentColor }} className="w-2 h-2 rounded-full animate-pulse" />
              <span>Gujarat Rooftop Solar Operations Platform</span>
            </div>

            <h1 className="text-4xl font-serif font-bold text-white tracking-tight leading-tight mb-4">
              Powering clean rooftop solar across Gujarat with zero operational friction.
            </h1>
            <p className="text-sm text-white/75 leading-relaxed">
              Real-time collaboration across all operational roles: Lead Surveys, Surya Gujarat DISCOM Liaison, BOM Dispatch, Payment Milestone Collections, and DBT Subsidy Releases.
            </p>
          </div>

          {/* Bottom Footer Info */}
          <div className="relative z-10 flex items-center justify-between text-xs text-white/60 border-t border-white/10 pt-6">
            <span>© 2026 Typhoon Solar Energy Pvt Ltd</span>
            <div className="flex gap-4">
              <span>National Portal Liaison</span>
              <span>•</span>
              <span>MNRE PM Surya Ghar</span>
            </div>
          </div>
        </div>

        {/* Right 45% Sign-in Form */}
        <div className="w-[45%] bg-typhoon-sand p-12 flex flex-col justify-center items-center">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-[32px] p-8 shadow-xl border border-typhoon-border space-y-6">
              <div>
                <h2 className="text-2xl font-serif font-bold text-typhoon-navy">Staff Sign In</h2>
                <p className="text-xs text-typhoon-muted mt-1">
                  Enter your 10-digit registered number and password to access your workspace.
                </p>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleFormLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                    Phone number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-xs font-bold text-typhoon-navy border-r border-typhoon-border pr-2.5">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="Enter 10-digit number"
                      className="w-full pl-16 pr-4 py-3 bg-typhoon-sand/30 rounded-xl text-xs text-typhoon-navy font-medium border border-typhoon-border focus:border-typhoon-navy focus:outline-none transition shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-typhoon-muted absolute left-3.5" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-10 pr-4 py-3 bg-typhoon-sand/30 rounded-xl text-xs text-typhoon-navy font-medium border border-typhoon-border focus:border-typhoon-navy focus:outline-none transition shadow-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{ background: heroBg }}
                  className="w-full py-4 px-6 rounded-2xl text-white font-bold text-xs tracking-wide shadow-soft flex items-center justify-center gap-2 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  <span>{loading ? 'Authenticating...' : 'Sign In to Workspace'}</span>
                  <ArrowRight style={{ color: accentColor }} className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. MOBILE VIEW (Screens < 1024px)                        */}
      {/* ======================================================== */}
      <div className="lg:hidden min-h-screen bg-[#FBF8F3] flex flex-col justify-between w-full relative overflow-x-hidden">
        <div className="flex-1 flex flex-col justify-between">
          {/* Header */}
          <div
            style={{ background: heroBg }}
            className="text-white pt-10 pb-10 px-6 rounded-b-[40px] relative shadow-soft transition-colors duration-300"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4 relative z-10">
              <div className="bg-white/95 px-3 py-1.5 rounded-xl shadow-xs">
                <img
                  src="/images/typhoon-logo.png"
                  alt="Typhoon Solar"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <BackendStatusBadge />
            </div>

            <h1 className="text-3xl font-serif font-bold text-white tracking-tight">
              Staff Login
            </h1>
            <p className="text-xs text-white/80 mt-1">
              Enter your 10-digit number &amp; password
            </p>
          </div>

          {/* Form */}
          <div className="px-6 py-6 flex-1 flex flex-col justify-center">
            {error && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleFormLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                  Phone number
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-xs font-bold text-typhoon-navy border-r border-typhoon-border pr-2.5">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Enter 10-digit number"
                    className="w-full pl-16 pr-4 py-3 bg-white rounded-xl text-xs text-typhoon-navy font-medium placeholder:text-typhoon-muted border border-typhoon-border focus:border-typhoon-gold focus:outline-none transition shadow-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-typhoon-muted absolute left-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-4 py-3 bg-white rounded-xl text-xs text-typhoon-navy font-medium placeholder:text-typhoon-muted border border-typhoon-border focus:border-typhoon-gold focus:outline-none transition shadow-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: accentColor, color: accentTextColor }}
                className="w-full py-4 px-6 rounded-2xl font-bold text-xs tracking-wide shadow-soft flex items-center justify-center gap-2 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="px-6 py-4 text-center">
            <span className="text-[10px] text-typhoon-muted">
              Typhoon Solar Rooftop Platform · PWA Enabled
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
