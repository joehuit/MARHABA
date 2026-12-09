"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/i18n/LocaleContext";
import { BrandLogo } from "./BrandLogo";
import { LanguageSelector } from "./LanguageSelector";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/platform", label: t.nav.platform },
    { href: "/pos", label: t.nav.pos },
    { href: "/store", label: t.nav.store },
    { href: "/dashboard-info", label: t.nav.dashboard },
    { href: "/features", label: t.nav.features },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#0F172A]">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Primary Navigation">
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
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

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <LanguageSelector />
            <Link
              href="/login"
              className="px-3.5 py-2 text-sm font-medium text-[#101E3F] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap transition-colors"
            >
              {t.nav.login}
            </Link>
            <Link
              href="/register"
              className="px-3.5 py-2 text-sm font-semibold text-white bg-[#234292] hover:bg-[#1A3374] rounded-lg shadow-sm whitespace-nowrap transition-colors"
            >
              {t.nav.startAccount}
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <LanguageSelector compact />
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
              onClick={() => setOpen((v) => !v)}
              aria-label={t.common.menuToggle}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="px-4 py-2.5 text-center text-sm font-medium border border-slate-200 rounded-xl"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="px-4 py-2.5 text-center text-sm font-semibold text-white bg-[#234292] rounded-xl"
              >
                {t.nav.startAccount}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#0B1528] text-slate-300 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-sm text-slate-400 leading-relaxed">{t.footer.desc}</p>
            <p className="text-xs text-slate-500">{t.footer.waveNote}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.ecosystem}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/platform" className="hover:text-[#38CAC8] transition-colors">{t.footer.platformOverview}</Link></li>
              <li><Link href="/pos" className="hover:text-[#38CAC8] transition-colors">{t.footer.posWin}</Link></li>
              <li><Link href="/store" className="hover:text-[#38CAC8] transition-colors">{t.footer.store}</Link></li>
              <li><Link href="/dashboard-info" className="hover:text-[#38CAC8] transition-colors">{t.footer.merchantDashboard}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.access}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/login" className="hover:text-[#38CAC8] transition-colors">{t.footer.merchantLogin}</Link></li>
              <li><Link href="/register" className="hover:text-[#38CAC8] transition-colors">{t.footer.registration}</Link></li>
              <li><Link href="/s/berliner-kaffee" className="hover:text-[#38CAC8] transition-colors">{t.footer.viewDemoStore}</Link></li>
              <li><Link href="/admin" className="hover:text-[#38CAC8] transition-colors">{t.footer.admin}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {t.footer.legal}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/legal/impressum" className="hover:text-[#38CAC8] transition-colors">{t.footer.impressum}</Link></li>
              <li><Link href="/legal/datenschutz" className="hover:text-[#38CAC8] transition-colors">{t.footer.privacy}</Link></li>
              <li><Link href="/legal/widerruf" className="hover:text-[#38CAC8] transition-colors">{t.footer.withdrawal}</Link></li>
              <li><Link href="/contact" className="hover:text-[#38CAC8] transition-colors">{t.footer.contact}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 px-4 text-center text-xs text-slate-500">
          {t.footer.copyright}
        </div>
      </footer>
    </div>
  );
}
