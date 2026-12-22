import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Phone, ShieldCheck } from 'lucide-react';
import type { Lang, User } from '../types';
import { apiRequest } from '../utils/api';

interface AuthProps {
  lang: Lang;
  navigate: (path: string) => void;
  onAuthSuccess: (user: User, redirectTo?: string) => void;
  redirectTo?: string;
}

export function LoginPage({ lang, navigate, onAuthSuccess, redirectTo }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sandboxOtp, setSandboxOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone, password }),
      });
      onAuthSuccess(res.user, redirectTo || '/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await apiRequest<{ sandboxOtp?: string }>('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, purpose: 'reset' }),
      });
      setOtpSent(true);
      setSandboxOtp(res.sandboxOtp || '');
      setMessage(
        lang === 'bn'
          ? 'আপনার মোবাইল নম্বরে যাচাইকরণ কোড (OTP) পাঠানো হয়েছে।'
          : 'An OTP verification code has been sent to your mobile.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ phone, otpCode, newPassword }),
      });
      setMessage(res.message);
      setMode('login');
      setOtpSent(false);
      setOtpCode('');
      setNewPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#0f2942] tracking-tight">
            {mode === 'login'
              ? lang === 'bn'
                ? 'গ্রাহক লগইন'
                : 'Customer Login'
              : lang === 'bn'
              ? 'পাসওয়ার্ড রিসেট করুন'
              : 'Reset Password'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'login'
              ? lang === 'bn'
                ? 'আপনার আবেদন ও পেমেন্ট দেখতে লগইন করুন।'
                : 'Sign in to manage your applications and payments.'
              : lang === 'bn'
              ? 'নিবন্ধিত মোবাইল নম্বরে OTP নিয়ে নতুন পাসওয়ার্ড সেট করুন।'
              : 'Verify your registered mobile number with OTP to set a new password.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {message}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setMessage('');
                }}
                className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
            >
              {loading
                ? lang === 'bn'
                  ? 'লগইন হচ্ছে...'
                  : 'Signing in...'
                : lang === 'bn'
                ? 'লগইন করুন'
                : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'নিবন্ধিত মোবাইল নম্বর' : 'Registered Mobile Number'}
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={handleRequestResetOtp}
                  disabled={loading || !phone}
                  className="px-3.5 py-2.5 rounded-lg bg-[#0f2942] text-white text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[44px]"
                >
                  {lang === 'bn' ? 'OTP পাঠান' : 'Send OTP'}
                </button>
              </div>
            </div>

            {sandboxOtp && (
              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 font-mono">
                {lang === 'bn' ? `ডেমো SMS OTP কোড: ${sandboxOtp}` : `Sandbox SMS OTP: ${sandboxOtp}`}
              </div>
            )}

            {otpSent && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'OTP কোড' : 'OTP Code'}
                  </label>
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="6-digit code"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm min-h-[44px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
                >
                  {lang === 'bn' ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Update Password'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-slate-600 hover:text-[#0f2942] cursor-pointer"
            >
              {lang === 'bn' ? 'লগইনে ফিরে যান' : 'Back to login'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
          {lang === 'bn' ? 'নতুন গ্রাহক? ' : 'New customer? '}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            {lang === 'bn' ? 'নতুন অ্যাকাউন্ট তৈরি করুন (৫০% ছাড়)' : 'Create an account (50% off)'}
          </button>
        </div>

        {/* Helpful seed account reference */}
        <div className="mt-5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-700 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'টেস্ট গ্রাহক অ্যাকাউন্ট:' : 'Demo Customer Account:'}</span>
          </div>
          <div className="font-mono">01912345678 / Customer@123 ({lang === 'bn' ? '৫০% ছাড় বাকি' : 'discount ready'})</div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ lang, navigate, onAuthSuccess }: AuthProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [sandboxOtp, setSandboxOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ sandboxOtp?: string }>('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, purpose: 'register' }),
      });
      setOtpSent(true);
      setSandboxOtp(res.sandboxOtp || '');
      setInfo(
        lang === 'bn'
          ? 'মোবাইল নম্বরে ৬ ডিজিটের OTP পাঠানো হয়েছে।'
          : 'A 6-digit OTP has been sent to your mobile number.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, phone, email, password, otpCode, consentAccepted }),
      });
      onAuthSuccess(res.user, '/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-semibold text-emerald-700 mb-1">
            {lang === 'bn' ? 'প্রথম যোগ্য সেবায় ৫০% বিশেষ ছাড়' : '50% Off First Eligible Service'}
          </p>
          <h1 className="text-2xl font-bold text-[#0f2942] tracking-tight">
            {lang === 'bn' ? 'নতুন গ্রাহক নিবন্ধন' : 'Customer Registration'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'bn'
              ? 'মোবাইল OTP যাচাইয়ের মাধ্যমে নিরাপদে অ্যাকাউন্ট খুলুন।'
              : 'Verify your mobile number via OTP to create your account.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: মো: হাসান মাহমুদ' : 'e.g., Hasan Mahmud'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
            </label>
            <div className="flex gap-2">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || phone.trim().length < 11}
                className="px-3.5 py-2.5 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                {otpSent
                  ? lang === 'bn'
                    ? 'পুনরায় পাঠান'
                    : 'Resend'
                  : lang === 'bn'
                  ? 'OTP পাঠান'
                  : 'Send OTP'}
              </button>
            </div>
          </div>

          {sandboxOtp && (
            <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 font-mono">
              {lang === 'bn'
                ? `স্যান্ডবক্স SMS গেটওয়ে OTP কোড: ${sandboxOtp}`
                : `Sandbox SMS Gateway OTP: ${sandboxOtp}`}
            </div>
          )}

          {otpSent && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'মোবাইল OTP কোড *' : 'OTP Code *'}
              </label>
              <input
                type="text"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit OTP"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *' : 'Password (min 6 chars) *'}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>
              {lang === 'bn'
                ? 'আমি বুঝেছি যে এটি একটি স্বাধীন বেসরকারি সেবা সহায়তা পোর্টাল এবং আমি গোপনীয়তা নীতি ও শর্তাবলীতে সম্মত।'
                : 'I understand this is an independent private assistance service and agree to the Privacy Policy and Terms.'}
            </span>
          </label>

          <button
            type="submit"
            disabled={loading || !otpSent}
            className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
          >
            {loading
              ? lang === 'bn'
                ? 'নিবন্ধন হচ্ছে...'
                : 'Creating Account...'
              : lang === 'bn'
              ? 'নিবন্ধন সম্পন্ন করুন'
              : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
          <span>
            {lang === 'bn'
              ? 'আমরা কখনোই কোনো সরকারি ওয়েবসাইটের পাসওয়ার্ড বা ওটিপি সংগ্রহ করি না।'
              : 'We never collect passwords or OTPs for government portals.'}
          </span>
        </div>

        <div className="mt-4 text-center text-sm text-slate-600">
          {lang === 'bn' ? 'আগেই অ্যাকাউন্ট আছে? ' : 'Already have an account? '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}
