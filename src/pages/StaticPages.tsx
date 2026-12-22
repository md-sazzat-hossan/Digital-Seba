import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import type { Lang, PortalSettings } from '../types';
import { apiRequest } from '../utils/api';
import { assetUrl } from '../utils/assetUrl';

interface StaticProps {
  lang: Lang;
  settings: Partial<PortalSettings>;
  navigate: (path: string) => void;
}

export function AboutPage({ lang, navigate }: StaticProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0f2942] tracking-tight">
            {lang === 'bn' ? 'ডিজিটাল সেবা পোর্টাল সম্পর্কে' : 'About Digital Service Portal'}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {lang === 'bn'
              ? 'ডিজিটাল সেবা পোর্টাল বাংলাদেশের নাগরিকদের দৈনন্দিন অনলাইন আবেদন প্রক্রিয়া সহজ, নির্ভুল ও ঝামেলামুক্ত করার লক্ষ্যে পরিচালিত একটি স্বাধীন বেসরকারি সহায়তা প্ল্যাটফর্ম। শিক্ষা ভর্তি, এনআইডি সংশোধন, জন্ম নিবন্ধন, স্থানীয় সরকার সনদ ও চাকরির আবেদনে আমরা অভিজ্ঞ অপারেটরদের মাধ্যমে নির্দেশনা ও ফর্ম প্রস্তুতি সহায়তা প্রদান করি।'
              : 'Digital Service Portal is an independent private assistance platform helping residents of Bangladesh complete essential online applications accurately—from admissions and NID corrections to birth registration, trade licenses, and professional CVs.'}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed bg-slate-100 border border-slate-200 rounded-xl p-4">
            {lang === 'bn'
              ? 'স্বচ্ছতা ও আইনগত ঘোষণা: এটি কোনো সরকারি প্রতিষ্ঠান বা সরকারি ওয়েবসাইট নয়। আমরা কখনোই গ্রাহকের সরকারি ওয়েবসাইটের পাসওয়ার্ড বা ওটিপি সংগ্রহ করি না এবং কোনো সরকারি অনুমোদন বা সনদের নিশ্চয়তা দিই না।'
              : 'Independence & Legal Notice: This is not an official government website. We never request government portal passwords or OTPs, and we do not guarantee approval of any government application or certificate.'}
          </p>
        </div>
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
          <img
            src={assetUrl('/src/assets/images/service_local_office_1797916038280.jpg')}
            alt={lang === 'bn' ? 'আধুনিক সেবা সহায়তা কেন্দ্র' : 'Modern service assistance reception'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-[#0f2942]">
            {lang === 'bn' ? 'স্বচ্ছ মূল্য ও ছাড়' : 'Transparent Fees'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {lang === 'bn'
              ? 'প্রতিটি সেবার নির্ধারিত ফি ও অগ্রিম ৳২০ চার্জ স্পষ্টভাবে প্রদর্শিত হয়। নতুন গ্রাহকদের জন্য প্রথম অর্ডারে ৫০% ছাড়।'
              : 'Every service shows the exact regular fee, first-order 50% discount if eligible, ৳20 advance, and remaining balance.'}
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-[#0f2942]">
            {lang === 'bn' ? 'নথি সুরক্ষা ও গোপনীয়তা' : 'Document Security'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {lang === 'bn'
              ? 'আপলোডকৃত কাগজপত্র কেবল অনুমোদিত অ্যাডমিন ও সংশ্লিষ্ট গ্রাহক দেখতে পারেন। ন্যূনতম প্রয়োজনীয় তথ্যই সংগ্রহ করা হয়।'
              : 'Uploaded files are isolated behind authenticated routes accessible only to the owning customer and authorized admins.'}
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-[#0f2942]">
            {lang === 'bn' ? 'SMS ভিত্তিক আপডেট' : 'SMS Notifications'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {lang === 'bn'
              ? 'আবেদন গ্রহণ, পেমেন্ট অনুমোদন, অতিরিক্ত তথ্যের চাহিদা এবং কাজ সম্পন্ন হলে তাৎক্ষণিক SMS নোটিফিকেশন।'
              : 'Automated SMS updates keep customers informed on submission, payment verification, info requests, and completion.'}
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="px-6 py-3 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer min-h-[44px]"
        >
          {lang === 'bn' ? 'সেবাসমূহ দেখুন' : 'Browse Services'}
        </button>
      </div>
    </div>
  );
}

export function ContactPage({ lang, settings }: StaticProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (import.meta.env.VITE_STATIC_MODE === 'true') {
      setError(
        lang === 'bn'
          ? 'এটি GitHub Pages স্ট্যাটিক প্রিভিউ—ফর্ম পাঠাতে লাইভ ব্যাকএন্ড (Node.js বা PHP/MySQL) প্রয়োজন।'
          : 'This is a static GitHub Pages preview. Sending messages requires a live Node.js or PHP/MySQL backend.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      setSuccess(res.message);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error sending message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-[#0f2942] tracking-tight mb-2">
        {lang === 'bn' ? 'আমাদের সাথে যোগাযোগ' : 'Contact Support'}
      </h1>
      <p className="text-sm sm:text-base text-slate-600 mb-8">
        {lang === 'bn'
          ? 'আবেদন বা পেমেন্ট সংক্রান্ত যেকোনো প্রশ্নে আমাদের সাথে যোগাযোগ করুন।'
          : 'Reach out with questions about applications, documents, or payments.'}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 h-fit">
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-blue-700 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">{lang === 'bn' ? 'সাপোর্ট ফোন' : 'Support Phone'}</div>
              <div className="font-mono font-semibold text-[#0f2942]">{settings.supportPhone || '01700-000000'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-blue-700 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">{lang === 'bn' ? 'ইমেইল' : 'Email'}</div>
              <div className="font-medium text-[#0f2942]">{settings.supportEmail || 'support@digitalseba.bd'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-blue-700 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">{lang === 'bn' ? 'অফিসের ঠিকানা' : 'Office Address'}</div>
              <div className="text-sm text-slate-700">
                {lang === 'bn' ? settings.officeAddressBn : settings.officeAddressEn}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-blue-700 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">{lang === 'bn' ? 'কার্যসময়' : 'Office Hours'}</div>
              <div className="text-sm text-slate-700">
                {lang === 'bn' ? settings.officeHoursBn : settings.officeHoursEn}
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4"
        >
          {success && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'আপনার নাম *' : 'Full Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {lang === 'bn' ? 'বিষয়' : 'Subject'}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'bn' ? 'বার্তা *' : 'Message *'}
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer min-h-[44px]"
          >
            {submitting
              ? lang === 'bn'
                ? 'পাঠানো হচ্ছে...'
                : 'Sending...'
              : lang === 'bn'
              ? 'বার্তা পাঠান'
              : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage({ lang }: { lang: Lang }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-7 h-7 text-emerald-700" aria-hidden="true" />
        <h1 className="text-3xl font-bold text-[#0f2942] tracking-tight">
          {lang === 'bn' ? 'গোপনীয়তা নীতি (Privacy Policy)' : 'Privacy Policy'}
        </h1>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '১. ন্যূনতম তথ্য সংগ্রহ' : '1. Data Minimization'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'আমরা কেবল নির্বাচিত সেবা প্রক্রিয়াকরণের জন্য প্রয়োজনীয় ন্যূনতম তথ্য (নাম, মোবাইল নম্বর এবং প্রয়োজনীয় কাগজপত্র) সংগ্রহ করি। আমরা কখনোই কোনো সরকারি ওয়েবসাইটের পাসওয়ার্ড, পিন বা ওটিপি সংগ্রহ করি না।'
              : 'We collect only the minimum information required to process your selected service. We never request or store government portal passwords, PINs, or OTPs.'}
          </p>
        </section>
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '২. নথিপত্র সংরক্ষণ ও নিরাপত্তা' : '2. Document Storage & Security'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'আপলোডকৃত JPG, PNG এবং PDF ফাইলগুলো সুরক্ষিত স্টোরেজে সংরক্ষিত থাকে এবং কেবল অনুমোদিত অ্যাডমিন ও সংশ্লিষ্ট গ্রাহকের লগইন সেশনের মাধ্যমেই দেখা যায়।'
              : 'Uploaded JPG, PNG, and PDF files are stored outside the public web root and accessible only via authenticated requests by the owning customer or authorized admin.'}
          </p>
        </section>
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '৩. তথ্য মুছে ফেলার অধিকার' : '3. Data Retention & Deletion'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'যেকোনো গ্রাহক প্রোফাইল সেটিংস থেকে যেকোনো সময় অ্যাকাউন্ট নিষ্ক্রিয় ও ব্যক্তিগত তথ্য মুছে ফেলার অনুরোধ করতে পারবেন।'
              : 'Customers may deactivate their account and delete personal profile data directly from their Profile settings at any time.'}
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage({ lang }: { lang: Lang }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-[#0f2942] tracking-tight">
        {lang === 'bn' ? 'শর্তাবলী (Terms & Conditions)' : 'Terms & Conditions'}
      </h1>
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '১. স্বাধীন বেসরকারি সেবা' : '1. Independent Service Disclaimer'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'ডিজিটাল সেবা পোর্টাল কোনো সরকারি ওয়েবসাইট নয়। আমরা কেবল বৈধ ও অনুমোদিত আবেদন প্রস্তুতি সহায়তা প্রদান করি এবং কোনো সরকারি সনদ বা আবেদনের অনুমোদনের নিশ্চয়তা দিই না।'
              : 'Digital Service Portal is an independent private assistance service and not a government agency. We provide form preparation support only and cannot guarantee approval of government applications.'}
          </p>
        </section>
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '২. প্রথম অর্ডার ৫০% ছাড়ের নিয়ম' : '2. First-Order Discount Policy'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'প্রতিটি যাচাইকৃত গ্রাহক কেবল একবারই প্রথম যোগ্য অর্ডারে ৫০% ছাড় পাবেন। কোনো ছাড়কৃত অর্ডার বাতিল করলে ছাড় পুনরায় ব্যবহার করা যাবে না।'
              : 'Each verified customer may claim the 50% first-order discount strictly once on an eligible service. Cancelling a discounted order does not restore eligibility.'}
          </p>
        </section>
        <section>
          <h2 className="text-base font-bold text-[#0f2942] mb-1.5">
            {lang === 'bn' ? '৩. পেমেন্ট ও যাচাইকরণ' : '3. Payments & Verification'}
          </h2>
          <p>
            {lang === 'bn'
              ? 'নতুন আবেদনের জন্য ৳২০ অগ্রিম ফি bKash বা Rocket-এর মাধ্যমে প্রদান করতে হবে। Transaction ID জমা দিলেই পেমেন্ট নিশ্চিত বলে গণ্য হবে না — অ্যাডমিন যাচাইয়ের পর আবেদন প্রক্রিয়াধীন হবে।'
              : 'New applications require a ৳20 advance fee via bKash or Rocket. Orders are confirmed only after transaction verification; submitting a Transaction ID alone does not confirm payment.'}
          </p>
        </section>
      </div>
    </div>
  );
}
