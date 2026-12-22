import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  FolderCog,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Percent,
  Plus,
  Settings,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminActivityLog,
  AdminStats,
  AdminUser,
  Application,
  ApplicationStatus,
  DiscountConfig,
  DiscountUsage,
  Lang,
  PaymentRecord,
  PortalSettings,
  ServiceCategory,
  ServiceFormField,
  ServiceItem,
  SmsLog,
  User,
} from '../types';
import { apiRequest } from '../utils/api';
import {
  APPLICATION_STATUS_META,
  PAYMENT_STATUS_META,
  formatDate,
  formatTaka,
  toBengaliDigits,
} from '../utils/pricing';

interface AdminPortalProps {
  lang: Lang;
  route: string;
  navigate: (path: string) => void;
  admin: AdminUser | null;
  onAdminLogin: (admin: AdminUser) => void;
  onAdminLogout: () => void;
  onPublicDataChanged: () => void;
}

interface AdminOverviewPayload {
  stats: AdminStats;
  customers: User[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  applications: Application[];
  payments: PaymentRecord[];
  discount: DiscountConfig;
  discountUsage: DiscountUsage[];
  smsLogs: SmsLog[];
  settings: PortalSettings;
  activityLogs: AdminActivityLog[];
  contactMessages: Array<{
    id: number;
    name: string;
    phone: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
}

export function AdminPortal({
  lang,
  route,
  navigate,
  admin,
  onAdminLogin,
  onAdminLogout,
  onPublicDataChanged,
}: AdminPortalProps) {
  if (!admin || route === '/admin/login') {
    return <AdminLoginScreen lang={lang} navigate={navigate} onSuccess={onAdminLogin} />;
  }

  return (
    <AdminWorkspace
      lang={lang}
      admin={admin}
      navigate={navigate}
      onLogout={onAdminLogout}
      onPublicDataChanged={onPublicDataChanged}
    />
  );
}

function AdminLoginScreen({
  lang,
  navigate,
  onSuccess,
}: {
  lang: Lang;
  navigate: (path: string) => void;
  onSuccess: (admin: AdminUser) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ admin: AdminUser }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onSuccess(res.admin);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f2942] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl p-7 sm:p-8 shadow-xl space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সুরক্ষিত অ্যাডমিন প্যানেল' : 'Protected Admin Panel'}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#0f2942]">
            {lang === 'bn' ? 'অ্যাডমিন লগইন' : 'Admin Login'}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === 'bn'
              ? 'আবেদন, পেমেন্ট, সেবা ও SMS পরিচালনা করুন।'
              : 'Manage applications, payments, services, and SMS notifications.'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'অ্যাডমিন ইমেইল' : 'Admin Email'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@digitalseba.bd"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm min-h-[44px]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] text-white text-sm font-semibold cursor-pointer min-h-[46px]"
          >
            {loading
              ? lang === 'bn'
                ? 'যাচাই হচ্ছে...'
                : 'Signing in...'
              : lang === 'bn'
              ? 'লগইন করুন'
              : 'Sign In'}
          </button>
        </form>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 font-mono">
          Demo: admin@digitalseba.bd / Admin@2026!
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full text-center text-xs text-slate-500 hover:text-[#0f2942] cursor-pointer"
        >
          {lang === 'bn' ? '← মূল ওয়েবসাইটে ফিরে যান' : '← Back to Public Portal'}
        </button>
      </div>
    </div>
  );
}

type AdminTab =
  | 'overview'
  | 'applications'
  | 'payments'
  | 'customers'
  | 'services'
  | 'categories'
  | 'discounts'
  | 'sms'
  | 'settings';

function AdminWorkspace({
  lang,
  admin,
  navigate,
  onLogout,
  onPublicDataChanged,
}: {
  lang: Lang;
  admin: AdminUser;
  navigate: (path: string) => void;
  onLogout: () => void;
  onPublicDataChanged: () => void;
}) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminOverviewPayload>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'applications', label: lang === 'bn' ? 'আবেদনসমূহ' : 'Applications', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'payments', label: lang === 'bn' ? 'পেমেন্ট যাচাই' : 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'customers', label: lang === 'bn' ? 'গ্রাহকবৃন্দ' : 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'services', label: lang === 'bn' ? 'সেবা ও ফর্ম' : 'Services & Forms', icon: <FileText className="w-4 h-4" /> },
    { id: 'categories', label: lang === 'bn' ? 'বিভাগসমূহ' : 'Categories', icon: <FolderCog className="w-4 h-4" /> },
    { id: 'discounts', label: lang === 'bn' ? 'ছাড় ব্যবস্থাপনা' : 'Discounts', icon: <Percent className="w-4 h-4" /> },
    { id: 'sms', label: lang === 'bn' ? 'SMS ও লগ' : 'SMS & Logs', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: lang === 'bn' ? 'সেটিংস' : 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const selectedApp = data?.applications.find((a) => a.id === selectedAppId) || null;

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Sidebar Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0f2942] text-slate-200 flex flex-col transform transition-transform lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1e4d78]/60">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-base font-bold text-white cursor-pointer truncate"
          >
            {lang === 'bn' ? 'ডিজিটাল সেবা' : 'Digital Service'}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-1 text-slate-300"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSelectedAppId(null);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[42px] ${
                tab === item.id
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-300 hover:bg-[#163a5c] hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-[#1e4d78]/60 space-y-2">
          <div className="text-xs text-slate-300 truncate">{admin.fullName}</div>
          <div className="text-[11px] text-slate-400 font-mono truncate">{admin.email}</div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-slate-600 text-xs font-medium text-white hover:bg-[#163a5c] cursor-pointer mt-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'লগআউট' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#0f2942] truncate">
              {navItems.find((i) => i.id === tab)?.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
          >
            {lang === 'bn' ? 'পোর্টাল দেখুন' : 'View Portal'}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {toast && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {error}
            </div>
          )}

          {loading || !data ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-24 bg-slate-200 rounded-xl" />
              ))}
            </div>
          ) : selectedApp ? (
            <AdminApplicationDetail
              lang={lang}
              application={selectedApp}
              payments={data.payments.filter((p) => p.applicationId === selectedApp.id)}
              onBack={() => setSelectedAppId(null)}
              onReload={async () => {
                await loadOverview();
              }}
              flash={flash}
            />
          ) : tab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Kpi label={lang === 'bn' ? 'মোট গ্রাহক' : 'Total Customers'} value={toLocale(data.stats.totalCustomers, lang)} />
                <Kpi label={lang === 'bn' ? 'মোট আবেদন' : 'Total Applications'} value={toLocale(data.stats.totalApplications, lang)} />
                <Kpi label={lang === 'bn' ? 'অপেক্ষমাণ আবেদন' : 'Pending Applications'} value={toLocale(data.stats.pendingApplications, lang)} tone="amber" />
                <Kpi label={lang === 'bn' ? 'সম্পন্ন আবেদন' : 'Completed'} value={toLocale(data.stats.completedApplications, lang)} tone="emerald" />
                <Kpi label={lang === 'bn' ? 'মোট আয় (অনুমোদিত)' : 'Approved Revenue'} value={formatTaka(data.stats.totalRevenue, lang)} tone="emerald" />
                <Kpi label={lang === 'bn' ? 'যাচাই বাকি পেমেন্ট' : 'Pending Payments'} value={toLocale(data.stats.pendingPayments, lang)} tone="amber" />
                <Kpi label={lang === 'bn' ? 'বকেয়া পাওনা' : 'Outstanding Balance'} value={formatTaka(data.stats.outstandingBalances, lang)} tone="rose" />
                <Kpi label={lang === 'bn' ? 'ছাড় ব্যবহার হয়েছে' : 'Discounts Used'} value={toLocale(data.stats.discountUsageCount, lang)} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0f2942]">{lang === 'bn' ? 'সাম্প্রতিক আবেদন' : 'Recent Applications'}</h2>
                    <button type="button" onClick={() => setTab('applications')} className="text-xs text-blue-700 cursor-pointer">
                      {lang === 'bn' ? 'সব দেখুন' : 'View All'}
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {data.applications.slice(0, 5).map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setTab('applications');
                          setSelectedAppId(app.id);
                        }}
                        className="w-full px-5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer text-sm"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0f2942] truncate">
                            {app.applicationCode} · {lang === 'bn' ? app.serviceNameBn : app.serviceNameEn}
                          </div>
                          <div className="text-xs text-slate-500">{app.userName} ({app.userPhone})</div>
                        </div>
                        <span className={`text-xs font-semibold whitespace-nowrap ${APPLICATION_STATUS_META[app.status].textClass}`}>
                          {lang === 'bn' ? APPLICATION_STATUS_META[app.status].labelBn : APPLICATION_STATUS_META[app.status].labelEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0f2942]">{lang === 'bn' ? 'যাচাই অপেক্ষমাণ পেমেন্ট' : 'Payments Pending Verification'}</h2>
                    <button type="button" onClick={() => setTab('payments')} className="text-xs text-blue-700 cursor-pointer">
                      {lang === 'bn' ? 'যাচাই করুন' : 'Verify'}
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {data.payments.filter((p) => p.status === 'pending_verification').length === 0 ? (
                      <div className="p-6 text-sm text-slate-500 text-center">
                        {lang === 'bn' ? 'সব পেমেন্ট যাচাই সম্পন্ন হয়েছে।' : 'All payments are verified.'}
                      </div>
                    ) : (
                      data.payments
                        .filter((p) => p.status === 'pending_verification')
                        .slice(0, 5)
                        .map((p) => (
                          <div key={p.id} className="px-5 py-3 flex items-center justify-between text-sm">
                            <div>
                              <div className="font-mono font-semibold text-[#0f2942]">
                                {p.method.toUpperCase()} · {p.transactionId}
                              </div>
                              <div className="text-xs text-slate-500">{p.applicationCode} · {p.userName}</div>
                            </div>
                            <span className="font-mono font-bold text-amber-700 tabular-nums">
                              {formatTaka(p.amount, lang)}
                            </span>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'applications' ? (
            <AdminApplicationsTab
              lang={lang}
              applications={data.applications}
              onSelect={(id) => setSelectedAppId(id)}
            />
          ) : tab === 'payments' ? (
            <AdminPaymentsTab
              lang={lang}
              payments={data.payments}
              onReload={loadOverview}
              flash={flash}
            />
          ) : tab === 'customers' ? (
            <AdminCustomersTab
              lang={lang}
              customers={data.customers}
              applications={data.applications}
              onReload={loadOverview}
              flash={flash}
            />
          ) : tab === 'categories' ? (
            <AdminCategoriesTab
              lang={lang}
              categories={data.categories}
              onReload={async () => {
                await loadOverview();
                onPublicDataChanged();
              }}
              flash={flash}
            />
          ) : tab === 'services' ? (
            <AdminServicesTab
              lang={lang}
              services={data.services}
              categories={data.categories}
              onReload={async () => {
                await loadOverview();
                onPublicDataChanged();
              }}
              flash={flash}
            />
          ) : tab === 'discounts' ? (
            <AdminDiscountsTab
              lang={lang}
              discount={data.discount}
              usage={data.discountUsage}
              onReload={async () => {
                await loadOverview();
                onPublicDataChanged();
              }}
              flash={flash}
            />
          ) : tab === 'sms' ? (
            <AdminSmsTab lang={lang} smsLogs={data.smsLogs} onReload={loadOverview} flash={flash} />
          ) : (
            <AdminSettingsTab
              lang={lang}
              settings={data.settings}
              activityLogs={data.activityLogs}
              contactMessages={data.contactMessages}
              onReload={async () => {
                await loadOverview();
                onPublicDataChanged();
              }}
              flash={flash}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function toLocale(n: number, lang: Lang): string {
  return lang === 'bn' ? toBengaliDigits(n) : String(n);
}

function Kpi({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'amber' | 'emerald' | 'rose';
}) {
  const cls = {
    default: 'text-[#0f2942]',
    amber: 'text-amber-700',
    emerald: 'text-emerald-700',
    rose: 'text-rose-700',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`text-2xl font-bold tabular-nums mt-1 ${cls[tone]}`}>{value}</div>
    </div>
  );
}

function AdminApplicationsTab({
  lang,
  applications,
  onSelect,
}: {
  lang: Lang;
  applications: Application[];
  onSelect: (id: number) => void;
}) {
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');
  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'pending_payment', 'payment_verification', 'application_received', 'processing', 'additional_info_required', 'completed', 'cancelled'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              filter === s ? 'bg-[#0f2942] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {s === 'all'
              ? lang === 'bn'
                ? 'সকল'
                : 'All'
              : lang === 'bn'
              ? APPLICATION_STATUS_META[s].labelBn
              : APPLICATION_STATUS_META[s].labelEn}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">ID</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'গ্রাহক' : 'Customer'}</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'সেবা' : 'Service'}</th>
              <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'ফি' : 'Fee'}</th>
              <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'বকেয়া' : 'Due'}</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
              <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0f2942] whitespace-nowrap">{a.applicationCode}</td>
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-800">{a.userName}</div>
                  <div className="text-xs font-mono text-slate-500">{a.userPhone}</div>
                </td>
                <td className="py-3 px-4">{lang === 'bn' ? a.serviceNameBn : a.serviceNameEn}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{formatTaka(a.finalFee, lang)}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">{formatTaka(a.remainingAmount, lang)}</td>
                <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${APPLICATION_STATUS_META[a.status].textClass}`}>
                  {lang === 'bn' ? APPLICATION_STATUS_META[a.status].labelBn : APPLICATION_STATUS_META[a.status].labelEn}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onSelect(a.id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'bn' ? 'ব্যবস্থাপনা' : 'Manage'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminApplicationDetail({
  lang,
  application,
  payments,
  onBack,
  onReload,
  flash,
}: {
  lang: Lang;
  application: Application;
  payments: PaymentRecord[];
  onBack: () => void;
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(application.status);
  const [adminNotes, setAdminNotes] = useState(application.adminNotes);
  const [infoRequestMessage, setInfoRequestMessage] = useState(application.infoRequestMessage);
  const [saving, setSaving] = useState(false);

  const saveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/api/admin/applications/${application.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNotes, infoRequestMessage }),
      });
      await onReload();
      flash(
        status === 'completed'
          ? lang === 'bn'
            ? 'আবেদন সম্পন্ন করা হয়েছে এবং গ্রাহককে SMS পাঠানো হয়েছে।'
            : 'Application marked Completed and SMS notification logged.'
          : lang === 'bn'
          ? 'আবেদন আপডেট হয়েছে।'
          : 'Application updated.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="text-sm text-slate-600 hover:text-[#0f2942] cursor-pointer">
        ← {lang === 'bn' ? 'তালিকায় ফিরুন' : 'Back to Applications'}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <div className="text-xs font-mono text-slate-500">{application.applicationCode}</div>
            <h2 className="text-xl font-bold text-[#0f2942]">
              {lang === 'bn' ? application.serviceNameBn : application.serviceNameEn}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {application.userName} · <span className="font-mono">{application.userPhone}</span>
            </p>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            {Object.entries(application.formData).map(([k, v]) => (
              <div key={k} className="py-2 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-slate-500">{k.replace(/_/g, ' ')}</dt>
                <dd className="sm:col-span-2 font-medium text-slate-900 whitespace-pre-line">{v}</dd>
              </div>
            ))}
            <div className="py-2 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="text-slate-500">{lang === 'bn' ? 'নথিপত্র' : 'Documents'}</dt>
              <dd className="sm:col-span-2 flex flex-wrap gap-2">
                {application.documents.length === 0 ? (
                  <span className="text-slate-400">—</span>
                ) : (
                  application.documents.map((d) => (
                    <a
                      key={d.id}
                      href={d.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-700 hover:underline text-xs font-medium"
                    >
                      {d.originalName}
                    </a>
                  ))
                )}
              </dd>
            </div>
          </dl>

          <div className="pt-3 border-t border-slate-200">
            <h3 className="text-sm font-bold text-[#0f2942] mb-2">{lang === 'bn' ? 'পেমেন্ট রেকর্ড' : 'Payments'}</h3>
            {payments.map((p) => (
              <div key={p.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                <span className="font-mono">{p.method.toUpperCase()} · {p.transactionId} ({p.type})</span>
                <span className="font-semibold">{formatTaka(p.amount, lang)} — {PAYMENT_STATUS_META[p.status].labelEn}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={saveUpdate} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold text-[#0f2942]">{lang === 'bn' ? 'স্ট্যাটাস ও নোট আপডেট' : 'Update Status & Notes'}</h3>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white min-h-[44px]"
            >
              {Object.entries(APPLICATION_STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {lang === 'bn' ? v.labelBn : v.labelEn}
                </option>
              ))}
            </select>
          </div>
          {status === 'additional_info_required' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {lang === 'bn' ? 'গ্রাহকের কাছে অতিরিক্ত তথ্যের বার্তা' : 'Info Request Message to Customer'}
              </label>
              <textarea
                rows={2}
                value={infoRequestMessage}
                onChange={(e) => setInfoRequestMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {lang === 'bn' ? 'অভ্যন্তরীণ নোট (Admin Only)' : 'Internal Notes'}
            </label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer min-h-[44px]"
          >
            {saving ? '...' : lang === 'bn' ? 'আপডেট সংরক্ষণ করুন' : 'Save Update'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AdminPaymentsTab({
  lang,
  payments,
  onReload,
  flash,
}: {
  lang: Lang;
  payments: PaymentRecord[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const verify = async (id: number, status: 'approved' | 'rejected') => {
    await apiRequest(`/api/admin/payments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await onReload();
    flash(status === 'approved' ? (lang === 'bn' ? 'পেমেন্ট অনুমোদিত হয়েছে।' : 'Payment approved.') : (lang === 'bn' ? 'পেমেন্ট বাতিল হয়েছে।' : 'Payment rejected.'));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
          <tr>
            <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'আবেদন' : 'Application'}</th>
            <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'গ্রাহক' : 'Customer'}</th>
            <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'পদ্ধতি' : 'Method'}</th>
            <th className="py-3 px-4 font-semibold">TrxID</th>
            <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
            <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
            <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'যাচাই' : 'Verify'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {payments.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="py-3 px-4 font-mono text-xs">{p.applicationCode}</td>
              <td className="py-3 px-4">
                <div className="font-medium">{p.userName}</div>
                <div className="text-xs font-mono text-slate-500">{p.senderNumber}</div>
              </td>
              <td className="py-3 px-4 uppercase font-semibold">{p.method}</td>
              <td className="py-3 px-4 font-mono">{p.transactionId}</td>
              <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">{formatTaka(p.amount, lang)}</td>
              <td className={`py-3 px-4 text-xs font-semibold ${PAYMENT_STATUS_META[p.status].textClass}`}>
                {lang === 'bn' ? PAYMENT_STATUS_META[p.status].labelBn : PAYMENT_STATUS_META[p.status].labelEn}
              </td>
              <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                {p.status === 'pending_verification' && (
                  <>
                    <button
                      type="button"
                      onClick={() => verify(p.id, 'approved')}
                      className="px-3 py-1 rounded bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {lang === 'bn' ? 'অনুমোদন' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => verify(p.id, 'rejected')}
                      className="px-3 py-1 rounded bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Reject'}
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminCustomersTab({
  lang,
  customers,
  applications,
  onReload,
  flash,
}: {
  lang: Lang;
  customers: User[];
  applications: Application[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const filtered = customers.filter(
    (c) => !q || c.fullName.toLowerCase().includes(q) || c.phone.includes(q) || c.email.toLowerCase().includes(q)
  );

  const toggleActive = async (c: User) => {
    await apiRequest(`/api/admin/customers/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await onReload();
    flash(lang === 'bn' ? 'গ্রাহকের স্ট্যাটাস আপডেট হয়েছে।' : 'Customer status updated.');
  };

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={lang === 'bn' ? 'নাম বা মোবাইল নম্বর খুঁজুন...' : 'Search by name or mobile...'}
        className="w-full max-w-sm px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm min-h-[42px]"
      />
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'নাম' : 'Name'}</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'মোবাইল' : 'Phone'}</th>
              <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'আবেদন' : 'Orders'}</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'ছাড়' : 'Discount'}</th>
              <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
              <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => {
              const count = applications.filter((a) => a.userId === c.id).length;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium">{c.fullName}</td>
                  <td className="py-3 px-4 font-mono">{c.phone}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{count}</td>
                  <td className="py-3 px-4 text-xs">
                    {c.firstOrderDiscountUsed
                      ? lang === 'bn'
                        ? 'ব্যবহৃত'
                        : 'Used'
                      : lang === 'bn'
                      ? 'প্রযোজ্য'
                      : 'Available'}
                  </td>
                  <td className={`py-3 px-4 text-xs font-semibold ${c.isActive ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {c.isActive ? (lang === 'bn' ? 'সক্রিয়' : 'Active') : lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {c.isActive
                        ? lang === 'bn'
                          ? 'নিষ্ক্রিয় করুন'
                          : 'Deactivate'
                        : lang === 'bn'
                        ? 'সক্রিয় করুন'
                        : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminCategoriesTab({
  lang,
  categories,
  onReload,
  flash,
}: {
  lang: Lang;
  categories: ServiceCategory[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ nameBn, nameEn }),
    });
    setNameBn('');
    setNameEn('');
    await onReload();
    flash(lang === 'bn' ? 'নতুন বিভাগ যুক্ত হয়েছে।' : 'Category added.');
  };

  const toggle = async (c: ServiceCategory) => {
    await apiRequest(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addCategory} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          value={nameBn}
          onChange={(e) => setNameBn(e.target.value)}
          placeholder={lang === 'bn' ? 'বিভাগের নাম (বাংলা)' : 'Category Name (Bengali)'}
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm min-h-[42px]"
        />
        <input
          type="text"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="Category Name (English)"
          className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm min-h-[42px]"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[42px]"
        >
          <Plus className="w-4 h-4 inline mr-1" />
          {lang === 'bn' ? 'বিভাগ যোগ করুন' : 'Add Category'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {categories.map((c) => (
          <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-[#0f2942]">{c.nameBn}</div>
              <div className="text-xs text-slate-500">{c.nameEn}</div>
            </div>
            <button
              type="button"
              onClick={() => toggle(c)}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {c.isActive ? (lang === 'bn' ? 'সক্রিয়' : 'Active') : lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminServicesTab({
  lang,
  services,
  categories,
  onReload,
  flash,
}: {
  lang: Lang;
  services: ServiceItem[];
  categories: ServiceCategory[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 1);
  const [regularFee, setRegularFee] = useState('250');

  const createService = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify({ nameBn, nameEn, categoryId, regularFee: Number(regularFee) }),
    });
    setNameBn('');
    setNameEn('');
    setRegularFee('250');
    await onReload();
    flash(lang === 'bn' ? 'নতুন সেবা যুক্ত হয়েছে।' : 'Service added.');
  };

  const toggleActive = async (s: ServiceItem) => {
    await apiRequest(`/api/admin/services/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    await onReload();
  };

  const saveEdit = async () => {
    if (!editing) return;
    await apiRequest(`/api/admin/services/${editing.id}`, {
      method: 'PUT',
      body: JSON.stringify(editing),
    });
    setEditing(null);
    await onReload();
    flash(lang === 'bn' ? 'সেবা ও ফর্ম ফিল্ড আপডেট হয়েছে।' : 'Service and form fields saved.');
  };

  return (
    <div className="space-y-6">
      {!editing && (
        <form onSubmit={createService} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            placeholder={lang === 'bn' ? 'সেবার নাম (বাংলা)' : 'Service Name (BN)'}
            className="md:col-span-4 px-3 py-2 rounded-lg border border-slate-300 text-sm min-h-[42px]"
          />
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Service Name (EN)"
            className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 text-sm min-h-[42px]"
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white min-h-[42px]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{lang === 'bn' ? c.nameBn : c.nameEn}</option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={regularFee}
            onChange={(e) => setRegularFee(e.target.value)}
            className="md:col-span-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono min-h-[42px]"
          />
          <button
            type="submit"
            className="md:col-span-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer min-h-[42px]"
          >
            {lang === 'bn' ? 'যোগ করুন' : 'Add Service'}
          </button>
        </form>
      )}

      {editing ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0f2942]">{lang === 'bn' ? 'সেবা ও ফর্ম ফিল্ড সম্পাদনা' : 'Edit Service & Form Fields'}</h2>
            <button type="button" onClick={() => setEditing(null)} className="text-sm text-slate-600 cursor-pointer">
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Name (BN)</label>
              <input
                type="text"
                value={editing.nameBn}
                onChange={(e) => setEditing({ ...editing, nameBn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Regular Fee (৳)</label>
              <input
                type="number"
                value={editing.regularFee}
                onChange={(e) => setEditing({ ...editing, regularFee: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-sm pt-5">
              <input
                type="checkbox"
                checked={editing.discountEligible}
                onChange={(e) => setEditing({ ...editing, discountEligible: e.target.checked })}
              />
              <span>{lang === 'bn' ? '৫০% ছাড় প্রযোজ্য' : 'Discount Eligible'}</span>
            </label>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0f2942]">{lang === 'bn' ? 'ডায়নামিক ফর্ম ফিল্ডসমূহ' : 'Dynamic Form Fields'}</h3>
              <button
                type="button"
                onClick={() => {
                  const newField: ServiceFormField = {
                    id: Date.now(),
                    serviceId: editing.id,
                    fieldKey: `custom_${editing.formFields.length + 1}`,
                    labelBn: 'নতুন তথ্য ঘর',
                    labelEn: 'New Field',
                    fieldType: 'text',
                    required: false,
                    placeholderBn: '',
                    placeholderEn: '',
                    options: [],
                    sortOrder: editing.formFields.length + 1,
                  };
                  setEditing({ ...editing, formFields: [...editing.formFields, newField] });
                }}
                className="text-xs font-semibold text-blue-700 cursor-pointer"
              >
                + {lang === 'bn' ? 'ফিল্ড যোগ করুন' : 'Add Field'}
              </button>
            </div>
            {editing.formFields.map((f, idx) => (
              <div key={f.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-lg">
                <input
                  type="text"
                  value={f.labelBn}
                  onChange={(e) => {
                    const next = [...editing.formFields];
                    next[idx] = { ...f, labelBn: e.target.value };
                    setEditing({ ...editing, formFields: next });
                  }}
                  placeholder="Label (BN)"
                  className="sm:col-span-4 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={f.fieldKey}
                  onChange={(e) => {
                    const next = [...editing.formFields];
                    next[idx] = { ...f, fieldKey: e.target.value };
                    setEditing({ ...editing, formFields: next });
                  }}
                  placeholder="field_key"
                  className="sm:col-span-3 px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-mono"
                />
                <select
                  value={f.fieldType}
                  onChange={(e) => {
                    const next = [...editing.formFields];
                    next[idx] = { ...f, fieldType: e.target.value as ServiceFormField['fieldType'] };
                    setEditing({ ...editing, formFields: next });
                  }}
                  className="sm:col-span-2 px-2 py-1.5 rounded border border-slate-300 bg-white text-xs"
                >
                  <option value="text">Text</option>
                  <option value="textarea">Textarea</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="tel">Phone</option>
                  <option value="select">Select</option>
                </select>
                <label className="sm:col-span-2 flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={f.required}
                    onChange={(e) => {
                      const next = [...editing.formFields];
                      next[idx] = { ...f, required: e.target.checked };
                      setEditing({ ...editing, formFields: next });
                    }}
                  />
                  <span>Req</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      formFields: editing.formFields.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 text-rose-600 cursor-pointer flex justify-end"
                  aria-label="Remove field"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={saveEdit}
            className="px-6 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'bn' ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Service'}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'সেবার নাম' : 'Service'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'ফি' : 'Fee'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'ফিল্ড' : 'Fields'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#0f2942]">{s.nameBn}</div>
                    <div className="text-xs text-slate-500">{s.nameEn}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">{formatTaka(s.regularFee, lang)}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{s.formFields.length} fields</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(s)}
                      className={`text-xs font-semibold cursor-pointer ${s.isActive ? 'text-emerald-700' : 'text-slate-500'}`}
                    >
                      {s.isActive ? (lang === 'bn' ? 'সক্রিয়' : 'Active') : lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setEditing(s)}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'সম্পাদনা' : 'Edit & Form'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdminDiscountsTab({
  lang,
  discount,
  usage,
  onReload,
  flash,
}: {
  lang: Lang;
  discount: DiscountConfig;
  usage: DiscountUsage[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [isActive, setIsActive] = useState(discount.isActive);
  const [percent, setPercent] = useState(String(discount.percent));
  const [advanceAmount, setAdvanceAmount] = useState(String(discount.advanceAmount));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/discount', {
      method: 'PUT',
      body: JSON.stringify({ isActive, percent: Number(percent), advanceAmount: Number(advanceAmount) }),
    });
    await onReload();
    flash(lang === 'bn' ? 'ছাড় ও অগ্রিম ফি আপডেট হয়েছে।' : 'Discount policy saved.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-xl">
        <h2 className="text-base font-bold text-[#0f2942]">{lang === 'bn' ? 'প্রথম অর্ডার ছাড় কনফিগারেশন' : 'First-Order Discount Configuration'}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>{lang === 'bn' ? 'প্রথম অর্ডার ছাড় সক্রিয় রাখুন' : 'Enable first-order discount'}</span>
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'bn' ? 'ছাড়ের শতাংশ (%)' : 'Discount Percent (%)'}</label>
            <input type="number" min={0} max={90} value={percent} onChange={(e) => setPercent(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'bn' ? 'অগ্রিম পেমেন্ট (৳)' : 'Advance Fee (৳)'}</label>
            <input type="number" min={0} value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm" />
          </div>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Settings'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-sm text-[#0f2942]">
          {lang === 'bn' ? 'ছাড় ব্যবহারের লগ (পুনর্ব্যবহার রোধে লককৃত)' : 'Discount Usage History (Anti-Abuse Locked)'}
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4">{lang === 'bn' ? 'গ্রাহক' : 'Customer'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'আবেদন' : 'Application'}</th>
              <th className="py-3 px-4 text-right">{lang === 'bn' ? 'ছাড়' : 'Discount'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usage.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4">{u.userName} ({u.userPhone})</td>
                <td className="py-3 px-4 font-mono">{u.applicationCode}</td>
                <td className="py-3 px-4 text-right font-mono text-emerald-700">{formatTaka(u.discountAmount, lang)}</td>
                <td className="py-3 px-4 text-slate-500">{formatDate(u.usedAt, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminSmsTab({
  lang,
  smsLogs,
  onReload,
  flash,
}: {
  lang: Lang;
  smsLogs: SmsLog[];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/sms/send', {
      method: 'POST',
      body: JSON.stringify({ recipientPhone: phone, message, eventType: 'payment_reminder' }),
    });
    setPhone('');
    setMessage('');
    await onReload();
    flash(lang === 'bn' ? 'SMS লগে সংরক্ষিত ও প্রেরিত হয়েছে।' : 'SMS dispatched and logged.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={send} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 max-w-xl">
        <h2 className="text-base font-bold text-[#0f2942]">{lang === 'bn' ? 'ম্যানুয়াল SMS / পেমেন্ট রিমাইন্ডার পাঠান' : 'Send Manual SMS / Payment Reminder'}</h2>
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="017XXXXXXXX"
          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono min-h-[42px]"
        />
        <textarea
          required
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={lang === 'bn' ? 'SMS বার্তা লিখুন...' : 'Write SMS message...'}
          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <button type="submit" className="px-5 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold cursor-pointer">
          {lang === 'bn' ? 'SMS পাঠান' : 'Send SMS'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-sm text-[#0f2942]">
          {lang === 'bn' ? 'SMS ডেলিভারি লগ' : 'SMS Delivery Logs'}
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4">{lang === 'bn' ? 'প্রাপক' : 'Recipient'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'ধরন' : 'Event'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'বার্তা' : 'Message'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {smsLogs.map((s) => (
              <tr key={s.id}>
                <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">{s.recipientPhone}</td>
                <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{s.eventType}</td>
                <td className="py-3 px-4 text-xs max-w-md">{s.message}</td>
                <td className="py-3 px-4 text-xs font-semibold text-emerald-700">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminSettingsTab({
  lang,
  settings,
  activityLogs,
  contactMessages,
  onReload,
  flash,
}: {
  lang: Lang;
  settings: PortalSettings;
  activityLogs: AdminActivityLog[];
  contactMessages: AdminOverviewPayload['contactMessages'];
  onReload: () => Promise<void>;
  flash: (msg: string) => void;
}) {
  const [form, setForm] = useState(settings);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    await onReload();
    flash(lang === 'bn' ? 'পোর্টাল সেটিংস সংরক্ষিত হয়েছে।' : 'Settings saved.');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0f2942]">{lang === 'bn' ? 'যোগাযোগ, মার্চেন্ট পেমেন্ট ও SMS API সেটিংস' : 'Portal, Payment & SMS Gateway Settings'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-600 mb-1">Support Phone</label>
            <input type="text" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">Support Email</label>
            <input type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">bKash Merchant Label</label>
            <input type="text" value={form.bkashMerchantLabel} onChange={(e) => setForm({ ...form, bkashMerchantLabel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">Rocket Merchant Label</label>
            <input type="text" value={form.rocketMerchantLabel} onChange={(e) => setForm({ ...form, rocketMerchantLabel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">SMS Provider Name</label>
            <input type="text" value={form.smsProviderName} onChange={(e) => setForm({ ...form, smsProviderName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">SMS API Endpoint URL (server env SMS_API_KEY)</label>
            <input type="url" value={form.smsApiEndpoint} onChange={(e) => setForm({ ...form, smsApiEndpoint: e.target.value })} placeholder="https://sms-provider.example/api/send" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono" />
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.autoSmsOnComplete} onChange={(e) => setForm({ ...form, autoSmsOnComplete: e.target.checked })} />
            <span>Auto SMS on Completed</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.autoSmsOnPayment} onChange={(e) => setForm({ ...form, autoSmsOnPayment: e.target.checked })} />
            <span>Auto SMS on Payment Approved</span>
          </label>
        </div>
        <button type="submit" className="px-6 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">
          {lang === 'bn' ? 'সেটিংস সংরক্ষণ করুন' : 'Save Settings'}
        </button>
      </form>

      {contactMessages.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0f2942]">{lang === 'bn' ? 'যোগাযোগ ফর্ম বার্তা' : 'Contact Inquiries'}</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {contactMessages.map((m) => (
              <div key={m.id} className="py-2.5">
                <div className="font-semibold text-[#0f2942]">{m.name} · <span className="font-mono">{m.phone}</span></div>
                <div className="text-slate-700 mt-0.5">{m.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0f2942]">{lang === 'bn' ? 'অ্যাডমিন অ্যাক্টিভিটি লগ' : 'Admin Activity Logs'}</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {activityLogs.slice(0, 15).map((l) => (
            <div key={l.id} className="py-2 flex justify-between gap-2">
              <span>{l.action} ({l.targetId})</span>
              <span className="text-slate-400 font-mono whitespace-nowrap">{formatDate(l.createdAt, lang)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
