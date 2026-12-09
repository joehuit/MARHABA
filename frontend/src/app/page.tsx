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

export default function HomePage() {
  const reduced = useReducedMotion();

  return (
    <PublicShell>
      {/* HERO SECTION */}
      <section className="marhaba-hero-grid text-white relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#38CAC8]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Deutschland Wave 1 · EUR (€) · Lokal-erstes Handelsökosystem</span>
              </motion.div>

              <motion.h1
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08]"
              >
                Ihr Kassensystem im Laden.{" "}
                <span className="text-[#38CAC8]">Ihr eigener Online-Shop</span> im Web.
              </motion.h1>

              <motion.p
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                className="text-lg text-slate-300 leading-relaxed max-w-xl"
              >
                MARHABA verbindet das offline-stabile Windows-Kassensystem{" "}
                <strong className="text-white font-semibold">MARHABA POS</strong> mit einem
                eigenständigen Online-Shop pro Händler und der mandantenisolierten{" "}
                <strong className="text-white font-semibold">MARHABA CLOUD</strong> — ohne
                gemeinsamen Marktplatz, mit voller Kontrolle über Marke, Bestand und Bestellungen.
              </motion.p>

              <motion.div
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={reduced ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#38CAC8] text-[#0B1528] font-semibold text-sm hover:bg-[#2eb8b6] transition-all shadow-lg shadow-[#38CAC8]/20"
                >
                  Händlerkonto starten
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/s/berliner-kaffee"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 text-white font-medium text-sm border border-white/20 hover:bg-white/15 transition-all"
                >
                  <ShoppingBag className="w-4 h-4 text-[#38CAC8]" />
                  Live Demo-Shop öffnen
                </Link>
              </motion.div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-white/10 max-w-lg text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>100% Offline-fähig (POS)</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>PostgreSQL RLS Isolation</span>
                </div>
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-[#38CAC8] shrink-0" />
                  <span>19% / 7% / 0% MwSt</span>
                </div>
              </div>
            </div>

            {/* ANIMATED ECOSYSTEM VISUAL MOCKUP */}
            <div className="lg:col-span-6">
              <motion.div
                initial={reduced ? false : { opacity: 0, scale: 0.96, y: 18 }}
                animate={reduced ? undefined : { opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="relative rounded-2xl border border-white/15 bg-[#0D1A35]/90 p-5 sm:p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-xs text-slate-400 font-mono">
                      MARHABA Ökosystem · Architektur-Demo
                    </span>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                    Synchronisationsbereit
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#234292]/60 flex items-center justify-center text-[#38CAC8]">
                      <Monitor className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA POS</div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Windows Desktop · SQLite WAL · Offline-Kasse &amp; Warenwirtschaft
                    </p>
                    <div className="text-[11px] font-mono text-[#38CAC8]">Primärsystem</div>
                  </div>

                  <div className="rounded-xl bg-[#234292]/35 border border-[#38CAC8]/35 p-4 space-y-2 relative">
                    <div className="w-9 h-9 rounded-lg bg-[#38CAC8]/20 flex items-center justify-center text-[#38CAC8]">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA CLOUD</div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Mandanten-RLS · Bestandsreservierung · Dauerhafte Auftragsqueue
                    </p>
                    <div className="text-[11px] font-mono text-white">FastAPI + PostgreSQL</div>
                  </div>

                  <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#234292]/60 flex items-center justify-center text-[#38CAC8]">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-semibold">MARHABA STORE</div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      ihr-shop.marhaba.com · Eigenes Branding · Nachnahme &amp; Überweisung
                    </p>
                    <div className="text-[11px] font-mono text-[#38CAC8]">Unabhängiger Shop</div>
                  </div>
                </div>

                {/* Live order lifecycle preview bar */}
                <div className="mt-5 rounded-xl bg-[#091224] border border-white/10 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                    <span>Bestell- &amp; Rechnungsfluss (Wave 1)</span>
                    <span className="font-mono text-[#38CAC8]">EUR · de-DE</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                    {[
                      { step: "1. Bestellung", sub: "Bestand reserviert" },
                      { step: "2. Annahme", sub: "Keine Rechnung" },
                      { step: "3. Versand/Abh.", sub: "POS-Rechnung (1×)" },
                      { step: "4. Zahlungsbuch", sub: "Klar abgegrenzt" },
                    ].map((s, idx) => (
                      <motion.div
                        key={s.step}
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={reduced ? undefined : { opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + idx * 0.1, duration: 0.4 }}
                        className="rounded-lg bg-white/5 border border-white/10 p-2"
                      >
                        <div className="font-semibold text-white">{s.step}</div>
                        <div className="text-slate-400 mt-0.5">{s.sub}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ECOSYSTEM CARDS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <FadeUp className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">
            Ein kohärentes System
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
            Fünf abgestimmte Bausteine — ein Ziel: volle Händler-Souveränität
          </h2>
          <p className="mt-3 text-slate-600 leading-relaxed">
            MARHABA ist kein gemeinsamer Marktplatz. Jeder Händler betreibt seine eigene Marke,
            seinen eigenen Produktkatalog und seine eigenen Kundenbeziehungen.
          </p>
        </FadeUp>

        <StaggerGrid className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Monitor,
              title: "MARHABA POS (Windows)",
              desc: "Bleibt das primäre Betriebssystem im Geschäft. Funktioniert auch bei Internetausfall vollständig weiter — mit Ed25519 Offline-Lizenzierung und lokaler SQLite-Datenbank.",
              href: "/pos",
            },
            {
              icon: ShoppingBag,
              title: "MARHABA STORE",
              desc: "Jeder Händler erhält einen eigenständigen Online-Shop mit eigenem Logo, Farbschema, Kategorien, 19%/7%/0% MwSt-Ausweis und manuellem Deutschland-Versand.",
              href: "/store",
            },
            {
              icon: Layers,
              title: "Händler-Dashboard",
              desc: "Remote-Verwaltung für Online-Bestellungen, Produkttexte, Bildergalerien, Lager-Sicherheitsbestände, Versandzonen und Zahlungsabgleich.",
              href: "/dashboard-info",
            },
            {
              icon: Cloud,
              title: "MARHABA CLOUD",
              desc: "Dauerhafte Auftragsverarbeitung selbst bei geschlossenem Kassen-PC, atomare Bestandsreservierungen, Idempotenz und separates Zahlungs- und Abgleichsbuch.",
              href: "/platform",
            },
            {
              icon: Lock,
              title: "Mandanten-Sicherheit (RLS)",
              desc: "Strikt getrennte Mandanten auf API-Ebene, PostgreSQL Row-Level Security und mandantengetrennte Medienablage verhindern jeden fremden Datenzugriff.",
              href: "/features",
            },
            {
              icon: ShieldCheck,
              title: "MARHABA ADMIN",
              desc: "Getrennte Plattform-Administration für Händlerverwaltung, Shop-Freischaltung, Tarifgrundlagen, Audit-Protokolle und Systemzustand.",
              href: "/admin",
            },
          ].map((card) => (
            <StaggerCard
              key={card.title}
              className="group rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:border-[#234292]/30 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#101E3F] text-[#38CAC8] flex items-center justify-center mb-5">
                  <card.icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0B1528]">{card.title}</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
              <Link
                href={card.href}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#234292] group-hover:gap-2.5 transition-all"
              >
                Mehr erfahren <ArrowRight className="w-4 h-4" />
              </Link>
            </StaggerCard>
          ))}
        </StaggerGrid>
      </section>

      {/* SECURITY & RELIABILITY BAND */}
      <section className="bg-white border-y border-slate-200 py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <FadeUp className="space-y-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">
              Verlässliche Architektur
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#0B1528]">
              Entwickelt für kaufmännische Präzision im deutschen Handel
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Keine doppelten Rechnungen, keine stillen Katalog-Überschreibungen und keine
              Vermischung von Vorab-Überweisungen mit dem physischen Kassenbestand.
            </p>
            <ul className="space-y-3 pt-2 text-sm text-slate-700">
              {[
                "Exakte Decimal-Berechnung in EUR (1.234,56 €) mit produktspezifischer MwSt (19%, 7%, 0%)",
                "Finale POS-Rechnung erst bei Versandbestätigung oder direkter Kundenübergabe",
                "Vorab-Stornierungen geben reservierte Bestände sofort frei — ohne Scheinrechnung",
                "Separates Cloud-Zahlungsbuch für Nachnahme (COD) und Banküberweisung",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#234292] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </FadeUp>

          <FadeUp delay={0.12} className="rounded-2xl bg-[#0B1528] text-white p-7 space-y-5 shadow-xl">
            <div className="text-xs font-mono uppercase tracking-wider text-[#38CAC8]">
              Lokale Test-Umgebung starten
            </div>
            <h3 className="text-xl font-bold">
              Testen Sie den kompletten Ablauf direkt auf diesem Rechner
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Öffnen Sie den unabhängigen Demo-Shop, legen Sie Produkte in den Warenkorb,
              schließen Sie eine Bestellung ab und bearbeiten Sie diese direkt im Händler-Dashboard.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/s/berliner-kaffee"
                className="px-5 py-2.5 rounded-xl bg-[#38CAC8] text-[#0B1528] text-sm font-semibold hover:bg-[#2eb8b6] transition-colors"
              >
                Berliner Kaffeerösterei (Demo-Shop)
              </Link>
              <Link
                href="/app"
                className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-medium hover:bg-white/15 transition-colors"
              >
                Händler-Dashboard öffnen
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>
    </PublicShell>
  );
}
