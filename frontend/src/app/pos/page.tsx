"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Monitor } from "lucide-react";
import { InfoPageTemplate } from "@/components/InfoPageTemplate";
import { useLocale } from "@/i18n/LocaleContext";
import { MARKETING_COPY } from "@/i18n/marketing";

export default function PosPage() {
  const { locale } = useLocale();
  const pos = MARKETING_COPY[locale].posSection;

  return (
    <InfoPageTemplate pageKey="pos">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#234292]">
            <Monitor className="w-4 h-4" />
            {pos.verifiedLabel}
          </div>
          <Link
            href="/contact?topic=demo"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#234292] text-white text-xs font-semibold hover:bg-[#1A3374]"
          >
            {pos.ctaDemo} <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#0B1528] p-3 border border-slate-800 shadow-lg space-y-2.5">
            <img
              src="/images/pos-overview-real.jpg"
              alt={pos.captionOverview}
              className="w-full rounded-xl bg-white"
            />
            <p className="text-xs text-slate-300 px-1 flex items-start gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#38CAC8] shrink-0 mt-0.5" />
              <span>{pos.captionOverview}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-[#0B1528] p-3 border border-slate-800 shadow-lg space-y-2.5">
            <img
              src="/images/pos-schnellkasse-real.jpg"
              alt={pos.captionQuickPos}
              className="w-full rounded-xl bg-white"
            />
            <p className="text-xs text-slate-300 px-1 flex items-start gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#38CAC8] shrink-0 mt-0.5" />
              <span>{pos.captionQuickPos}</span>
            </p>
          </div>
        </div>
      </section>
    </InfoPageTemplate>
  );
}
