import React, { useCallback, useEffect, useState } from 'react';
import type {
  AdminUser,
  DiscountConfig,
  Lang,
  PortalSettings,
  ServiceCategory,
  ServiceItem,
  User,
} from './types';
import { apiRequest } from './utils/api';
import { PortalLayout } from './components/PortalLayout';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailsPage } from './pages/ServiceDetailsPage';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/StaticPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { CustomerPortal } from './pages/CustomerPortal';
import { AdminPortal } from './pages/AdminPortal';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_DISCOUNT,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_SERVICES,
} from './data/defaultCatalog';

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';

function readInitialRoute(): string {
  if (IS_STATIC_MODE) {
    const raw = window.location.hash.replace(/^#/, '');
    return raw.startsWith('/') ? raw : '/';
  }
  return window.location.pathname || '/';
}

interface BootstrapResponse {
  categories: ServiceCategory[];
  services: ServiceItem[];
  discount: DiscountConfig;
  settings: Partial<PortalSettings>;
  user: User | null;
  admin: AdminUser | null;
}

function StaticBackendNotice({
  lang,
  navigate,
}: {
  lang: Lang;
  navigate: (path: string) => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-14">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#0f2942] tracking-tight">
          {lang === 'bn'
            ? 'স্ট্যাটিক প্রিভিউ মোড (GitHub Pages)'
            : 'Static Preview Mode (GitHub Pages)'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lang === 'bn'
            ? 'GitHub Pages শুধু স্ট্যাটিক ওয়েব পেজ দেখাতে পারে—এখানে সার্ভার বা ডেটাবেস চলে না। তাই লগইন, নিবন্ধন, OTP, আবেদন জমা, ডকুমেন্ট আপলোড, bKash/Rocket পেমেন্ট ও অ্যাডমিন প্যানেল এই লিংকে সক্রিয় নয়।'
            : 'GitHub Pages only hosts static files and cannot run a server or database. Login, registration, OTP, applications, document uploads, bKash/Rocket payments, and the admin panel require a live backend.'}
        </p>
        <p className="text-sm text-slate-600 leading-relaxed bg-blue-50 border border-blue-200 rounded-lg p-3.5">
          {lang === 'bn'
            ? 'সম্পূর্ণ ফিচারসহ লাইভ চালাতে AI Studio Publish, Render/Railway (Node.js), অথবা InfinityFree / cPanel (PHP + MySQL) ব্যবহার করুন।'
            : 'To run all features live, deploy to AI Studio Publish, Render/Railway (Node.js), or InfinityFree / cPanel (PHP + MySQL).'}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-4 py-2.5 rounded-lg bg-[#0f2942] text-white text-sm font-semibold hover:bg-[#163a5c] transition-colors cursor-pointer"
          >
            {lang === 'bn' ? 'সকল সেবা দেখুন' : 'Browse Services'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('dsp_lang');
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });
  const [route, setRoute] = useState<string>(readInitialRoute);
  const [redirectAfterLogin, setRedirectAfterLogin] = useState<string | undefined>(undefined);
  const [bootstrap, setBootstrap] = useState<BootstrapResponse>(() =>
    IS_STATIC_MODE
      ? {
          categories: DEFAULT_CATEGORIES,
          services: DEFAULT_SERVICES,
          discount: DEFAULT_DISCOUNT,
          settings: DEFAULT_PUBLIC_SETTINGS,
          user: null,
          admin: null,
        }
      : {
          categories: [],
          services: [],
          discount: DEFAULT_DISCOUNT,
          settings: {},
          user: null,
          admin: null,
        }
  );
  const [ready, setReady] = useState(IS_STATIC_MODE);

  const loadBootstrap = useCallback(async () => {
    if (IS_STATIC_MODE) {
      setReady(true);
      return;
    }
    try {
      const data = await apiRequest<BootstrapResponse>('/api/bootstrap');
      setBootstrap(data);
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!IS_STATIC_MODE) {
      loadBootstrap();
    }
  }, [loadBootstrap]);

  useEffect(() => {
    if (IS_STATIC_MODE) {
      const onHash = () => setRoute(readInitialRoute());
      window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('dsp_lang', lang);
    } catch {
      // ignore storage restrictions
    }
  }, [lang]);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (IS_STATIC_MODE) {
      if (window.location.hash !== `#${normalized}`) {
        window.location.hash = `#${normalized}`;
      }
    } else if (normalized !== window.location.pathname) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'bn' ? 'en' : 'bn'));
  }, []);

  const handleCustomerAuth = useCallback(
    (user: User, nextPath?: string) => {
      setBootstrap((prev) => ({ ...prev, user }));
      const target = nextPath || redirectAfterLogin || '/customer/dashboard';
      setRedirectAfterLogin(undefined);
      navigate(target);
    },
    [navigate, redirectAfterLogin]
  );

  const handleCustomerLogout = useCallback(async () => {
    if (!IS_STATIC_MODE) {
      await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    }
    setBootstrap((prev) => ({ ...prev, user: null }));
    navigate('/');
  }, [navigate]);

  const handleAdminLogout = useCallback(async () => {
    if (!IS_STATIC_MODE) {
      await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => {});
    }
    setBootstrap((prev) => ({ ...prev, admin: null }));
    navigate('/');
  }, [navigate]);

  // Protected route redirect for /customer/*
  useEffect(() => {
    if (ready && route.startsWith('/customer/') && !bootstrap.user) {
      setRedirectAfterLogin(route);
      navigate('/login');
    }
  }, [ready, route, bootstrap.user, navigate]);

  // Admin portal renders its own full-height layout (requires backend)
  if (route === '/admin' || route.startsWith('/admin/')) {
    if (IS_STATIC_MODE) {
      return (
        <PortalLayout
          lang={lang}
          onToggleLang={toggleLang}
          route={route}
          navigate={navigate}
          user={null}
          admin={null}
          settings={bootstrap.settings}
        >
          <StaticBackendNotice lang={lang} navigate={navigate} />
        </PortalLayout>
      );
    }
    return (
      <AdminPortal
        lang={lang}
        route={route}
        navigate={navigate}
        admin={bootstrap.admin}
        onAdminLogin={(admin) => setBootstrap((prev) => ({ ...prev, admin }))}
        onAdminLogout={handleAdminLogout}
        onPublicDataChanged={loadBootstrap}
      />
    );
  }

  const serviceDetailMatch = route.match(/^\/services\/([^/]+)$/);

  let pageContent: React.ReactNode;
  if (!ready) {
    pageContent = (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-64 bg-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  } else if (route === '/services') {
    pageContent = (
      <ServicesPage
        lang={lang}
        categories={bootstrap.categories}
        services={bootstrap.services}
        discount={bootstrap.discount}
        user={bootstrap.user}
        navigate={navigate}
      />
    );
  } else if (serviceDetailMatch) {
    const found = bootstrap.services.find((s) => s.slug === serviceDetailMatch[1]);
    pageContent = (
      <ServiceDetailsPage
        lang={lang}
        service={found}
        categories={bootstrap.categories}
        discount={bootstrap.discount}
        user={bootstrap.user}
        navigate={navigate}
      />
    );
  } else if (route === '/about') {
    pageContent = <AboutPage lang={lang} settings={bootstrap.settings} navigate={navigate} />;
  } else if (route === '/contact') {
    pageContent = <ContactPage lang={lang} settings={bootstrap.settings} navigate={navigate} />;
  } else if (route === '/privacy-policy') {
    pageContent = <PrivacyPolicyPage lang={lang} />;
  } else if (route === '/terms') {
    pageContent = <TermsPage lang={lang} />;
  } else if (route === '/login') {
    pageContent = IS_STATIC_MODE ? (
      <StaticBackendNotice lang={lang} navigate={navigate} />
    ) : (
      <LoginPage
        lang={lang}
        navigate={navigate}
        onAuthSuccess={handleCustomerAuth}
        redirectTo={redirectAfterLogin}
      />
    );
  } else if (route === '/register') {
    pageContent = IS_STATIC_MODE ? (
      <StaticBackendNotice lang={lang} navigate={navigate} />
    ) : (
      <RegisterPage lang={lang} navigate={navigate} onAuthSuccess={handleCustomerAuth} />
    );
  } else if (route.startsWith('/customer/') && IS_STATIC_MODE) {
    pageContent = <StaticBackendNotice lang={lang} navigate={navigate} />;
  } else if (route.startsWith('/customer/') && bootstrap.user) {
    pageContent = (
      <CustomerPortal
        lang={lang}
        route={route}
        navigate={navigate}
        user={bootstrap.user}
        onUserUpdated={(user) => setBootstrap((prev) => ({ ...prev, user }))}
        onLogout={handleCustomerLogout}
        services={bootstrap.services}
        discount={bootstrap.discount}
        settings={bootstrap.settings}
      />
    );
  } else {
    pageContent = (
      <HomePage
        lang={lang}
        onToggleLang={toggleLang}
        categories={bootstrap.categories}
        services={bootstrap.services}
        discount={bootstrap.discount}
        user={bootstrap.user}
        navigate={navigate}
      />
    );
  }

  return (
    <PortalLayout
      lang={lang}
      onToggleLang={toggleLang}
      route={route}
      navigate={navigate}
      user={bootstrap.user}
      admin={bootstrap.admin}
      settings={bootstrap.settings}
    >
      {pageContent}
    </PortalLayout>
  );
}
