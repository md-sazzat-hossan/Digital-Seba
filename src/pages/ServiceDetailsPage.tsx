import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, FileText, ShieldCheck } from 'lucide-react';
import type { DiscountConfig, Lang, ServiceCategory, ServiceItem, User } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { calculateApplicationFees, formatTaka, toBengaliDigits } from '../utils/pricing';
import { ServiceIcon } from '../components/IconMap';

interface ServiceDetailsPageProps {
  lang: Lang;
  service: ServiceItem | undefined;
  categories: ServiceCategory[];
  discount: DiscountConfig;
  user: User | null;
  navigate: (path: string) => void;
}

export function ServiceDetailsPage({
  lang,
  service,
  categories,
  discount,
  user,
  navigate,
}: ServiceDetailsPageProps) {
  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0f2942] mb-3">
          {lang === 'bn' ? 'সেবাটি পাওয়া যায়নি' : 'Service not found'}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="px-5 py-2.5 rounded-lg bg-[#0f2942] text-white text-sm font-semibold cursor-pointer"
        >
          {lang === 'bn' ? 'সকল সেবায় ফিরে যান' : 'Back to Services'}
        </button>
      </div>
    );
  }

  const category = categories.find((c) => c.id === service.categoryId);
  const fee = calculateApplicationFees({
    regularFee: service.regularFee,
    serviceDiscountEligible: service.discountEligible,
    globalDiscountActive: discount.isActive,
    globalDiscountPercent: discount.percent,
    userHasUsedDiscount: Boolean(user?.firstOrderDiscountUsed),
    advanceAmount: discount.advanceAmount,
  });

  const docs = lang === 'bn' ? service.requiredDocsBn : service.requiredDocsEn;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => navigate('/services')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0f2942] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{lang === 'bn' ? 'সব সেবায় ফিরে যান' : 'Back to all services'}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <ServiceIcon name={service.icon} className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs sm:text-sm text-slate-500">
                  {lang === 'bn' ? category?.nameBn : category?.nameEn}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0f2942] tracking-tight mt-0.5">
                  {lang === 'bn' ? service.nameBn : service.nameEn}
                </h1>
              </div>
            </div>

            <p className="text-base text-slate-700 leading-relaxed mb-6">
              {lang === 'bn' ? service.descriptionBn : service.descriptionEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">{t(UI_TEXT.services.processingTime, lang)}</div>
                  <div className="font-semibold text-[#0f2942]">
                    {lang === 'bn' ? service.processingTimeBn : service.processingTimeEn}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">{lang === 'bn' ? 'সমর্থিত ফাইল' : 'Accepted Files'}</div>
                  <div className="font-semibold text-[#0f2942]">JPG, PNG, PDF (Max 5 MB)</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#0f2942] mb-3">
                {t(UI_TEXT.services.requiredDocs, lang)}
              </h2>
              <ul className="space-y-2.5">
                {docs.map((doc, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h2 className="text-lg font-bold text-[#0f2942] mb-2">
                {t(UI_TEXT.services.requiredInfo, lang)}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {lang === 'bn' ? service.requiredInfoBn : service.requiredInfoEn}
              </p>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h2 className="text-lg font-bold text-[#0f2942] mb-3">
                {lang === 'bn' ? 'আবেদন ফর্মের তথ্যসমূহ' : 'Form Fields You Will Complete'}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-600">
                {service.formFields.map((f) => (
                  <li key={f.id} className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
                    {lang === 'bn' ? f.labelBn : f.labelEn}
                    {f.required ? ' *' : ''}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 flex items-start gap-3 text-xs sm:text-sm text-slate-600">
            <ShieldCheck className="w-5 h-5 text-[#0f2942] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {lang === 'bn'
                ? 'নিরাপত্তা নির্দেশনা: আমরা কখনোই সরকারি ওয়েবসাইটের পাসওয়ার্ড বা ওটিপি চাই না। এটি একটি স্বাধীন বেসরকারি সহায়তা সেবা; কোনো সরকারি অনুমোদনের নিশ্চয়তা আমরা দিই না।'
                : 'Privacy Notice: We never collect government portal passwords or OTPs. This is an independent private assistance service and does not guarantee approval of government applications.'}
            </p>
          </div>
        </div>

        {/* Sticky Fee Summary Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-[#0f2942] pb-3 border-b border-slate-200">
            {lang === 'bn' ? 'সেবা ফি বিবরণী' : 'Fee Summary'}
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">{t(UI_TEXT.discount.originalFee, lang)}</span>
              <span className="font-mono tabular-nums font-medium">{formatTaka(fee.originalFee, lang)}</span>
            </div>
            {fee.discountEligible ? (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>
                  {t(UI_TEXT.discount.discountLabel, lang)} ({lang === 'bn' ? `${toBengaliDigits(fee.discountPercent)}%` : `${fee.discountPercent}%`})
                </span>
                <span className="font-mono tabular-nums">-{formatTaka(fee.discountAmount, lang)}</span>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                {user?.firstOrderDiscountUsed
                  ? lang === 'bn'
                    ? 'আপনি ইতিমধ্যে প্রথম অর্ডার ছাড় ব্যবহার করেছেন।'
                    : 'Your first-order discount has already been used.'
                  : !service.discountEligible
                  ? lang === 'bn'
                    ? 'এই সেবাটি ছাড়ের আওতাভুক্ত নয়।'
                    : 'This service is excluded from first-order discounts.'
                  : null}
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-[#0f2942]">
              <span>{t(UI_TEXT.discount.finalFee, lang)}</span>
              <span className="font-mono tabular-nums">{formatTaka(fee.finalFee, lang)}</span>
            </div>
            <div className="flex justify-between text-blue-700 font-medium">
              <span>{t(UI_TEXT.discount.advanceFee, lang)}</span>
              <span className="font-mono tabular-nums">{formatTaka(fee.advanceRequired, lang)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t(UI_TEXT.discount.remainingFee, lang)}</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatTaka(fee.remainingAfterAdvance, lang)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/customer/apply/${service.slug}`)}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
          >
            <span>{t(UI_TEXT.services.applyService, lang)}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <p className="text-xs text-slate-500 text-center">
            {lang === 'bn'
              ? 'পেমেন্ট মাধ্যম: bKash ও Rocket (যাচাইকৃত)'
              : 'Accepted payments: bKash & Rocket'}
          </p>
        </aside>
      </div>
    </div>
  );
}
