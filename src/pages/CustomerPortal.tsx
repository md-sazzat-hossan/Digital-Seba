import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  LogOut,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  Application,
  DiscountConfig,
  Lang,
  PaymentMethod,
  PaymentRecord,
  PortalNotification,
  PortalSettings,
  ServiceItem,
  User,
} from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { apiRequest } from '../utils/api';
import {
  APPLICATION_STATUS_META,
  PAYMENT_STATUS_META,
  calculateApplicationFees,
  formatDate,
  formatTaka,
  toBengaliDigits,
} from '../utils/pricing';

interface CustomerPortalProps {
  lang: Lang;
  route: string;
  navigate: (path: string) => void;
  user: User;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
  services: ServiceItem[];
  discount: DiscountConfig;
  settings: Partial<PortalSettings>;
}

interface DashboardPayload {
  user: User;
  stats: {
    totalApplications: number;
    pendingApplications: number;
    processingApplications: number;
    completedApplications: number;
    paymentDue: number;
  };
  applications: Application[];
  payments: PaymentRecord[];
  notifications: PortalNotification[];
  discount: DiscountConfig;
}

export function CustomerPortal({
  lang,
  route,
  navigate,
  user,
  onUserUpdated,
  onLogout,
  services,
  discount,
  settings,
}: CustomerPortalProps) {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DashboardPayload>('/api/customer/dashboard');
      setData(res);
      onUserUpdated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [onUserUpdated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const applyMatch = route.match(/^\/customer\/apply\/(.+)$/);
  const detailMatch = route.match(/^\/customer\/applications\/(\d+)$/);

  const navItems = [
    { path: '/customer/dashboard', label: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard' },
    { path: '/customer/applications', label: lang === 'bn' ? 'আমার আবেদন' : 'My Applications' },
    { path: '/customer/payments', label: lang === 'bn' ? 'পেমেন্ট' : 'Payments' },
    { path: '/customer/profile', label: lang === 'bn' ? 'প্রোফাইল' : 'Profile' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = route === item.path || (item.path === '/customer/applications' && Boolean(detailMatch));
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-[#0f2942] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'নতুন আবেদন' : 'New Application'}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t(UI_TEXT.nav.logout, lang)}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {applyMatch ? (
        <ApplyWizard
          lang={lang}
          service={services.find((s) => s.slug === applyMatch[1])}
          user={data?.user || user}
          discount={data?.discount || discount}
          settings={settings}
          navigate={navigate}
          onSubmitted={async (appId) => {
            await loadDashboard();
            navigate(`/customer/applications/${appId}`);
          }}
        />
      ) : loading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-slate-200 rounded-xl" />
          ))}
        </div>
      ) : detailMatch ? (
        <ApplicationDetailView
          lang={lang}
          application={data.applications.find((a) => a.id === Number(detailMatch[1]))}
          payments={data.payments.filter((p) => p.applicationId === Number(detailMatch[1]))}
          settings={settings}
          navigate={navigate}
          onReload={loadDashboard}
        />
      ) : route === '/customer/applications' ? (
        <ApplicationsTable lang={lang} applications={data.applications} navigate={navigate} />
      ) : route === '/customer/payments' ? (
        <PaymentsTable lang={lang} payments={data.payments} navigate={navigate} />
      ) : route === '/customer/profile' ? (
        <ProfileView
          lang={lang}
          user={data.user}
          onUpdated={onUserUpdated}
          onDeleted={onLogout}
        />
      ) : (
        <div className="space-y-6">
          {/* Welcome Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0f2942]">
                {lang === 'bn'
                  ? `স্বাগতম, ${data.user.fullName}`
                  : `Welcome, ${data.user.fullName}`}
              </h1>
              <p className="text-sm text-slate-600 mt-1 font-mono tabular-nums">
                {data.user.phone}
                {data.user.email ? ` · ${data.user.email}` : ''}
              </p>
            </div>
            <div className="text-sm">
              <div className="text-xs text-slate-500">
                {lang === 'bn' ? 'প্রথম অর্ডার ছাড় স্ট্যাটাস' : 'First-Order Discount Status'}
              </div>
              <div
                className={`font-semibold mt-0.5 ${
                  data.user.firstOrderDiscountUsed ? 'text-slate-600' : 'text-emerald-700'
                }`}
              >
                {data.user.firstOrderDiscountUsed
                  ? t(UI_TEXT.discount.usedBadge, lang)
                  : `${lang === 'bn' ? toBengaliDigits(data.discount.percent) : data.discount.percent}% ${
                      lang === 'bn' ? 'ছাড় প্রযোজ্য' : 'Available'
                    }`}
              </div>
            </div>
          </div>

          {/* KPI Stats Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label={lang === 'bn' ? 'মোট আবেদন' : 'Total Applications'}
              value={lang === 'bn' ? toBengaliDigits(data.stats.totalApplications) : String(data.stats.totalApplications)}
            />
            <StatCard
              label={lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending'}
              value={lang === 'bn' ? toBengaliDigits(data.stats.pendingApplications) : String(data.stats.pendingApplications)}
              tone="amber"
            />
            <StatCard
              label={lang === 'bn' ? 'প্রক্রিয়াধীন' : 'Processing'}
              value={lang === 'bn' ? toBengaliDigits(data.stats.processingApplications) : String(data.stats.processingApplications)}
              tone="blue"
            />
            <StatCard
              label={lang === 'bn' ? 'সম্পন্ন' : 'Completed'}
              value={lang === 'bn' ? toBengaliDigits(data.stats.completedApplications) : String(data.stats.completedApplications)}
              tone="emerald"
            />
            <StatCard
              label={lang === 'bn' ? 'বকেয়া ফি' : 'Payment Due'}
              value={formatTaka(data.stats.paymentDue, lang)}
              tone={data.stats.paymentDue > 0 ? 'rose' : 'default'}
            />
          </div>

          <ApplicationsTable lang={lang} applications={data.applications} navigate={navigate} />

          {data.notifications.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-[#0f2942] mb-3">
                {lang === 'bn' ? 'সাম্প্রতিক নোটিফিকেশন' : 'Recent Notifications'}
              </h2>
              <ul className="divide-y divide-slate-100">
                {data.notifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                    <div>
                      <span className="font-semibold text-[#0f2942]">
                        {lang === 'bn' ? n.titleBn : n.titleEn}
                      </span>
                      <span className="text-slate-600 ml-2">
                        {lang === 'bn' ? n.bodyBn : n.bodyEn}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {formatDate(n.createdAt, lang)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'amber' | 'blue' | 'emerald' | 'rose';
}) {
  const valueColors = {
    default: 'text-[#0f2942]',
    amber: 'text-amber-700',
    blue: 'text-blue-700',
    emerald: 'text-emerald-700',
    rose: 'text-rose-700',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`text-2xl font-bold tabular-nums mt-1 ${valueColors[tone]}`}>
        {value}
      </div>
    </div>
  );
}

function ApplicationsTable({
  lang,
  applications,
  navigate,
}: {
  lang: Lang;
  applications: Application[];
  navigate: (path: string) => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h2 className="text-base font-bold text-[#0f2942]">
          {lang === 'bn' ? 'আবেদনের তালিকা' : 'Applications'}
        </h2>
        <span className="text-xs text-slate-500 tabular-nums">
          {lang === 'bn'
            ? `মোট ${toBengaliDigits(applications.length)}টি`
            : `${applications.length} total`}
        </span>
      </div>

      {applications.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            {lang === 'bn'
              ? 'আপনি এখনো কোনো আবেদন জমা দেননি।'
              : 'You have not submitted any applications yet.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            {lang === 'bn' ? 'প্রথম আবেদন শুরু করুন' : 'Start Your First Application'}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'আবেদন আইডি' : 'Application ID'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'সেবার নাম' : 'Service'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'মোট ফি' : 'Fee'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিশোধিত' : 'Paid'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'বাকি' : 'Remaining'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => {
                const st = APPLICATION_STATUS_META[app.status];
                return (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono tabular-nums font-medium text-[#0f2942] whitespace-nowrap">
                      {app.applicationCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {lang === 'bn' ? app.serviceNameBn : app.serviceNameEn}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDate(app.createdAt, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatTaka(app.finalFee, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {formatTaka(app.paidAmount, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatTaka(app.remainingAmount, lang)}
                    </td>
                    <td className={`py-3 px-4 font-medium whitespace-nowrap ${st.textClass}`}>
                      {lang === 'bn' ? st.labelBn : st.labelEn}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/customer/applications/${app.id}`)}
                        className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'বিস্তারিত' : 'View Details'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PaymentsTable({
  lang,
  payments,
  navigate,
}: {
  lang: Lang;
  payments: PaymentRecord[];
  navigate: (path: string) => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h2 className="text-base font-bold text-[#0f2942]">
          {lang === 'bn' ? 'পেমেন্ট ইতিহাস' : 'Payment History'}
        </h2>
      </div>
      {payments.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-600">
          {lang === 'bn' ? 'কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি।' : 'No payment records yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'আবেদন' : 'Application'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'পদ্ধতি' : 'Method'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'ধরন' : 'Type'}</th>
                <th className="py-3 px-4 font-semibold">TrxID</th>
                <th className="py-3 px-4 font-semibold text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="py-3 px-4 font-semibold">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => {
                const st = PAYMENT_STATUS_META[p.status];
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono">
                      <button
                        type="button"
                        onClick={() => navigate(`/customer/applications/${p.applicationId}`)}
                        className="text-blue-700 hover:underline cursor-pointer"
                      >
                        {p.applicationCode}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-semibold uppercase text-slate-700">{p.method}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.type === 'advance'
                        ? lang === 'bn'
                          ? 'অগ্রিম'
                          : 'Advance'
                        : lang === 'bn'
                        ? 'অবশিষ্ট'
                        : 'Remaining'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800">{p.transactionId}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatTaka(p.amount, lang)}
                    </td>
                    <td className={`py-3 px-4 font-medium ${st.textClass}`}>
                      {lang === 'bn' ? st.labelBn : st.labelEn}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(p.createdAt, lang)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ApplyWizard({
  lang,
  service,
  user,
  discount,
  settings,
  navigate,
  onSubmitted,
}: {
  lang: Lang;
  service: ServiceItem | undefined;
  user: User;
  discount: DiscountConfig;
  settings: Partial<PortalSettings>;
  navigate: (path: string) => void;
  onSubmitted: (appId: number) => Promise<void>;
}) {
  const [step, setStep] = useState<'form' | 'preview'>('form');
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [customerNotes, setCustomerNotes] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [documents, setDocuments] = useState<
    Array<{ name: string; mimeType: string; sizeBytes: number; dataBase64: string }>
  >([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [transactionId, setTransactionId] = useState('');
  const [senderNumber, setSenderNumber] = useState(user.phone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!service) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <p className="text-slate-600">{lang === 'bn' ? 'সেবাটি পাওয়া যায়নি।' : 'Service not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-semibold cursor-pointer"
        >
          {lang === 'bn' ? 'সেবাসমূহ দেখুন' : 'Browse Services'}
        </button>
      </div>
    );
  }

  const fees = calculateApplicationFees({
    regularFee: service.regularFee,
    serviceDiscountEligible: service.discountEligible,
    globalDiscountActive: discount.isActive,
    globalDiscountPercent: discount.percent,
    userHasUsedDiscount: user.firstOrderDiscountUsed,
    advanceAmount: discount.advanceAmount,
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const files = Array.from(e.target.files || []);
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    for (const file of files) {
      if (!allowed.includes(file.type)) {
        setError(lang === 'bn' ? 'শুধু JPG, PNG বা PDF ফাইল অনুমোদিত।' : 'Only JPG, PNG, or PDF files are allowed.');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(lang === 'bn' ? 'ফাইলের আকার সর্বোচ্চ ৫ MB হতে পারবে।' : 'File size must be under 5 MB.');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setDocuments((prev) => [
          ...prev.slice(0, 4),
          {
            name: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            dataBase64: String(reader.result || ''),
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    for (const field of service.formFields) {
      if (field.required && !String(formData[field.fieldKey] || '').trim()) {
        setError(
          lang === 'bn'
            ? `"${field.labelBn}" ঘরটি পূরণ করা আবশ্যক।`
            : `"${field.labelEn}" is required.`
        );
        return;
      }
    }
    if (!consentAccepted) {
      setError(
        lang === 'bn'
          ? 'আবেদন জমা দেওয়ার আগে সম্মতি প্রদান করুন।'
          : 'Please accept consent before proceeding.'
      );
      return;
    }
    setStep('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ application: Application }>('/api/customer/applications', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: service.id,
          formData,
          customerNotes,
          consentAccepted,
          documents,
          paymentMethod: transactionId.trim() ? paymentMethod : undefined,
          transactionId: transactionId.trim() || undefined,
          senderNumber: senderNumber.trim() || undefined,
        }),
      });
      await onSubmitted(res.application.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (step === 'preview' ? setStep('form') : navigate(`/services/${service.slug}`))}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-slate-500">
              {step === 'form'
                ? lang === 'bn'
                  ? 'ধাপ ১/২: তথ্য ও কাগজপত্র'
                  : 'Step 1/2: Details & Documents'
                : lang === 'bn'
                ? 'ধাপ ২/২: প্রিভিউ ও অগ্রিম পেমেন্ট'
                : 'Step 2/2: Preview & Advance Payment'}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f2942]">
              {lang === 'bn' ? service.nameBn : service.nameEn}
            </h1>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {step === 'form' ? (
          <form onSubmit={handlePreview} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-4">
              {service.formFields.map((field) => (
                <div key={field.id}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {lang === 'bn' ? field.labelBn : field.labelEn}
                    {field.required ? ' *' : ''}
                  </label>
                  {field.fieldType === 'textarea' ? (
                    <textarea
                      required={field.required}
                      rows={3}
                      value={formData[field.fieldKey] || ''}
                      onChange={(e) => setFormData((p) => ({ ...p, [field.fieldKey]: e.target.value }))}
                      placeholder={lang === 'bn' ? field.placeholderBn : field.placeholderEn}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  ) : field.fieldType === 'select' ? (
                    <select
                      required={field.required}
                      value={formData[field.fieldKey] || ''}
                      onChange={(e) => setFormData((p) => ({ ...p, [field.fieldKey]: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white min-h-[44px]"
                    >
                      <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select option'}</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.fieldType}
                      required={field.required}
                      value={formData[field.fieldKey] || ''}
                      onChange={(e) => setFormData((p) => ({ ...p, [field.fieldKey]: e.target.value }))}
                      placeholder={lang === 'bn' ? field.placeholderBn : field.placeholderEn}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                    />
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'অতিরিক্ত মন্তব্য (ঐচ্ছিক)' : 'Additional Notes (Optional)'}
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* File Upload */}
            <div className="pt-4 border-t border-slate-200">
              <div className="text-sm font-semibold text-[#0f2942] mb-1">
                {lang === 'bn' ? 'প্রয়োজনীয় কাগজপত্র আপলোড (JPG, PNG, PDF)' : 'Upload Required Documents (JPG, PNG, PDF)'}
              </div>
              <p className="text-xs text-slate-500 mb-3">
                {(lang === 'bn' ? service.requiredDocsBn : service.requiredDocsEn).join(' · ')}
              </p>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 cursor-pointer bg-slate-50 transition-colors">
                <Upload className="w-6 h-6 text-blue-700 mb-2" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-700">
                  {lang === 'bn' ? 'ফাইল নির্বাচন করুন (সর্বোচ্চ ৫ MB)' : 'Choose files (max 5 MB each)'}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {documents.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {documents.map((doc, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                        <span className="truncate">{doc.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDocuments((p) => p.filter((_, i) => i !== idx))}
                        className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        aria-label={`Remove ${doc.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                {lang === 'bn'
                  ? 'আমি নিশ্চিত করছি যে প্রদত্ত তথ্য সঠিক এবং এই আবেদন প্রক্রিয়াকরণের জন্য ডিজিটাল সেবা পোর্টালকে তথ্য ব্যবহারের সম্মতি দিচ্ছি। আমি কখনোই সরকারি ওয়েবসাইটের পাসওয়ার্ড বা ওটিপি প্রদান করছি না।'
                  : 'I confirm the details are accurate and consent to processing for this assistance request. No government portal passwords or OTPs are included.'}
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#0f2942] hover:bg-[#163a5c] text-white text-sm font-semibold cursor-pointer min-h-[46px]"
            >
              {lang === 'bn' ? 'আবেদনের প্রিভিউ দেখুন' : 'Preview Application'}
            </button>
          </form>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#0f2942] mb-3">
                {lang === 'bn' ? 'তথ্য যাচাই (প্রিভিউ)' : 'Application Preview'}
              </h2>
              <dl className="divide-y divide-slate-100 text-sm">
                {service.formFields.map((f) => (
                  <div key={f.id} className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-slate-500">{lang === 'bn' ? f.labelBn : f.labelEn}</dt>
                    <dd className="sm:col-span-2 font-medium text-slate-900">
                      {formData[f.fieldKey] || '—'}
                    </dd>
                  </div>
                ))}
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-slate-500">{lang === 'bn' ? 'আপলোডকৃত ফাইল' : 'Documents'}</dt>
                  <dd className="sm:col-span-2 text-slate-800">
                    {documents.length > 0
                      ? documents.map((d) => d.name).join(', ')
                      : lang === 'bn'
                      ? 'কোনো ফাইল সংযুক্ত নেই'
                      : 'None attached'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* bKash / Rocket Advance Payment Section */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0f2942]">
                  {lang === 'bn'
                    ? `অগ্রিম পেমেন্ট (${formatTaka(fees.advanceRequired, lang)})`
                    : `Advance Payment (${formatTaka(fees.advanceRequired, lang)})`}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash')}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold cursor-pointer min-h-[48px] transition-colors ${
                    paymentMethod === 'bkash'
                      ? 'border-pink-600 bg-pink-50 text-pink-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  bKash
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('rocket')}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold cursor-pointer min-h-[48px] transition-colors ${
                    paymentMethod === 'rocket'
                      ? 'border-purple-600 bg-purple-50 text-purple-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  Rocket
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 space-y-1.5">
                <div className="font-semibold text-[#0f2942]">
                  {paymentMethod === 'bkash'
                    ? settings.bkashMerchantLabel || 'bKash Merchant Payment'
                    : settings.rocketMerchantLabel || 'Rocket Merchant Payment'}
                </div>
                <p>
                  {paymentMethod === 'bkash'
                    ? lang === 'bn'
                      ? settings.bkashMerchantInstructionsBn
                      : settings.bkashMerchantInstructionsEn
                    : lang === 'bn'
                    ? settings.rocketMerchantInstructionsBn
                    : settings.rocketMerchantInstructionsEn}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'Transaction ID (TrxID)' : 'Transaction ID (TrxID)'}
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g., BL49KX82QM"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'প্রেরক মোবাইল নম্বর' : 'Sender Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono min-h-[44px]"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'নোট: TrxID জমা দেওয়ার পর পেমেন্ট যাচাই হবে। চাইলে এখন TrxID ছাড়াও আবেদন সংরক্ষণ করে ড্যাশবোর্ড থেকে পরে পেমেন্ট দিতে পারবেন।'
                  : 'Note: Submitting a TrxID marks payment as pending verification until confirmed by admin. You may also save the application first and pay from your dashboard.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="px-5 py-3 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer min-h-[46px]"
              >
                {lang === 'bn' ? 'তথ্য সম্পাদনা করুন' : 'Edit Form'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="flex-1 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
              >
                {submitting
                  ? lang === 'bn'
                    ? 'জমা হচ্ছে...'
                    : 'Submitting...'
                  : lang === 'bn'
                  ? 'আবেদন নিশ্চিত ও জমা দিন'
                  : 'Confirm & Submit Application'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Fee Breakdown Card */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-3 lg:sticky lg:top-24">
        <h2 className="text-base font-bold text-[#0f2942] pb-3 border-b border-slate-200">
          {lang === 'bn' ? 'ফি ও ছাড়ের হিসাব' : 'Fee & Discount Summary'}
        </h2>
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">{t(UI_TEXT.discount.originalFee, lang)}</span>
          <span className="font-mono tabular-nums">{formatTaka(fees.originalFee, lang)}</span>
        </div>
        {fees.discountEligible && (
          <div className="flex justify-between text-sm text-emerald-700 font-medium">
            <span>
              {t(UI_TEXT.discount.discountLabel, lang)} ({lang === 'bn' ? `${toBengaliDigits(fees.discountPercent)}%` : `${fees.discountPercent}%`})
            </span>
            <span className="font-mono tabular-nums">-{formatTaka(fees.discountAmount, lang)}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold text-[#0f2942] pt-2 border-t border-slate-200">
          <span>{t(UI_TEXT.discount.finalFee, lang)}</span>
          <span className="font-mono tabular-nums">{formatTaka(fees.finalFee, lang)}</span>
        </div>
        <div className="flex justify-between text-sm text-blue-700 font-semibold">
          <span>{t(UI_TEXT.discount.advanceFee, lang)}</span>
          <span className="font-mono tabular-nums">{formatTaka(fees.advanceRequired, lang)}</span>
        </div>
        <div className="flex justify-between text-sm text-slate-600">
          <span>{t(UI_TEXT.discount.remainingFee, lang)}</span>
          <span className="font-mono tabular-nums font-medium">{formatTaka(fees.remainingAfterAdvance, lang)}</span>
        </div>
      </aside>
    </div>
  );
}

function ApplicationDetailView({
  lang,
  application,
  payments,
  settings,
  navigate,
  onReload,
}: {
  lang: Lang;
  application: Application | undefined;
  payments: PaymentRecord[];
  settings: Partial<PortalSettings>;
  navigate: (path: string) => void;
  onReload: () => Promise<void>;
}) {
  const [method, setMethod] = useState<PaymentMethod>('bkash');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!application) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-slate-600">{lang === 'bn' ? 'আবেদনটি পাওয়া যায়নি।' : 'Application not found.'}</p>
      </div>
    );
  }

  const st = APPLICATION_STATUS_META[application.status];
  const needsAdvance = application.paidAmount === 0 && application.remainingAmount > 0;
  const paymentType = needsAdvance ? 'advance' : 'remaining';
  const amountDueNow = needsAdvance
    ? Math.min(application.advanceRequired, application.remainingAmount)
    : application.remainingAmount;

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiRequest(`/api/customer/applications/${application.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ method, type: paymentType, transactionId: trxId, senderNumber }),
      });
      setTrxId('');
      setNotice(
        lang === 'bn'
          ? 'পেমেন্ট তথ্য জমা হয়েছে। যাচাই শেষে স্ট্যাটাস আপডেট করা হবে।'
          : 'Payment submitted and awaiting admin verification.'
      );
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest(`/api/customer/applications/${application.id}/reply-info`, {
        method: 'POST',
        body: JSON.stringify({ message: replyMessage }),
      });
      setReplyMessage('');
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/customer/applications')}
        className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#0f2942] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'bn' ? 'আবেদন তালিকায় ফিরুন' : 'Back to Applications'}</span>
      </button>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">{error}</div>}
      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500">{application.applicationCode}</div>
                <h1 className="text-2xl font-bold text-[#0f2942] mt-0.5">
                  {lang === 'bn' ? application.serviceNameBn : application.serviceNameEn}
                </h1>
              </div>
              <div className={`text-sm font-bold ${st.textClass}`}>
                {lang === 'bn' ? st.labelBn : st.labelEn}
              </div>
            </div>

            {application.status === 'additional_info_required' && (
              <form
                onSubmit={submitReply}
                className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3"
              >
                <div className="text-sm font-bold text-amber-900">
                  {lang === 'bn' ? 'অ্যাডমিন অতিরিক্ত তথ্য চেয়েছেন:' : 'Additional Information Requested:'}
                </div>
                <p className="text-sm text-amber-800">
                  {application.infoRequestMessage ||
                    (lang === 'bn' ? 'অনুগ্রহ করে নিচে প্রয়োজনীয় তথ্য লিখুন।' : 'Please provide the requested details below.')}
                </p>
                <textarea
                  required
                  rows={2}
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'তথ্য পাঠান' : 'Submit Reply'}
                </button>
              </form>
            )}

            <dl className="divide-y divide-slate-100 text-sm mt-4">
              {Object.entries(application.formData).map(([k, v]) => (
                <div key={k} className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-slate-500">{k.replace(/_/g, ' ')}</dt>
                  <dd className="sm:col-span-2 font-medium text-slate-900 whitespace-pre-line">{v}</dd>
                </div>
              ))}
              {application.customerNotes && (
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-slate-500">{lang === 'bn' ? 'মন্তব্য' : 'Notes'}</dt>
                  <dd className="sm:col-span-2 text-slate-700 whitespace-pre-line">{application.customerNotes}</dd>
                </div>
              )}
              <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-slate-500">{lang === 'bn' ? 'কাগজপত্র' : 'Documents'}</dt>
                <dd className="sm:col-span-2 flex flex-wrap gap-3">
                  {application.documents.length === 0 ? (
                    <span className="text-slate-500">—</span>
                  ) : (
                    application.documents.map((d) => (
                      <a
                        key={d.id}
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 hover:underline text-xs font-medium"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{d.originalName}</span>
                      </a>
                    ))
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <PaymentsTable lang={lang} payments={payments} navigate={navigate} />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5 text-sm">
            <h2 className="font-bold text-[#0f2942] pb-2 border-b border-slate-200">
              {lang === 'bn' ? 'পেমেন্ট সারসংক্ষেপ' : 'Payment Summary'}
            </h2>
            <div className="flex justify-between">
              <span className="text-slate-600">{lang === 'bn' ? 'নিয়মিত ফি' : 'Regular Fee'}</span>
              <span className="font-mono tabular-nums">{formatTaka(application.originalFee, lang)}</span>
            </div>
            {application.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  {lang === 'bn' ? `ছাড় (${toBengaliDigits(application.discountPercent)}%)` : `Discount (${application.discountPercent}%)`}
                </span>
                <span className="font-mono tabular-nums">-{formatTaka(application.discountAmount, lang)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-[#0f2942] pt-2 border-t border-slate-200">
              <span>{lang === 'bn' ? 'চূড়ান্ত ফি' : 'Final Fee'}</span>
              <span className="font-mono tabular-nums">{formatTaka(application.finalFee, lang)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>{lang === 'bn' ? 'অনুমোদিত পরিশোধ' : 'Approved Paid'}</span>
              <span className="font-mono tabular-nums">{formatTaka(application.paidAmount, lang)}</span>
            </div>
            <div className="flex justify-between font-bold text-rose-700 pt-2 border-t border-slate-200">
              <span>{lang === 'bn' ? 'বকেয়া পরিমাণ' : 'Remaining Due'}</span>
              <span className="font-mono tabular-nums">{formatTaka(application.remainingAmount, lang)}</span>
            </div>
          </div>

          {application.remainingAmount > 0 && application.status !== 'cancelled' && (
            <form onSubmit={submitPayment} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-bold text-[#0f2942] text-sm">
                {needsAdvance
                  ? lang === 'bn'
                    ? `অগ্রিম পেমেন্ট জমা দিন (${formatTaka(amountDueNow, lang)})`
                    : `Pay Advance (${formatTaka(amountDueNow, lang)})`
                  : lang === 'bn'
                  ? `বকেয়া পেমেন্ট জমা দিন (${formatTaka(amountDueNow, lang)})`
                  : `Pay Remaining Balance (${formatTaka(amountDueNow, lang)})`}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('bkash')}
                  className={`py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    method === 'bkash' ? 'border-pink-600 bg-pink-50 text-pink-800' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  bKash
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('rocket')}
                  className={`py-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    method === 'rocket' ? 'border-purple-600 bg-purple-50 text-purple-800' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  Rocket
                </button>
              </div>
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                {method === 'bkash'
                  ? lang === 'bn'
                    ? settings.bkashMerchantInstructionsBn
                    : settings.bkashMerchantInstructionsEn
                  : lang === 'bn'
                  ? settings.rocketMerchantInstructionsBn
                  : settings.rocketMerchantInstructionsEn}
              </p>
              <input
                type="text"
                required
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="Transaction ID (TrxID)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase min-h-[42px]"
              />
              <input
                type="tel"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder={lang === 'bn' ? 'প্রেরক মোবাইল নম্বর' : 'Sender number'}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono min-h-[42px]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer min-h-[44px]"
              >
                {lang === 'bn' ? 'পেমেন্ট তথ্য জমা দিন' : 'Submit Payment Record'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function ProfileView({
  lang,
  user,
  onUpdated,
  onDeleted,
}: {
  lang: Lang;
  user: User;
  onUpdated: (user: User) => void;
  onDeleted: () => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ user: User }>('/api/customer/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, email }),
      });
      onUpdated(res.user);
      setMsg(lang === 'bn' ? 'প্রোফাইল সফলভাবে আপডেট হয়েছে।' : 'Profile updated successfully.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/customer/account', { method: 'DELETE' });
      onDeleted();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed');
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h1 className="text-xl font-bold text-[#0f2942]">
          {lang === 'bn' ? 'প্রোফাইল তথ্য' : 'Profile Settings'}
        </h1>
        {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{msg}</div>}
        {err && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">{err}</div>}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'bn' ? 'পূর্ণ নাম' : 'Full Name'}</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'bn' ? 'মোবাইল নম্বর (যাচাইকৃত)' : 'Mobile Number (Verified)'}</label>
          <input
            type="text"
            disabled
            value={user.phone}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-mono text-slate-500 min-h-[44px]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{lang === 'bn' ? 'ইমেইল' : 'Email'}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm min-h-[44px]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer min-h-[44px]"
        >
          {lang === 'bn' ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes'}
        </button>
      </form>

      <div className="bg-white border border-rose-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-bold text-rose-800">
          {lang === 'bn' ? 'তথ্য সুরক্ষা ও অ্যাকাউন্ট মুছে ফেলা' : 'Data Deletion Controls'}
        </h2>
        <p className="text-xs text-slate-600">
          {lang === 'bn'
            ? 'আপনি চাইলে আপনার অ্যাকাউন্ট নিষ্ক্রিয় ও ব্যক্তিগত প্রোফাইল তথ্য মুছে ফেলতে পারবেন।'
            : 'You can deactivate your account and clear personal profile details at any time.'}
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
          >
            {lang === 'bn' ? 'অ্যাকাউন্ট মুছে ফেলুন' : 'Delete My Account'}
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'bn' ? 'হ্যাঁ, স্থায়ীভাবে নিষ্ক্রিয় করুন' : 'Confirm Deactivation'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-2 text-xs text-slate-600 cursor-pointer"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
