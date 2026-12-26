"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Barcode,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  CreditCard,
  Expand,
  Globe,
  Layers,
  Monitor,
  PackageCheck,
  PlugZap,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  WifiOff,
  X,
} from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { FadeUp, StaggerCard, StaggerGrid } from "@/components/MotionPrimitives";
import { useLocale } from "@/i18n/LocaleContext";
import { MARKETING_COPY } from "@/i18n/marketing";

const PILLAR_ICONS = [Monitor, Cpu, ShoppingBag, Cloud];
const WORKFLOW_ICONS = [Barcode, Layers, CreditCard, Printer, PackageCheck];

export default function HomePage() {
  const reduced = useReducedMotion();
  const { locale } = useLocale();
  const m = MARKETING_COPY[locale];

  const [posTab, setPosTab] = useState<"overview" | "quick">("overview");
  const [zoomedImg, setZoomedImg] = useState<{ src: string; caption: string } | null>(null);

  const activePosImage =
    posTab === "overview" ? "/images/pos-overview-real.jpg" : "/images/pos-schnellkasse-real.jpg";
  const activePosCaption =
    posTab === "overview" ? m.posSection.captionOverview : m.posSection.captionQuickPos;

  return (
    <PublicShell>
      {/* =================================================================== */}
      {/* 1. COMMERCIAL RETAIL HERO                                           */}
      {/* =================================================================== */}
      <section className="marhaba-hero-grid text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-18 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT: COMMERCIAL VALUE PROPOSITION & 4 CTAs */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#38CAC8]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{m.hero.eyebrow}</span>
              </motion.div>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.06 }}
                className="space-y-3"
              >
                <p className="text-sm sm:text-base font-semibold tracking-wide text-[#38CAC8]">
                  {m.hero.slogan}
                </p>
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
                  {m.hero.title}
                </h1>
              </motion.div>

              <motion.p
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14 }}
                className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
              >
                {m.hero.subtitle}
              </motion.p>

              {/* 4 COMMERCIAL CTAs */}
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 max-w-xl"
              >
                <a
                  href="#marhaba-pos"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#38CAC8] text-[#0B1528] font-bold text-sm hover:bg-[#2eb8b6] transition-all shadow-lg shadow-[#38CAC8]/20"
                >
                  <Monitor className="w-4 h-4 shrink-0" />
                  <span>{m.hero.ctaPos}</span>
                </a>
                <a
                  href="#pos-hardware"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white text-[#0B1528] font-semibold text-sm hover:bg-slate-100 transition-all"
                >
                  <Cpu className="w-4 h-4 shrink-0 text-[#234292]" />
                  <span>{m.hero.ctaHardware}</span>
                </a>
                <a
                  href="#online-store"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 text-white font-medium text-sm border border-white/20 hover:bg-white/15 transition-all"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0 text-[#38CAC8]" />
                  <span>{m.hero.ctaStore}</span>
                </a>
                <Link
                  href="/contact?topic=demo"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#234292] text-white font-semibold text-sm border border-[#38CAC8]/30 hover:bg-[#1c3679] transition-all"
                >
                  <span>{m.hero.ctaDemo}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 rtl:rotate-180" />
                </Link>
              </motion.div>
            </div>

            {/* RIGHT: COMMERCIAL SUPERMARKET POS STATION PHOTO */}
            <div className="lg:col-span-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, scale: 0.97, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.14 }}
                className="relative"
              >
                <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-[#0D1A35]">
                  <img
                    src="/images/hero-supermarket-pos.jpg"
                    alt={m.hero.heroImageAlt}
                    className="w-full h-[280px] sm:h-[380px] lg:h-[430px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071122]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-4 start-4 end-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="rounded-2xl bg-[#0B1528]/90 backdrop-blur-md border border-white/15 px-4 py-3 space-y-0.5">
                      <div className="text-[11px] font-mono text-[#38CAC8] ltr-isolate">
                        {m.hero.floatingBadgeTop}
                      </div>
                      <div className="text-sm font-bold text-white flex items-center gap-1.5">
                        <WifiOff className="w-4 h-4 text-[#38CAC8] shrink-0" />
                        <span>{m.hero.floatingBadgeMain}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 ltr-isolate">
                        {m.hero.floatingBadgeSub}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* 4 ECOSYSTEM PILLARS BAR */}
          <div className="mt-10 sm:mt-14 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {m.hero.pillars.map((pillar, i) => {
              const Icon = PILLAR_ICONS[i % PILLAR_ICONS.length];
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3.5 flex items-center gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#234292]/60 text-[#38CAC8] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{pillar.title}</div>
                    <div className="text-xs text-slate-300 truncate">{pillar.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. MARHABA POS v2.0.0 — CORE RETAIL SOFTWARE (AUTHENTIC SCREENSHOTS)*/}
      {/* =================================================================== */}
      <section id="marhaba-pos" className="bg-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="mx-auto max-w-7xl space-y-12">
          <FadeUp className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#234292]">
              <Monitor className="w-4 h-4" />
              {m.posSection.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
              {m.posSection.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{m.posSection.subtitle}</p>
          </FadeUp>

          {/* REAL POS TOUCHSCREEN TERMINAL MOCKUP */}
          <FadeUp className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPosTab("overview")}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    posTab === "overview"
                      ? "bg-[#0B1528] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#0B1528]"
                  }`}
                >
                  {m.posSection.tabOverview}
                </button>
                <button
                  type="button"
                  onClick={() => setPosTab("quick")}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    posTab === "quick"
                      ? "bg-[#0B1528] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#0B1528]"
                  }`}
                >
                  {m.posSection.tabQuickPos}
                </button>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {m.posSection.verifiedLabel}
              </span>
            </div>

            {/* POS TERMINAL BEZEL FRAME */}
            <div className="mx-auto max-w-5xl">
              <div className="rounded-[24px] sm:rounded-[32px] bg-[#0B1528] p-2.5 sm:p-4 shadow-2xl border border-slate-800">
                <div className="flex items-center justify-between px-3 pb-2.5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="font-mono ltr-isolate">MARHABA Business Management &amp; POS — v2.0.0</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomedImg({ src: activePosImage, caption: activePosCaption })}
                    className="inline-flex items-center gap-1 text-[#38CAC8] hover:underline font-medium"
                  >
                    <Expand className="w-3.5 h-3.5" />
                    <span>{m.posSection.zoomHint}</span>
                  </button>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setZoomedImg({ src: activePosImage, caption: activePosCaption })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setZoomedImg({ src: activePosImage, caption: activePosCaption });
                    }
                  }}
                  className="rounded-xl sm:rounded-2xl overflow-hidden bg-white cursor-zoom-in border border-slate-700"
                >
                  <img
                    src={activePosImage}
                    alt={activePosCaption}
                    className="w-full h-auto block"
                  />
                </div>
              </div>
              {/* Subtle POS Terminal Stand */}
              <div className="mx-auto w-28 sm:w-36 h-4 bg-gradient-to-b from-slate-800 to-slate-700 rounded-b-xl" />
              <div className="mx-auto w-48 sm:w-64 h-2 bg-slate-300 rounded-full" />

              <p className="mt-3 text-center text-xs sm:text-sm text-slate-500 max-w-3xl mx-auto">
                {activePosCaption}
              </p>
            </div>
          </FadeUp>

          {/* DAILY CHECKOUT WORKFLOW */}
          <div className="space-y-6 pt-4">
            <h3 className="text-xl sm:text-2xl font-bold text-[#0B1528]">{m.posSection.workflowTitle}</h3>
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {m.posSection.workflowSteps.map((w, idx) => {
                const Icon = WORKFLOW_ICONS[idx % WORKFLOW_ICONS.length];
                return (
                  <StaggerCard
                    key={w.step}
                    className="rounded-2xl bg-[#F7F9FC] border border-slate-200 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#0B1528] text-[#38CAC8] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#234292] ltr-isolate">
                        {w.step}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-[#0B1528]">{w.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{w.desc}</p>
                  </StaggerCard>
                );
              })}
            </StaggerGrid>
          </div>

          {/* VERIFIED POS FEATURES GRID */}
          <div className="space-y-6 pt-2">
            <h3 className="text-xl sm:text-2xl font-bold text-[#0B1528]">{m.posSection.featuresTitle}</h3>
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {m.posSection.features.map((feat) => (
                <StaggerCard
                  key={feat.title}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-[#234292]/35 transition-colors space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#234292] shrink-0 mt-0.5" />
                    <h4 className="font-bold text-[#0B1528]">{feat.title}</h4>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </StaggerCard>
              ))}
            </StaggerGrid>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/contact?topic=demo"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] text-white text-sm font-semibold transition-colors"
              >
                {m.posSection.ctaDemo}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
              <Link
                href="/pos"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 text-[#0B1528] hover:bg-slate-50 text-sm font-semibold transition-colors"
              >
                {m.posSection.ctaDetails}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. COMPLETE POS HARDWARE SOLUTIONS — PLUG & PLAY                    */}
      {/* =================================================================== */}
      <section id="pos-hardware" className="bg-[#F4F7FB] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="mx-auto max-w-7xl space-y-10">
          <FadeUp className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#234292]">
              <Cpu className="w-4 h-4" />
              {m.hardwareSection.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
              {m.hardwareSection.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{m.hardwareSection.subtitle}</p>
          </FadeUp>

          {/* PLUG & PLAY CALLOUT */}
          <FadeUp className="rounded-2xl bg-[#0B1528] text-white p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center gap-4 shadow-lg">
            <div className="w-12 h-12 rounded-2xl bg-[#38CAC8]/15 border border-[#38CAC8]/30 text-[#38CAC8] flex items-center justify-center shrink-0">
              <PlugZap className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold">{m.hardwareSection.plugPlayTitle}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{m.hardwareSection.plugPlayDesc}</p>
            </div>
          </FadeUp>

          {/* 3 HARDWARE PACKAGES */}
          <StaggerGrid className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {m.hardwareSection.packages.map((pkg) => (
              <StaggerCard
                key={pkg.id}
                className={`rounded-3xl bg-white overflow-hidden flex flex-col justify-between transition-all ${
                  pkg.featured
                    ? "border-2 border-[#234292] shadow-xl"
                    : "border border-slate-200 shadow-sm hover:shadow-md"
                }`}
              >
                <div>
                  <div className="relative bg-slate-100 aspect-[4/3] overflow-hidden">
                    <img
                      src={pkg.image}
                      alt={pkg.name}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 start-3 px-3 py-1 rounded-full text-xs font-bold ${
                        pkg.featured
                          ? "bg-[#234292] text-white"
                          : "bg-white/95 text-[#0B1528] border border-slate-200"
                      }`}
                    >
                      {pkg.badge}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold text-[#0B1528]">{pkg.name}</h3>
                      <p className="mt-1 text-sm text-slate-600">{pkg.tagline}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {m.hardwareSection.includedLabel}
                      </div>
                      <ul className="space-y-2 text-sm text-slate-700">
                        {pkg.components.map((comp) => (
                          <li key={comp} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#234292] shrink-0 mt-0.5" />
                            <span>{comp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs">
                      <span className="font-bold text-[#0B1528]">{m.hardwareSection.idealForLabel}: </span>
                      <span className="text-slate-600">{pkg.idealFor}</span>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <Link
                    href={`/contact?topic=pos-setup&package=${encodeURIComponent(pkg.quoteParam)}`}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-colors ${
                      pkg.featured
                        ? "bg-[#234292] hover:bg-[#1A3374] text-white"
                        : "bg-[#0B1528] hover:bg-[#162748] text-white"
                    }`}
                  >
                    <span>{pkg.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                </div>
              </StaggerCard>
            ))}
          </StaggerGrid>

          <p className="text-xs text-slate-500 text-center max-w-3xl mx-auto">
            {m.hardwareSection.disclaimer}
          </p>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. YOUR OWN ONLINE STORE — MARHABA STORE                            */}
      {/* =================================================================== */}
      <section id="online-store" className="bg-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="mx-auto max-w-7xl space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <FadeUp className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#234292]">
                <Globe className="w-4 h-4" />
                {m.storeSection.badge}
              </span>
              <p className="text-sm sm:text-base font-bold text-[#234292]">{m.storeSection.slogan}</p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
                {m.storeSection.title}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{m.storeSection.subtitle}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {m.storeSection.highlights.map((hl) => (
                  <div key={hl.title} className="rounded-2xl bg-[#F7F9FC] border border-slate-200 p-4 space-y-1">
                    <h3 className="font-bold text-sm text-[#0B1528]">{hl.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{hl.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-3">
                <Link
                  href="/s/berliner-kaffee"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] text-white text-sm font-semibold transition-colors"
                >
                  <Store className="w-4 h-4" />
                  {m.storeSection.ctaDemoStore}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B1528] hover:bg-[#162748] text-white text-sm font-semibold transition-colors"
                >
                  {m.storeSection.ctaStartStore}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  href="/contact?topic=online-store"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 text-[#0B1528] hover:bg-slate-50 text-sm font-semibold transition-colors"
                >
                  {m.storeSection.ctaSales}
                </Link>
              </div>
            </FadeUp>

            <FadeUp delay={0.1} className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-xl bg-slate-50">
                <img
                  src="/images/storefront-showcase.jpg"
                  alt={m.storeSection.imageAlt}
                  className="w-full h-auto object-cover"
                />
              </div>
            </FadeUp>
          </div>

          {/* TRANSPARENT CAPABILITY STATUS: LIVE TODAY VS PHASE 4 ROADMAP */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                {m.storeSection.statusLiveTitle}
              </div>
              <ul className="space-y-2 text-sm text-emerald-950/90">
                {m.storeSection.statusLiveItems.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1528]">
                <Clock className="w-5 h-5 text-[#234292] shrink-0" />
                {m.storeSection.statusRoadmapTitle}
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {m.storeSection.statusRoadmapItems.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#234292] shrink-0 mt-2" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. RETAIL SECTORS                                                   */}
      {/* =================================================================== */}
      <section id="sectors" className="bg-[#F7F9FC] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="mx-auto max-w-7xl space-y-10">
          <FadeUp className="max-w-3xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#234292]">
              {m.sectorsSection.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
              {m.sectorsSection.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{m.sectorsSection.subtitle}</p>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {m.sectorsSection.items.map((sec) => (
              <StaggerCard
                key={sec.id}
                className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#0B1528] overflow-hidden">
                  <img
                    src={sec.image}
                    alt={sec.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-5 space-y-2 flex-1">
                  <h3 className="text-lg font-bold text-[#0B1528]">{sec.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{sec.desc}</p>
                </div>
              </StaggerCard>
            ))}
          </StaggerGrid>

          <p className="text-xs text-slate-500 text-center">{m.sectorsSection.note}</p>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. HOW IT WORKS — 5 CLEAR STEPS                                     */}
      {/* =================================================================== */}
      <section id="how-it-works" className="bg-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-12">
          <FadeUp className="max-w-2xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#234292]">
              {m.howItWorks.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
              {m.howItWorks.title}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">{m.howItWorks.subtitle}</p>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {m.howItWorks.steps.map((st) => (
              <StaggerCard
                key={st.num}
                className="rounded-2xl bg-[#F7F9FC] border border-slate-200 p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-full bg-[#234292] text-white font-mono text-sm font-bold flex items-center justify-center ltr-isolate">
                  {st.num}
                </div>
                <h3 className="font-bold text-base text-[#0B1528]">{st.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{st.desc}</p>
              </StaggerCard>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. COMMERCIAL CONVERSION CTA BAND                                   */}
      {/* =================================================================== */}
      <section className="bg-[#0B1528] text-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center space-y-6">
          <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#38CAC8]">
            {m.finalCta.badge}
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
            {m.finalCta.title}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            {m.finalCta.subtitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/contact?topic=demo"
              className="px-6 py-3.5 rounded-xl bg-[#38CAC8] text-[#0B1528] font-bold text-sm hover:bg-[#2eb8b6] transition-colors"
            >
              {m.finalCta.btnDemo}
            </Link>
            <Link
              href="/contact?topic=pos-setup"
              className="px-6 py-3.5 rounded-xl bg-white text-[#0B1528] font-semibold text-sm hover:bg-slate-100 transition-colors"
            >
              {m.finalCta.btnPosSetup}
            </Link>
            <Link
              href="/register"
              className="px-6 py-3.5 rounded-xl bg-[#234292] text-white font-semibold text-sm hover:bg-[#1A3374] transition-colors"
            >
              {m.finalCta.btnOnlineStore}
            </Link>
            <Link
              href="/contact?topic=sales"
              className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 text-white font-medium text-sm hover:bg-white/15 transition-colors"
            >
              {m.finalCta.btnSales}
            </Link>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* FULL-SCREEN LIGHTBOX FOR AUTHENTIC POS SCREENSHOTS                  */}
      {/* =================================================================== */}
      {zoomedImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomedImg(null)}
        >
          <div
            className="max-w-6xl w-full bg-[#0B1528] rounded-2xl border border-white/15 p-3 sm:p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-2">
              <p className="text-xs sm:text-sm text-slate-200">{zoomedImg.caption}</p>
              <button
                type="button"
                onClick={() => setZoomedImg(null)}
                className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={zoomedImg.src}
              alt={zoomedImg.caption}
              className="w-full max-h-[80vh] object-contain rounded-xl bg-white"
            />
          </div>
        </div>
      )}
    </PublicShell>
  );
}
