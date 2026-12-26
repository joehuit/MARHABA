"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Mail, MapPin, ShieldCheck } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { FadeUp } from "@/components/MotionPrimitives";
import { useLocale } from "@/i18n/LocaleContext";
import { MARKETING_COPY } from "@/i18n/marketing";
import { apiRequest } from "@/lib/api";

function ContactFormInner() {
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const c = t.contact;
  const f = MARKETING_COPY[locale].inquiryForm;

  const [interestType, setInterestType] = useState("demo");
  const [packageName, setPackageName] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);

  useEffect(() => {
    const topic = searchParams.get("topic");
    const pkg = searchParams.get("package");
    if (topic && ["demo", "pos-setup", "online-store", "sales"].includes(topic)) {
      setInterestType(topic);
    }
    if (pkg) {
      setPackageName(pkg);
      if (!topic) setInterestType("pos-setup");
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ id: string; status: string; reference_code: string }>(
        "/public/inquiries",
        {
          method: "POST",
          token: null,
          body: {
            full_name: fullName,
            email,
            phone: phone || null,
            business_name: businessName || null,
            interest_type: interestType,
            package_name: packageName || null,
            message,
            locale,
          },
        }
      );
      setReferenceCode(res.reference_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : f.errorFallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <FadeUp>
        <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">{c.badge}</span>
        <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#0B1528]">{c.title}</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">{c.subtitle}</p>
      </FadeUp>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 sm:gap-8">
        <div className="md:col-span-2 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-sm shadow-sm">
            <div className="flex items-center gap-2.5 font-semibold text-[#0B1528]">
              <MapPin className="w-4 h-4 text-[#234292] shrink-0" /> {c.marketLabel}
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Mail className="w-4 h-4 text-[#234292] shrink-0" />
              <span className="ltr-isolate">kontakt@marhaba-demo.de</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B1528] text-slate-200 p-5 text-xs leading-relaxed flex gap-3">
            <ShieldCheck className="w-5 h-5 text-[#38CAC8] shrink-0 mt-0.5" />
            <span>{f.liveSavedNote}</span>
          </div>
        </div>

        <div className="md:col-span-3 rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
          {referenceCode ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-[#0B1528]">{c.sentTitle}</h2>
              <p className="text-sm text-slate-600">{c.sentDesc}</p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-xs font-mono font-semibold text-[#0B1528] ltr-isolate">
                {f.refPrefix}: {referenceCode}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{f.topicLabel}</label>
                <select
                  value={interestType}
                  onChange={(e) => setInterestType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm min-h-[44px]"
                >
                  {f.topics.map((tp) => (
                    <option key={tp.value} value={tp.value}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              </div>

              {(interestType === "pos-setup" || packageName) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{f.packageLabel}</label>
                  <input
                    value={packageName}
                    onChange={(e) => setPackageName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
                    placeholder={f.packagePlaceholder}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{c.nameLabel}</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
                    placeholder={c.namePlaceholder}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{f.businessLabel}</label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
                    placeholder={f.businessPlaceholder}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{c.emailLabel}</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] ltr-isolate"
                    placeholder={c.emailPlaceholder}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{f.phoneLabel}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] ltr-isolate"
                    placeholder={f.phonePlaceholder}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{c.msgLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  placeholder={c.msgPlaceholder}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
              >
                {submitting ? f.submitting : c.submitBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ContactPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">...</div>}>
        <ContactFormInner />
      </Suspense>
    </PublicShell>
  );
}
