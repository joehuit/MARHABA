"use client";

import { use } from "react";
import { AlertTriangle } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { useLocale } from "@/i18n/LocaleContext";

export default function LegalDocPage({
  params,
}: {
  params: Promise<{ doc: string }>;
}) {
  const { doc } = use(params);
  const { t } = useLocale();
  const info = t.legal.docs[doc] || {
    title: t.legal.fallbackTitle,
    summary: t.legal.fallbackSummary,
  };

  return (
    <PublicShell>
      <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 flex items-start gap-3 text-amber-950">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div className="text-sm leading-relaxed">
            <strong>{t.legal.warningBold}</strong> {t.legal.warningText}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1528]">{info.title}</h1>
          <p className="text-slate-600 leading-relaxed">{info.summary}</p>
        </div>
      </section>
    </PublicShell>
  );
}
