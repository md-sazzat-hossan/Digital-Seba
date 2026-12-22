import React, { useMemo, useState } from 'react';
import { ArrowRight, Globe, Search, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import type { DiscountConfig, Lang, ServiceCategory, ServiceItem, User } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { calculateApplicationFees, formatTaka, toBengaliDigits } from '../utils/pricing';
import { ServiceIcon } from '../components/IconMap';
import { assetUrl } from '../utils/assetUrl';

interface HomePageProps {
  lang: Lang;
  onToggleLang: () => void;
  categories: ServiceCategory[];
  services: ServiceItem[];
  discount: DiscountConfig;
  user: User | null;
  navigate: (path: string) => void;
}

const HERO_IMG = assetUrl('/src/assets/images/hero_digital_portal_1797916037837.jpg');
const EDU_IMG = assetUrl('/src/assets/images/service_education_desk_1797916037043.jpg');
const NID_IMG = assetUrl('/src/assets/images/service_nid_documents_1797916038113.jpg');
const LOCAL_IMG = assetUrl('/src/assets/images/service_local_office_1797916038280.jpg');

export function HomePage({
  lang,
  onToggleLang,
  categories,
  services,
  discount,
  user,
  navigate,
}: HomePageProps) {
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');

  const userUsedDiscount = Boolean(user?.firstOrderDiscountUsed);

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (selectedCategory !== 'all' && s.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.nameBn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descriptionBn.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [services, selectedCategory, query]);

  const sampleBreakdown = calculateApplicationFees({
    regularFee: 500,
    serviceDiscountEligible: true,
    globalDiscountActive: discount.isActive,
    globalDiscountPercent: discount.percent,
    userHasUsedDiscount: false,
    advanceAmount: discount.advanceAmount,
  });

  const featuredHighlights = [
    {
      title: lang === 'bn' ? 'শিক্ষা ও ভর্তি আবেদন' : 'Education & Admissions',
      desc:
        lang === 'bn'
          ? 'কলেজ, বিশ্ববিদ্যালয় ও পলিটেকনিক ভর্তি ফর্ম পূরণ ও পছন্দক্রম সাজানো।'
          : 'College, university, and polytechnic admission form preparation and preference ordering.',
      img: EDU_IMG,
      categoryId: 1,
      count: services.filter((s) => s.categoryId === 1).length,
    },
    {
      title: lang === 'bn' ? 'এনআইডি ও জন্ম নিবন্ধন' : 'NID & Birth Records',
      desc:
        lang === 'bn'
          ? 'নতুন নিবন্ধন, তথ্য সংশোধন, এলাকা স্থানান্তর ও যাচাইকরণ সহায়তা।'
          : 'New registration, information corrections, area transfers, and verification support.',
      img: NID_IMG,
      categoryId: 2,
      count: services.filter((s) => s.categoryId === 2 || s.categoryId === 3).length,
    },
    {
      title: lang === 'bn' ? 'স্থানীয় সরকার ও ব্যবসা' : 'Local Gov & Trade License',
      desc:
        lang === 'bn'
          ? 'নাগরিকত্ব সনদ, চারিত্রিক সনদ এবং ট্রেড লাইসেন্স আবেদন প্রস্তুতি।'
          : 'Citizenship certificates, character certificates, and trade license applications.',
      img: LOCAL_IMG,
      categoryId: 4,
      count: services.filter((s) => s.categoryId === 4).length,
    },
  ];

  return (
    <div>
      {/* Hero Section — Balanced 2-Column Split + Full-Width Summary Row Below */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-emerald-700">
                  {t(UI_TEXT.hero.kicker, lang)}
                </p>
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0f2942] border border-slate-200 rounded-md px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
                </button>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#0f2942] leading-[1.2]">
                {t(UI_TEXT.hero.title, lang)}
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {t(UI_TEXT.hero.subtitle, lang)}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <span>{t(UI_TEXT.hero.primaryCta, lang)}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/customer/dashboard' : '/register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-[#0f2942] text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <span>{user ? t(UI_TEXT.nav.dashboard, lang) : t(UI_TEXT.hero.secondaryCta, lang)}</span>
                </button>
              </div>

              <p className="text-xs text-slate-500 pt-2 flex items-start gap-2 max-w-xl">
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t(UI_TEXT.hero.disclaimerShort, lang)}</span>
              </p>
            </div>

            <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <img
                src={HERO_IMG}
                alt={
                  lang === 'bn'
                    ? 'ডিজিটাল সেবা পোর্টালের সহায়তা ডেস্ক'
                    : 'Digital Service Portal assistance desk in Dhaka'
                }
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Full-width 4-column summary strip directly below hero split */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-slate-200">
            <div>
              <div className="text-2xl font-bold text-[#0f2942] tabular-nums">
                {lang === 'bn' ? `${toBengaliDigits(services.length)}+` : `${services.length}+`}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                {lang === 'bn' ? 'সক্রিয় অনলাইন সেবা' : 'Active Digital Services'}
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                {discount.isActive
                  ? lang === 'bn'
                    ? `${toBengaliDigits(discount.percent)}%`
                    : `${discount.percent}%`
                  : lang === 'bn'
                  ? '০%'
                  : '0%'}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                {lang === 'bn' ? 'প্রথম অর্ডারে বিশেষ ছাড়' : 'First-Order Discount'}
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-700 tabular-nums">
                {formatTaka(discount.advanceAmount, lang)}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                {lang === 'bn' ? 'ন্যূনতম অগ্রিম পেমেন্ট' : 'Advance Service Fee'}
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#0f2942]">
                bKash · Rocket
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                {lang === 'bn' ? 'মার্চেন্ট যাচাইকৃত পেমেন্ট' : 'Verified Merchant Payments'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Visual Category Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0f2942] tracking-tight">
              {lang === 'bn' ? 'প্রধান সেবা বিভাগসমূহ' : 'Core Service Categories'}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              {lang === 'bn'
                ? 'প্রয়োজনীয় বিভাগ বেছে নিয়ে সরাসরি সেবার ফি ও কাগজপত্রের তালিকা দেখুন।'
                : 'Select a category to inspect fees, required documents, and estimated processing times.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>{lang === 'bn' ? 'সব সেবা দেখুন' : 'View All Services'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredHighlights.map((item) => (
            <button
              key={item.categoryId}
              type="button"
              onClick={() => {
                setSelectedCategory(item.categoryId);
                document.getElementById('service-catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-300 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                <img
                  src={item.img}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-slate-500 mb-1 tabular-nums">
                  {lang === 'bn'
                    ? `${toBengaliDigits(item.count)}টি সেবা`
                    : `${item.count} services`}
                </div>
                <h3 className="text-lg font-bold text-[#0f2942]">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed flex-1">
                  {item.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Searchable & Filterable Full Service Directory */}
      <section id="service-catalog" className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0f2942] tracking-tight">
                {lang === 'bn' ? 'সকল ডিজিটাল সেবা' : 'All Digital Services'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {lang === 'bn'
                  ? 'সেবা খুঁজে বিস্তারিত দেখুন এবং মাত্র ৳২০ অগ্রিম ফিতে আবেদন করুন।'
                  : 'Search services, review exact pricing, and start with a ৳20 advance fee.'}
              </p>
            </div>
            <div className="relative w-full lg:w-96">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(UI_TEXT.services.searchPlaceholder, lang)}
                aria-label={t(UI_TEXT.services.searchPlaceholder, lang)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 min-h-[44px]"
              />
            </div>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
                selectedCategory === 'all'
                  ? 'bg-[#0f2942] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t(UI_TEXT.services.allCategories, lang)}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
                  selectedCategory === cat.id
                    ? 'bg-[#0f2942] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {lang === 'bn' ? cat.nameBn : cat.nameEn}
              </button>
            ))}
          </div>

          {filteredServices.length === 0 ? (
            <div className="text-center py-14 border border-dashed border-slate-300 rounded-xl bg-slate-50">
              <p className="text-slate-600 text-sm mb-4">{t(UI_TEXT.services.noResults, lang)}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#0f2942] text-white text-sm font-medium cursor-pointer"
              >
                {t(UI_TEXT.services.clearFilters, lang)}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredServices.slice(0, 9).map((service) => {
                const cat = categories.find((c) => c.id === service.categoryId);
                const fee = calculateApplicationFees({
                  regularFee: service.regularFee,
                  serviceDiscountEligible: service.discountEligible,
                  globalDiscountActive: discount.isActive,
                  globalDiscountPercent: discount.percent,
                  userHasUsedDiscount: userUsedDiscount,
                  advanceAmount: discount.advanceAmount,
                });

                return (
                  <div
                    key={service.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                        <ServiceIcon name={service.icon} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500">
                          {lang === 'bn' ? cat?.nameBn : cat?.nameEn}
                        </div>
                        <h3 className="text-base font-bold text-[#0f2942] leading-snug">
                          {lang === 'bn' ? service.nameBn : service.nameEn}
                        </h3>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">
                      {lang === 'bn' ? service.descriptionBn : service.descriptionEn}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-4 pb-4 border-b border-slate-100">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lang === 'bn' ? service.processingTimeBn : service.processingTimeEn}</span>
                      {fee.discountEligible && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-medium">
                            {lang === 'bn'
                              ? `প্রথম অর্ডারে ${toBengaliDigits(fee.discountPercent)}% ছাড়`
                              : `${fee.discountPercent}% first-order discount`}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="tabular-nums">
                        {fee.discountEligible ? (
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-emerald-700 font-mono">
                              {formatTaka(fee.finalFee, lang)}
                            </span>
                            <span className="text-xs text-slate-400 line-through font-mono">
                              {formatTaka(fee.originalFee, lang)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-lg font-bold text-[#0f2942] font-mono">
                            {formatTaka(fee.finalFee, lang)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/services/${service.slug}`)}
                        className="px-4 py-2 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                      >
                        {t(UI_TEXT.services.viewDetails, lang)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredServices.length > 9 && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0f2942] text-white text-sm font-semibold hover:bg-[#163a5c] transition-colors cursor-pointer min-h-[44px]"
              >
                <span>
                  {lang === 'bn'
                    ? `আরও ${toBengaliDigits(filteredServices.length - 9)}টি সেবা দেখুন`
                    : `View all ${filteredServices.length} services`}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* First-Order 50% Discount Transparent Breakdown */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#0f2942] text-white rounded-2xl p-6 sm:p-10">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs sm:text-sm font-medium text-emerald-300">
              {lang === 'bn' ? 'স্বচ্ছ মূল্য নির্ধারণ' : 'Transparent Pricing Rule'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t(UI_TEXT.discount.bannerTitle, lang)}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {t(UI_TEXT.discount.bannerDesc, lang)}
            </p>
            <div className="pt-2 space-y-2 text-sm text-slate-200">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'একজন গ্রাহক কেবল একবারই প্রথম অর্ডার ছাড় ব্যবহার করতে পারবেন।'
                    : 'Strictly one first-order discount per verified customer account.'}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {lang === 'bn'
                    ? 'আবেদন বাতিল করলেও ছাড় পুনরায় ব্যবহার করা যাবে না — ডাটাবেজে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।'
                    : 'Cancelling a discounted order does not restore eligibility; usage is locked in the database.'}
                </span>
              </div>
            </div>
            <div className="pt-3">
              <button
                type="button"
                onClick={() => navigate(user ? '/services' : '/register')}
                className="px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                {user
                  ? lang === 'bn'
                    ? 'সেবা নির্বাচন করুন'
                    : 'Choose a Service'
                  : lang === 'bn'
                  ? 'এখনই নিবন্ধন করুন'
                  : 'Register Now'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white text-slate-900 rounded-xl p-6 space-y-3">
            <div className="text-sm font-bold text-[#0f2942] pb-3 border-b border-slate-200">
              {lang === 'bn' ? 'হিসাবের উদাহরণ (৳৫০০ সেবা)' : 'Example Breakdown (৳500 Service)'}
            </div>
            <div className="flex justify-between text-sm py-1">
              <span className="text-slate-600">{t(UI_TEXT.discount.originalFee, lang)}</span>
              <span className="font-mono tabular-nums font-medium">{formatTaka(sampleBreakdown.originalFee, lang)}</span>
            </div>
            <div className="flex justify-between text-sm py-1 text-emerald-700">
              <span>
                {t(UI_TEXT.discount.discountLabel, lang)} ({lang === 'bn' ? `${toBengaliDigits(sampleBreakdown.discountPercent)}%` : `${sampleBreakdown.discountPercent}%`})
              </span>
              <span className="font-mono tabular-nums font-semibold">-{formatTaka(sampleBreakdown.discountAmount, lang)}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-t border-slate-200 font-bold text-[#0f2942]">
              <span>{t(UI_TEXT.discount.finalFee, lang)}</span>
              <span className="font-mono tabular-nums">{formatTaka(sampleBreakdown.finalFee, lang)}</span>
            </div>
            <div className="flex justify-between text-sm py-1 text-blue-700">
              <span>{t(UI_TEXT.discount.advanceFee, lang)}</span>
              <span className="font-mono tabular-nums font-semibold">{formatTaka(sampleBreakdown.advanceRequired, lang)}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-slate-200 text-slate-700">
              <span>{t(UI_TEXT.discount.remainingFee, lang)}</span>
              <span className="font-mono tabular-nums font-semibold">{formatTaka(sampleBreakdown.remainingAfterAdvance, lang)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Simple 3-Step Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0f2942] tracking-tight mb-8">
          {lang === 'bn' ? 'আবেদন করার সহজ ৩টি ধাপ' : 'How It Works in 3 Steps'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 pt-8">
          <div className="space-y-2">
            <div className="text-sm font-mono font-semibold text-blue-700">01.</div>
            <h3 className="text-lg font-bold text-[#0f2942]">
              {lang === 'bn' ? 'সেবা নির্বাচন ও তথ্য আপলোড' : 'Select Service & Upload Documents'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'প্রয়োজনীয় সেবা বেছে নিয়ে নির্ধারিত ফর্ম পূরণ করুন এবং JPG, PNG বা PDF ফাইল নিরাপদে আপলোড করুন।'
                : 'Choose your service, fill out the dynamic form, and securely upload JPG, PNG, or PDF files.'}
            </p>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-mono font-semibold text-blue-700">02.</div>
            <h3 className="text-lg font-bold text-[#0f2942]">
              {lang === 'bn' ? '৳২০ অগ্রিম পেমেন্ট ও যাচাই' : '৳20 Advance & Verification'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'bKash বা Rocket-এ মাত্র ৳২০ অগ্রিম পেমেন্ট করে Transaction ID জমা দিন। যাচাই শেষে কাজ শুরু হবে।'
                : 'Pay ৳20 advance via bKash or Rocket and submit your TrxID. Work begins once verified.'}
            </p>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-mono font-semibold text-blue-700">03.</div>
            <h3 className="text-lg font-bold text-[#0f2942]">
              {lang === 'bn' ? 'SMS আপডেট ও সম্পন্ন ডেলিভারি' : 'SMS Updates & Completion'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'কাজ সম্পন্ন হলে আপনার মোবাইলে স্বয়ংক্রিয় SMS যাবে। ড্যাশবোর্ডে ঢুকে বাকি ফি পরিশোধ করুন।'
                : 'Receive automatic SMS notifications upon completion and settle the remaining fee online.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
