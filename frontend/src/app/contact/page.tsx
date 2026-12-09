"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MapPin, ShieldAlert } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { FadeUp } from "@/components/MotionPrimitives";
import { useLocale } from "@/i18n/LocaleContext";

export default function ContactPage() {
  const { t } = useLocale();
  const c = t.contact;
  const [sent, setSent] = useState(false);

  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <FadeUp>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">{c.badge}</span>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-[#0B1528]">{c.title}</h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">{c.subtitle}</p>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 sm:gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-sm">
              <div className="flex items-center gap-2.5 font-semibold text-[#0B1528]">
                <MapPin className="w-4 h-4 text-[#234292] shrink-0" /> {c.marketLabel}
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="w-4 h-4 text-[#234292] shrink-0" />
                <span className="ltr-isolate">kontakt@marhaba-demo.de</span>
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{c.localNotice}</span>
            </div>
          </div>

          <div className="md:col-span-3 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
            {sent ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="text-lg font-bold text-[#0B1528]">{c.sentTitle}</h2>
                <p className="text-sm text-slate-600">{c.sentDesc}</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{c.nameLabel}</label>
                  <input required className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]" placeholder={c.namePlaceholder} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{c.emailLabel}</label>
                  <input required type="email" className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] ltr-isolate" placeholder={c.emailPlaceholder} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{c.msgLabel}</label>
                  <textarea required rows={4} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder={c.msgPlaceholder} />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] text-white text-sm font-semibold transition-colors min-h-[44px]"
                >
                  {c.submitBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
