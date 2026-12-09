"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Globe,
  Layers,
  Lock,
  Monitor,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { FadeUp, StaggerCard, StaggerGrid } from "@/components/MotionPrimitives";
import { useLocale } from "@/i18n/LocaleContext";

const ECO_ICONS = [Monitor, ShoppingBag, Layers, Cloud, Lock, ShieldCheck];

export default function HomePage() {
  const reduced = useReducedMotion();
  const { t } = useLocale();
  const h = t.home;

  return (
    <PublicShell>
      {/* HERO SECTION */}
      <section className="marhaba-hero-grid text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#38CAC8]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{h.heroBadge}</span>
              </motion.div>

              <motion.h1
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.12]"
              >
                {h.heroTitleBefore}{" "}
                <span className="text-[#38CAC8]">{h.heroTitleHighlight}</span>{" "}
                {h.heroTitleAfter}
              </motion.h1>

              <motion.p
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
              >
                {h.heroDesc1}{" "}
                <strong className="text-white font-semibold">MARHABA POS</strong>{" "}
                {h.heroDesc2}{" "}
                <strong className="text-white font-semibold">MARHABA CLOUD</strong>{" "}
                {h.heroDesc3}
              </motion.p>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1"
              >
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#38CAC8] text-[#0B1528] font-semibold text-sm hover:bg-[#2eb8b6] transition-all shadow-lg shadow-[#38CAC8]/20"
                >
                  {h.ctaStart}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  href="/s/berliner-kaffee"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 text-white font-medium text-sm border border-white/20 hover:bg-white/15 transition-all"
                >
                  <ShoppingBag className="w-4 h-4 text-[#38CAC8]" />
                  {h.ctaDemo}
                </Link>
              </motion.div>

              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/10 max-w-lg text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>{h.pillOffline}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>{h.pillRls}</span>
                </div>
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>{h.pillVat}</span>
                </div>
              </div>
            </div>

            {/* ANIMATED ECOSYSTEM VISUAL MOCKUP */}
            <div className="lg:col-span-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, scale: 0.97, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="relative rounded-2xl border border-white/15 bg-[#0D1A35]/90 p-4 sm:p-6 shadow-2xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ms-1 text-xs text-slate-400 font-mono">{h.mockHeader}</span>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                    {h.mockBadge}
                  </span>
                </div>

                <div className="mt-4 sm:mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 sm:p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#234292]/60 flex items-center justify-center text-[#38CAC8]">
                      <Monitor className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA POS</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{h.mockPosDesc}</p>
                    <div className="text-[11px] font-mono text-[#38CAC8]">{h.mockPosTag}</div>
                  </div>

                  <div className="rounded-xl bg-[#234292]/35 border border-[#38CAC8]/35 p-3.5 sm:p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#38CAC8]/20 flex items-center justify-center text-[#38CAC8]">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA CLOUD</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{h.mockCloudDesc}</p>
                    <div className="text-[11px] font-mono text-white ltr-isolate">{h.mockCloudTag}</div>
                  </div>

                  <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 sm:p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#234292]/60 flex items-center justify-center text-[#38CAC8]">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA STORE</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{h.mockStoreDesc}</p>
                    <div className="text-[11px] font-mono text-[#38CAC8]">{h.mockStoreTag}</div>
                  </div>
                </div>

                <div className="mt-4 sm:mt-5 rounded-xl bg-[#091224] border border-white/10 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-3 gap-2">
                    <span>{h.mockFlowTitle}</span>
                    <span className="font-mono text-[#38CAC8] ltr-isolate">EUR · de-DE</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
                    {h.flowSteps.map((s) => (
                      <div key={s.step} className="rounded-lg bg-white/5 border border-white/10 p-2">
                        <div className="font-semibold text-white">{s.step}</div>
                        <div className="text-slate-400 mt-0.5">{s.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ECOSYSTEM CARDS */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <FadeUp className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">
            {h.ecoBadge}
          </span>
          <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
            {h.ecoTitle}
          </h2>
          <p className="mt-3 text-slate-600 leading-relaxed">{h.ecoSubtitle}</p>
        </FadeUp>

        <StaggerGrid className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {h.ecoCards.map((card, i) => {
            const Icon = ECO_ICONS[i % ECO_ICONS.length];
            return (
              <StaggerCard
                key={card.href}
                className="group rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-sm hover:shadow-md hover:border-[#234292]/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#101E3F] text-[#38CAC8] flex items-center justify-center mb-4 sm:mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1528]">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
                <Link
                  href={card.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#234292] group-hover:gap-2.5 transition-all"
                >
                  {t.common.learnMore} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              </StaggerCard>
            );
          })}
        </StaggerGrid>
      </section>

      {/* SECURITY & RELIABILITY BAND */}
      <section className="bg-white border-y border-slate-200 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          <FadeUp className="space-y-4 sm:space-y-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">
              {h.secBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1528]">
              {h.secTitle}
            </h2>
            <p className="text-slate-600 leading-relaxed">{h.secSubtitle}</p>
            <ul className="space-y-3 pt-2 text-sm text-slate-700">
              {h.secBullets.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#234292] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </FadeUp>

          <FadeUp delay={0.1} className="rounded-2xl bg-[#0B1528] text-white p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="text-xs font-mono uppercase tracking-wider text-[#38CAC8]">
              {h.localCardBadge}
            </div>
            <h3 className="text-xl font-bold">{h.localCardTitle}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{h.localCardDesc}</p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                href="/s/berliner-kaffee"
                className="px-5 py-2.5 rounded-xl bg-[#38CAC8] text-[#0B1528] text-sm font-semibold text-center hover:bg-[#2eb8b6] transition-colors"
              >
                {h.localCardDemoBtn}
              </Link>
              <Link
                href="/app"
                className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-medium text-center hover:bg-white/15 transition-colors"
              >
                {h.localCardDashBtn}
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>
    </PublicShell>
  );
}
