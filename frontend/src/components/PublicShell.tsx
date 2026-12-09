"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { href: "/platform", label: "Plattform" },
  { href: "/pos", label: "MARHABA POS" },
  { href: "/store", label: "MARHABA STORE" },
  { href: "/dashboard-info", label: "Dashboard" },
  { href: "/features", label: "Funktionen" },
  { href: "/about", label: "Über uns" },
  { href: "/contact", label: "Kontakt" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#0F172A]">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden xl:flex items-center gap-1" aria-label="Hauptnavigation">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#101E3F]/5 text-[#234292]"
                      : "text-slate-600 hover:text-[#0B1528] hover:bg-slate-100/80"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              href="/s/berliner-kaffee"
              className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#234292] whitespace-nowrap transition-colors"
            >
              Demo-Shop
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium text-[#101E3F] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap transition-colors"
            >
              Anmelden
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#234292] hover:bg-[#1A3374] rounded-lg shadow-sm whitespace-nowrap transition-colors"
            >
              Konto starten
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menü umschalten"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link href="/login" onClick={() => setOpen(false)} className="px-4 py-2 text-center text-sm font-medium border border-slate-200 rounded-lg">
                Anmelden
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="px-4 py-2 text-center text-sm font-semibold text-white bg-[#234292] rounded-lg">
                Händlerkonto erstellen
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#0B1528] text-slate-300 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-sm text-slate-400 leading-relaxed">
              Integrierte Handelstechnologie für unabhängige Händler in Deutschland:
              Offline-erstes Windows-Kassensystem, eigener Online-Shop und sichere Cloud-Synchronisation.
            </p>
            <p className="text-xs text-slate-500">
              Wave 1 Fokus: Deutschland (DE) · Währung: EUR (€) · Lokale Entwicklungsinstanz
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Ökosystem</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/platform" className="hover:text-[#38CAC8] transition-colors">Plattform-Übersicht</Link></li>
              <li><Link href="/pos" className="hover:text-[#38CAC8] transition-colors">MARHABA POS (Windows)</Link></li>
              <li><Link href="/store" className="hover:text-[#38CAC8] transition-colors">MARHABA STORE</Link></li>
              <li><Link href="/dashboard-info" className="hover:text-[#38CAC8] transition-colors">Händler-Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Zugänge</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/login" className="hover:text-[#38CAC8] transition-colors">Händler-Login</Link></li>
              <li><Link href="/register" className="hover:text-[#38CAC8] transition-colors">Registrierung</Link></li>
              <li><Link href="/s/berliner-kaffee" className="hover:text-[#38CAC8] transition-colors">Demo-Storefront ansehen</Link></li>
              <li><Link href="/admin" className="hover:text-[#38CAC8] transition-colors">MARHABA ADMIN</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Rechtliches (Prüfhinweis)</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/legal/impressum" className="hover:text-[#38CAC8] transition-colors">Impressum (Platzhalter)</Link></li>
              <li><Link href="/legal/datenschutz" className="hover:text-[#38CAC8] transition-colors">Datenschutzerklärung (Platzhalter)</Link></li>
              <li><Link href="/legal/widerruf" className="hover:text-[#38CAC8] transition-colors">Widerrufsbelehrung (Platzhalter)</Link></li>
              <li><Link href="/contact" className="hover:text-[#38CAC8] transition-colors">Kontakt</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 px-4 text-center text-xs text-slate-500">
          © 2026 MARHABA Platform. Alle rechtlichen Texte sind vor einem kommerziellen Start in Deutschland juristisch zu prüfen.
        </div>
      </footer>
    </div>
  );
}
