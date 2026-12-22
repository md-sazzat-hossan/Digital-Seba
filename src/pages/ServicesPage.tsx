import React, { useMemo, useState } from 'react';
import { Clock, Search } from 'lucide-react';
import type { DiscountConfig, Lang, ServiceCategory, ServiceItem, User } from '../types';
import { UI_TEXT, t } from '../i18n/translations';
import { calculateApplicationFees, formatTaka, toBengaliDigits } from '../utils/pricing';
import { ServiceIcon } from '../components/IconMap';

interface ServicesPageProps {
  lang: Lang;
  categories: ServiceCategory[];
  services: ServiceItem[];
  discount: DiscountConfig;
  user: User | null;
  navigate: (path: string) => void;
}

export function ServicesPage({
  lang,
  categories,
  services,
  discount,
  user,
  navigate,
}: ServicesPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');

  const userUsedDiscount = Boolean(user?.firstOrderDiscountUsed);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = services.filter((s) => {
      if (selectedCategory !== 'all' && s.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.nameBn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descriptionBn.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.regularFee - b.regularFee);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.regularFee - a.regularFee);
    return list;
  }, [services, selectedCategory, query, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0f2942] tracking-tight">
          {lang === 'bn' ? 'সেবাসমূহের তালিকা' : 'Digital Services Directory'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
          {lang === 'bn'
            ? 'সকল বিভাগ থেকে আপনার প্রয়োজনীয় অনলাইন আবেদন সহায়তা খুঁজে নিন। নতুন গ্রাহকদের জন্য প্রথম যোগ্য সেবায় ৫০% ছাড় প্রযোজ্য।'
            : 'Browse all assisted online services across Bangladesh. Eligible first-time customers receive 50% off their first order.'}
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(UI_TEXT.services.searchPlaceholder, lang)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc')}
          aria-label={lang === 'bn' ? 'সাজানোর ক্রম' : 'Sort services'}
          className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 min-h-[44px]"
        >
          <option value="default">{lang === 'bn' ? 'বিভাগ অনুযায়ী' : 'Default Order'}</option>
          <option value="price_asc">{lang === 'bn' ? 'কম ফি থেকে বেশি' : 'Price: Low to High'}</option>
          <option value="price_desc">{lang === 'bn' ? 'বেশি ফি থেকে কম' : 'Price: High to Low'}</option>
        </select>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            selectedCategory === 'all'
              ? 'bg-[#0f2942] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {t(UI_TEXT.services.allCategories, lang)} ({lang === 'bn' ? toBengaliDigits(services.length) : services.length})
        </button>
        {categories.map((cat) => {
          const count = services.filter((s) => s.categoryId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                selectedCategory === cat.id
                  ? 'bg-[#0f2942] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {lang === 'bn' ? cat.nameBn : cat.nameEn} ({lang === 'bn' ? toBengaliDigits(count) : count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-slate-300 rounded-xl">
          <p className="text-slate-600 mb-4">{t(UI_TEXT.services.noResults, lang)}</p>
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
          {filtered.map((service) => {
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
                  <div>
                    <div className="text-xs text-slate-500">
                      {lang === 'bn' ? cat?.nameBn : cat?.nameEn}
                    </div>
                    <h2 className="text-base font-bold text-[#0f2942] leading-snug">
                      {lang === 'bn' ? service.nameBn : service.nameEn}
                    </h2>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">
                  {lang === 'bn' ? service.descriptionBn : service.descriptionEn}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 pb-4 mb-4 border-b border-slate-100">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'bn' ? service.processingTimeBn : service.processingTimeEn}</span>
                  {fee.discountEligible && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-medium">
                        {lang === 'bn'
                          ? `${toBengaliDigits(fee.discountPercent)}% ছাড় প্রযোজ্য`
                          : `${fee.discountPercent}% off`}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/services/${service.slug}`)}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer whitespace-nowrap min-h-[38px]"
                    >
                      {t(UI_TEXT.services.viewDetails, lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/customer/apply/${service.slug}`)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 cursor-pointer whitespace-nowrap min-h-[38px]"
                    >
                      {t(UI_TEXT.nav.applyNow, lang)}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
