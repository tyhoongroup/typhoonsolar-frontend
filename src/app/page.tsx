'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight, AlertCircle, ShieldCheck, Eye, EyeOff, UserCheck } from 'lucide-react';
import { getRoleTheme } from '@/lib/role-theme';

function PinOtpInput({
  value,
  onChange,
  masked = false,
}: {
  value: string;
  onChange: (val: string) => void;
  masked?: boolean;
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = [0, 1, 2, 3].map((i) => value[i] || '');

  const handleDigitChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.map((d, i) => (i === idx ? '' : d)).join('');
      onChange(next);
      return;
    }
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 4);
      onChange(pasted);
      const focusIdx = Math.min(3, pasted.length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    const nextDigits = [...digits];
    nextDigits[idx] = cleaned;
    onChange(nextDigits.join(''));
    if (idx < 3) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 sm:gap-4 max-w-[290px]">
      {[0, 1, 2, 3].map((idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type={masked ? 'password' : 'text'}
          inputMode="numeric"
          maxLength={4}
          value={digits[idx]}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`PIN digit ${idx + 1}`}
          className="w-14 h-14 rounded-2xl bg-white border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.06)] text-center text-lg font-bold text-[#0F172A] focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10 focus:outline-none transition"
        />
      ))}
    </div>
  );
}

interface SavedProfile {
  fullName: string;
  userId?: string;
  phone?: string;
  role: string;
  lastLoginText: string;
}

interface LoginProfileOption {
  employeeCode: string;
  fullName: string;
  role: string;
  hasPin: boolean;
}

