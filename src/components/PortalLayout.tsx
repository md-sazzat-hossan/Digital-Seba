import React from 'react';
import {
  Briefcase,
  Home,
  LayoutDashboard,
  Phone,
  User,
  Globe,
  Mail,
  MapPin,
  Clock,
  Shield,
} from 'lucide-react';
import type { AdminUser, Lang, PortalSettings, User as CustomerUser } from '../types';
import { UI_TEXT, t } from '../i18n/translations';

interface PortalLayoutProps {
  lang: Lang;
  onToggleLang: () => void;
  route: string;
  navigate: (path: string) => void;
  user: CustomerUser | null;
  admin: AdminUser | null;
  settings: Partial<PortalSettings>;
  children: React.ReactNode;
}

export function PortalLayout({
  lang,
  onToggleLang,
  route,
  navigate,
  user,
  admin,
  settings,
  children,
}: PortalLayoutProps) {
  const isNavActive = (prefix: string) => {
    if (prefix === '/') return route === '/';
    return route === prefix || route.startsWith(`${prefix}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Desktop & Mobile Top Navigation — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-[52px] md:h-[68px] bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-base md:text-lg font-bold tracking-tight text-[#0f2942] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            {t(UI_TEXT.brand, lang)}
          </button>

          {/* Zone 2: 4-5 concise single-line nav links (desktop) */}
          <nav
            aria-label={lang === 'bn' ? 'প্রধান মেনু' : 'Primary Navigation'}
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                isNavActive('/')
                  ? 'text-[#0f2942] border-b-2 border-blue-700'
                  : 'hover:text-[#0f2942]'
              }`}
            >
              {t(UI_TEXT.nav.home, lang)}
            </button>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                isNavActive('/services')
                  ? 'text-[#0f2942] border-b-2 border-blue-700'
                  : 'hover:text-[#0f2942]'
              }`}
            >
              {t(UI_TEXT.nav.services, lang)}
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                isNavActive('/about')
                  ? 'text-[#0f2942] border-b-2 border-blue-700'
                  : 'hover:text-[#0f2942]'
              }`}
            >
              {t(UI_TEXT.nav.about, lang)}
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                isNavActive('/contact')
                  ? 'text-[#0f2942] border-b-2 border-blue-700'
                  : 'hover:text-[#0f2942]'
              }`}
            >
              {t(UI_TEXT.nav.contact, lang)}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => navigate('/customer/dashboard')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 ${
                  isNavActive('/customer')
                    ? 'text-[#0f2942] border-b-2 border-blue-700'
                    : 'hover:text-[#0f2942]'
                }`}
              >
                {t(UI_TEXT.nav.dashboard, lang)}
              </button>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => navigate('/customer/dashboard')}
                className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] md:min-h-[40px]"
              >
                {t(UI_TEXT.nav.dashboard, lang)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-[#0f2942] rounded-lg hover:bg-[#163a5c] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] md:min-h-[40px]"
              >
                {t(UI_TEXT.nav.login, lang)}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-[#0f2942] text-slate-200 mt-16 border-t border-[#163a5c] pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <div className="text-xl font-bold text-white tracking-tight">
                {t(UI_TEXT.brand, lang)}
              </div>
              <p className="text-sm leading-relaxed text-slate-300 max-w-md">
                {t(UI_TEXT.footer.independentNotice, lang)}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-600 text-xs font-medium text-white hover:bg-[#163a5c] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'Switch to English' : 'বাংলা ভাষায় দেখুন'}</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t(UI_TEXT.footer.quickLinks, lang)}
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/services')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.nav.services, lang)}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.nav.about, lang)}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.nav.contact, lang)}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.nav.register, lang)}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t(UI_TEXT.footer.policies, lang)}
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/privacy-policy')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.footer.privacy, lang)}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/terms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t(UI_TEXT.footer.terms, lang)}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate(admin ? '/admin/dashboard' : '/admin/login')}
                    className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t(UI_TEXT.footer.adminLogin, lang)}</span>
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t(UI_TEXT.nav.contact, lang)}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{settings.supportPhone || '01700-000000'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span className="break-all">{settings.supportEmail || 'support@digitalseba.bd'}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>
                    {lang === 'bn'
                      ? settings.officeAddressBn || 'ঢাকা, বাংলাদেশ'
                      : settings.officeAddressEn || 'Dhaka, Bangladesh'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>
                    {lang === 'bn'
                      ? settings.officeHoursBn || 'শনি–বৃহঃ সকাল ৯টা–রাত ৮টা'
                      : settings.officeHoursEn || 'Sat–Thu 9:00 AM–8:00 PM'}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#1e4d78]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
            <p>{t(UI_TEXT.footer.copyright, lang)}</p>
            <p>
              {lang === 'bn'
                ? 'পেমেন্ট পার্টনার: bKash ও Rocket (মার্চেন্ট যাচাইকৃত)'
                : 'Payments: bKash & Rocket (Merchant Verification)'}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Tab Bar (60px height + 52px header = 112px / 844px = 13.2% <= 15% cap) */}
      <nav
        aria-label={lang === 'bn' ? 'মোবাইল নেভিগেশন' : 'Mobile Navigation'}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
            isNavActive('/') ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-tight whitespace-nowrap">{t(UI_TEXT.nav.home, lang)}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className={`flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
            isNavActive('/services') ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          <Briefcase className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-tight whitespace-nowrap">{t(UI_TEXT.nav.services, lang)}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate(user ? '/customer/dashboard' : '/register')}
          className={`flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
            isNavActive('/customer') || isNavActive('/register') ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-tight whitespace-nowrap">
            {user ? t(UI_TEXT.nav.dashboard, lang) : t(UI_TEXT.nav.register, lang)}
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate(user ? '/customer/profile' : '/login')}
          className={`flex flex-col items-center justify-center h-full gap-0.5 cursor-pointer ${
            isNavActive('/login') || isNavActive('/customer/profile') ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          <User className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-tight whitespace-nowrap">
            {user ? t(UI_TEXT.nav.profile, lang) : t(UI_TEXT.nav.login, lang)}
          </span>
        </button>
      </nav>
    </div>
  );
}
