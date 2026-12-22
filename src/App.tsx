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

interface BootstrapResponse {
  categories: ServiceCategory[];
  services: ServiceItem[];
  discount: DiscountConfig;
  settings: Partial<PortalSettings>;
  user: User | null;
  admin: AdminUser | null;
}

const DEFAULT_DISCOUNT: DiscountConfig = {
  id: 1,
  code: 'FIRST_ORDER_50',
  nameBn: 'প্রথম সেবায় ৫০% বিশেষ ছাড়',
  nameEn: 'First Order 50% Discount',
  percent: 50,
  advanceAmount: 20,
  isActive: true,
  updatedAt: '',
};

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('dsp_lang');
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [redirectAfterLogin, setRedirectAfterLogin] = useState<string | undefined>(undefined);
  const [bootstrap, setBootstrap] = useState<BootstrapResponse>({
    categories: [],
    services: [],
    discount: DEFAULT_DISCOUNT,
    settings: {},
    user: null,
    admin: null,
  });
  const [ready, setReady] = useState(false);

  const loadBootstrap = useCallback(async () => {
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
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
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
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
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
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setBootstrap((prev) => ({ ...prev, user: null }));
    navigate('/');
  }, [navigate]);

  const handleAdminLogout = useCallback(async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => {});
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

  // Admin portal renders its own full-height layout
  if (route === '/admin' || route.startsWith('/admin/')) {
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
    pageContent = (
      <LoginPage
        lang={lang}
        navigate={navigate}
        onAuthSuccess={handleCustomerAuth}
        redirectTo={redirectAfterLogin}
      />
    );
  } else if (route === '/register') {
    pageContent = (
      <RegisterPage lang={lang} navigate={navigate} onAuthSuccess={handleCustomerAuth} />
    );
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