export default function LoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [authMode, setAuthMode] = useState<'pin' | 'password'>('pin');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [selectedPinUserId, setSelectedPinUserId] = useState('');
  const [profiles, setProfiles] = useState<LoginProfileOption[]>([]);
  const [showPassword, setShowPassword] = useState(false);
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

    let savedId = '';
    const stored = localStorage.getItem('typhoon_saved_profile');
    if (stored) {
      try {
        const parsed: SavedProfile = JSON.parse(stored);
        if (parsed.userId) {
          setUserId(parsed.userId);
          setSelectedPinUserId(parsed.userId);
          savedId = parsed.userId;
        } else if (parsed.phone) {
          setUserId(parsed.phone);
        }
        if (!queryRole && parsed.role) setSavedRole(parsed.role);
      } catch {
        localStorage.removeItem('typhoon_saved_profile');
      }
    }

    fetch('/api/v1/auth/login-profiles')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const list: LoginProfileOption[] = Array.isArray(res) ? res : res?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setProfiles(list);
          if (!savedId) {
            const firstWithPin = list.find((p) => p.hasPin) || list[0];
            if (firstWithPin) {
              setSelectedPinUserId(firstWithPin.employeeCode);
            }
          }
        }
      })
      .catch(() => {});
  }, [router]);

  const executeLogin = async (loginUserId: string, loginSecret: string) => {
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: loginUserId.trim(), password: loginSecret }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        throw new Error('Backend server returned a non-JSON response. Please ensure API is reachable.');
      }

      if (!res.ok) {
        throw new Error(data.message || 'Invalid User ID or credentials');
      }

      localStorage.setItem('accessToken', data.data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.data.user));

      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
      const newSaved: SavedProfile = {
        fullName: data.data.user.fullName || 'Typhoon Team Member',
        userId: data.data.user.employeeCode || loginUserId.trim(),
        phone: data.data.user.phone,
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
    if (authMode === 'pin') {
      const targetId = selectedPinUserId.trim() || userId.trim();
      if (!targetId) {
        setError('Please select who you are.');
        return;
      }
      if (!/^\d{4}$/.test(pin)) {
        setError('Please enter your 4-digit security PIN.');
        return;
      }
      executeLogin(targetId, pin);
    } else {
      if (!userId.trim()) {
        setError('Please enter your User ID (e.g. ADM-001).');
        return;
      }
      if (!password || password.length < 4) {
        setError('Please enter your password.');
        return;
      }
      executeLogin(userId, password);
    }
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
            <img
              src="/images/typhoon-logo.png"
              alt="Typhoon Solar"
              className="h-10 w-auto object-contain"
            />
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
                <h2 className="text-2xl font-serif font-bold text-typhoon-navy">Secure Sign In</h2>
                <p className="text-xs text-typhoon-muted mt-1">
                  Sign in with your User ID &amp; Password, or pick your name and enter your 4-digit PIN.
                </p>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleFormLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-typhoon-sand/50 rounded-xl border border-typhoon-border/60">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('pin');
                      setError('');
                    }}
                    className={`py-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      authMode === 'pin'
                        ? 'bg-white text-typhoon-navy shadow-xs'
                        : 'text-typhoon-muted hover:text-typhoon-navy'
                    }`}
                  >
                    Quick 4-Digit PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('password');
                      setError('');
                    }}
                    className={`py-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      authMode === 'password'
                        ? 'bg-white text-typhoon-navy shadow-xs'
                        : 'text-typhoon-muted hover:text-typhoon-navy'
                    }`}
                  >
                    User ID &amp; Password
                  </button>
                </div>

                {authMode === 'pin' ? (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                        Who are you?
                      </label>
                      <div className="relative flex items-center">
                        <UserCheck className="w-4 h-4 text-typhoon-muted absolute left-3.5 pointer-events-none" />
                        <select
                          value={selectedPinUserId}
                          onChange={(e) => {
                            const code = e.target.value;
                            setSelectedPinUserId(code);
                            const matched = profiles.find((p) => p.employeeCode === code);
                            if (matched?.role) setSavedRole(matched.role);
                          }}
                          className="w-full pl-10 pr-4 py-3 bg-typhoon-sand/30 rounded-xl text-xs text-typhoon-navy font-semibold border border-typhoon-border focus:border-typhoon-navy focus:outline-none transition shadow-xs"
                        >
                          <option value="">Select your role...</option>
                          {profiles.map((p) => (
                            <option key={p.employeeCode} value={p.employeeCode}>
                              {getRoleTheme(p.role).roleName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-semibold text-typhoon-navy">
                          4-Digit Security PIN
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowPin(!showPin)}
                          className="text-[11px] font-medium text-typhoon-muted hover:text-typhoon-navy flex items-center gap-1 cursor-pointer"
                        >
                          {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{showPin ? 'Hide' : 'Show'}</span>
                        </button>
                      </div>
                      <PinOtpInput value={pin} onChange={setPin} masked={!showPin} />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                        User ID
                      </label>
                      <div className="relative flex items-center">
                        <ShieldCheck className="w-4 h-4 text-typhoon-muted absolute left-3.5" />
                        <input
                          type="text"
                          value={userId}
                          onChange={(e) => setUserId(e.target.value.toUpperCase())}
                          placeholder="e.g. ADM-001 or SLS-001"
                          className="w-full pl-10 pr-4 py-3 bg-typhoon-sand/30 rounded-xl text-xs text-typhoon-navy font-semibold tracking-wide border border-typhoon-border focus:border-typhoon-navy focus:outline-none transition shadow-xs"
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
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          className="w-full pl-10 pr-10 py-3 bg-typhoon-sand/30 rounded-xl text-xs text-typhoon-navy font-medium border border-typhoon-border focus:border-typhoon-navy focus:outline-none transition shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 text-typhoon-muted hover:text-typhoon-navy cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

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
              <img
                src="/images/typhoon-logo.png"
                alt="Typhoon Solar"
                className="h-7 w-auto object-contain"
              />
            </div>

            <h1 className="text-3xl font-serif font-bold text-white tracking-tight">
              Secure Login
            </h1>
            <p className="text-xs text-white/80 mt-1">
              Sign in with your User ID &amp; 4-digit PIN or password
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
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-xl border border-typhoon-border shadow-2xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('pin');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    authMode === 'pin'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-typhoon-muted'
                  }`}
                >
                  Quick 4-Digit PIN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('password');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    authMode === 'password'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-typhoon-muted'
                  }`}
                >
                  User ID &amp; Password
                </button>
              </div>

              {authMode === 'pin' ? (
                <>
                  <div>
                    <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                      Who are you?
                    </label>
                    <div className="relative flex items-center">
                      <UserCheck className="w-4 h-4 text-typhoon-muted absolute left-3.5 pointer-events-none" />
                      <select
                        value={selectedPinUserId}
                        onChange={(e) => {
                          const code = e.target.value;
                          setSelectedPinUserId(code);
                          const matched = profiles.find((p) => p.employeeCode === code);
                          if (matched?.role) setSavedRole(matched.role);
                        }}
                        className="w-full pl-10 pr-4 py-3 bg-white rounded-xl text-xs text-typhoon-navy font-semibold border border-typhoon-border focus:border-typhoon-gold focus:outline-none transition shadow-sm"
                      >
                        <option value="">Select your role...</option>
                        {profiles.map((p) => (
                          <option key={p.employeeCode} value={p.employeeCode}>
                            {getRoleTheme(p.role).roleName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-typhoon-navy">
                        4-Digit Security PIN
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="text-[11px] font-medium text-typhoon-muted hover:text-typhoon-navy flex items-center gap-1 cursor-pointer"
                      >
                        {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showPin ? 'Hide' : 'Show'}</span>
                      </button>
                    </div>
                    <PinOtpInput value={pin} onChange={setPin} masked={!showPin} />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-semibold text-typhoon-navy block mb-1.5">
                      User ID
                    </label>
                    <div className="relative flex items-center">
                      <ShieldCheck className="w-4 h-4 text-typhoon-muted absolute left-3.5" />
                      <input
                        type="text"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value.toUpperCase())}
                        placeholder="e.g. ADM-001 or SLS-001"
                        className="w-full pl-10 pr-4 py-3 bg-white rounded-xl text-xs text-typhoon-navy font-semibold tracking-wide placeholder:text-typhoon-muted border border-typhoon-border focus:border-typhoon-gold focus:outline-none transition shadow-sm"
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
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-10 pr-10 py-3 bg-white rounded-xl text-xs text-typhoon-navy font-medium placeholder:text-typhoon-muted border border-typhoon-border focus:border-typhoon-gold focus:outline-none transition shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-typhoon-muted hover:text-typhoon-navy cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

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
