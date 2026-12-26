"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { TranslationDict } from "@/i18n/types";
import { PublicShell } from "./PublicShell";
import { FadeUp, StaggerCard, StaggerGrid } from "./MotionPrimitives";

export function InfoPageTemplate({
  pageKey,
  ctaHref = "/register",
  children,
}: {
  pageKey: keyof TranslationDict["pages"];
  ctaHref?: string;
  children?: React.ReactNode;
}) {
  const { t } = useLocale();
  const data = t.pages[pageKey];

  return (
    <PublicShell>
      <section className="marhaba-hero-grid text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-4">
          <FadeUp>
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#38CAC8]">
              {data.badge}
            </span>
            <h1 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              {data.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
              {data.subtitle}
            </p>
          </FadeUp>
        </div>
      </section>

      {children && <div className="pt-10 sm:pt-12">{children}</div>}

      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {data.sections.map((s) => (
            <StaggerCard
              key={s.title}
              className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3"
            >
              <h2 className="text-lg font-bold text-[#0B1528]">{s.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{s.description}</p>
              {s.bullets && (
                <ul className="space-y-2 pt-2 text-sm text-slate-700">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#234292] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </StaggerCard>
          ))}
        </StaggerGrid>

        <FadeUp className="mt-10 sm:mt-12 rounded-2xl bg-[#101E3F] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold">{t.common.readyLocalTitle}</h3>
            <p className="text-sm text-slate-300 mt-1">{t.common.readyLocalSubtitle}</p>
          </div>
          <Link
            href={ctaHref}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#38CAC8] text-[#0B1528] text-sm font-semibold hover:bg-[#2eb8b6] transition-colors shrink-0"
          >
            {data.ctaLabel} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </FadeUp>
      </section>
    </PublicShell>
  );
}
